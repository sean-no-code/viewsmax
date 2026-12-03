<?php

namespace App\Mcp\Tools;

use App\Jobs\GenerateOutlierBreakdownJob;
use App\Mcp\ArgumentNormalizer;
use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Models\Post;
use App\Models\User;
use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Laravel\Mcp\Server\Tool;
use Laravel\Mcp\Server\Tools\ToolInputSchema;
use Laravel\Mcp\Server\Tools\ToolResult;
use LogicException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/**
 * Base class of every ViewsMax MCP tool. A tool implements run() and returns
 * plain data (or a Reply for a state or an error); handle() is final and is
 * the one place that turns it into the MCP result, so a tool cannot skip the
 * rules below:
 *  - arguments are brought in line with the tool's schema first
 *    (ArgumentNormalizer), and undeclared ones never reach the tool;
 *  - the result is compact JSON: no pretty printing, no escaped slashes, no
 *    \uXXXX for non-ASCII text (the vendor default roughly doubles the size);
 *  - the result holds arrays and scalars only — a model must go through a
 *    serializer, since a raw model drags its relations along (list_offers
 *    once returned 112,000 characters that way);
 *  - a result over MAX_RESULT_CHARS is refused, because the client would
 *    reject it anyway and the user would get nothing.
 */
abstract class ViewsMaxTool extends Tool
{
    /**
     * Largest result a tool may return, in characters. Claude Code accepts
     * 25,000 tokens per tool result and claude.ai about 150,000 characters;
     * 60,000 characters of JSON is roughly 15-20,000 tokens.
     */
    public const MAX_RESULT_CHARS = 60_000;

    /**
     * What the tool does. Return the result data, Reply::state() when the
     * call can't be done right now, or Reply::error() when it failed.
     *
     * @param  array<string, mixed>  $arguments  already normalized to the schema
     */
    abstract protected function run(array $arguments): array|Reply;

    /**
     * A reason this tool won't run for this user at all (e.g. the plan does
     * not include it), asked before anything else. Null to go ahead.
     */
    protected function gate(): ?Reply
    {
        return null;
    }

    final public function handle(array $arguments): ToolResult
    {
        if ($refusal = $this->gate()) {
            return $this->deliver($refusal);
        }

        [$arguments, $problems] = ArgumentNormalizer::normalize(
            $arguments,
            $this->schema(new ToolInputSchema)->toArray()
        );

        if ($problems !== []) {
            return $this->deliver(Reply::error(implode(' ', $problems)));
        }

        try {
            $reply = $this->run($arguments);
        } catch (ValidationException $e) {
            // Every problem at once, so the AI can fix them in one retry.
            $reply = Reply::error(implode(' ', $e->validator->errors()->all()));
        }

        return $this->deliver(is_array($reply) ? Reply::data($reply) : $reply);
    }

    private function deliver(Reply $reply): ToolResult
    {
        if ($reply->isError()) {
            return $reply->toResult();
        }

        $this->refuseObjects($reply->data);

        $length = mb_strlen($reply->json());
        $context = [
            'tool' => $this->name(),
            'user_id' => request()->user()?->id,
            'characters' => $length,
            'limit' => self::MAX_RESULT_CHARS,
        ];

        if ($length > self::MAX_RESULT_CHARS) {
            // Error level on the default stack, so Sentry hears about it.
            Log::error('MCP tool result too large', $context);

            return Reply::error(
                "That result is too large to return ({$length} characters).",
                Reply::TOO_LARGE,
                NextSteps::TOO_LARGE
            )->toResult();
        }

        if ($length > self::MAX_RESULT_CHARS / 2) {
            Log::channel('mcp')->warning('MCP tool result is over half the size limit', $context);
        }

        return $reply->toResult();
    }

    /**
     * Validate a tool's arguments. Use this, not Validator::validate(): it is
     * where messages get written for an AI to act on (a date error names the
     * format it should have used).
     *
     * @return array<string, mixed> the validated arguments
     */
    protected function validate(array $arguments, array $rules): array
    {
        return Validator::validate($arguments, $rules, [
            'date' => ':attribute must be a date (YYYY-MM-DD, for example 2026-12-31) '
                . 'or a date and time (for example 2026-12-31T09:00:00Z).',
        ]);
    }

    /**
     * A model or collection in the result means nobody chose which fields go
     * out. Tests and local runs fail on it; production reports it and carries
     * on (the object still encodes), so one missed path can't take a tool down.
     */
    private function refuseObjects(array $data, string $path = ''): void
    {
        foreach ($data as $key => $value) {
            if (is_array($value)) {
                $this->refuseObjects($value, "{$path}{$key}.");

                continue;
            }

            if (! is_object($value)) {
                continue;
            }

            $problem = new LogicException(sprintf(
                '%s put a %s in its result at "%s%s". Serialize it to an array first.',
                $this->name(), $value::class, $path, $key
            ));

            if (! app()->isProduction()) {
                throw $problem;
            }

            report($problem);
        }
    }

    /**
     * Whether this tool mutates account state. Write tools need the
     * `mcp:write` scope; read tools need only `mcp:read`. Defaults to true
     * (fail-closed) so a new tool is write-gated until it opts out.
     */
    protected function requiresWrite(): bool
    {
        return true;
    }

    /**
     * Public view of requiresWrite() for discovery surfaces (/api/ai) that
     * describe tools without an authenticated MCP request in flight.
     */
    public function isWrite(): bool
    {
        return $this->requiresWrite();
    }

    /**
     * Scope the tool to the request's granted access. An unregistered tool is
     * hidden from tools/list AND unresolvable on tools/call (the server
     * filters both through shouldRegister), so this is the single enforcement
     * point for read-only vs. full-access credentials.
     */
    public function shouldRegister(): bool
    {
        $granted = \App\Http\Middleware\McpAuth::grantedScopes(request());

        return $this->isAvailable()
            && in_array($this->requiresWrite() ? 'mcp:write' : 'mcp:read', $granted, true);
    }

    /**
     * Whether the tool exists right now, regardless of who asks (e.g. a
     * platform-specific tool before that platform has app keys). Hidden
     * tools stay out of tools/list and the /api/ai listing alike.
     */
    public function isAvailable(): bool
    {
        return true;
    }

    /**
     * The authenticated user (resolved from the MCP API key by McpAuth).
     */
    protected function user(): User
    {
        return request()->user();
    }

    /**
     * Per-user hourly throttle for expensive tools. Returns a "rate_limited"
     * state (a normal result, not an error: the tool works, the user has to
     * wait) when the budget (config/mcp.php rate_limits.{key}_per_hour) is spent.
     *
     * Fails open: the throttle is a safety cap, not the feature. If the cache
     * backend itself breaks (seen in production as the file store failing to
     * fopen() a storage/framework/cache/data/xx/yy path PHP-FPM could not
     * create, because a deploy had run artisan as a different user), the call
     * is allowed and the real cause is logged instead of every rate-limited
     * tool failing until someone fixes the server.
     */
    protected function hourlyLimit(string $key): ?Reply
    {
        $max = (int) config("mcp.rate_limits.{$key}_per_hour");
        $bucket = sprintf('mcp-tool:%s:%d', $key, $this->user()->id);

        try {
            if (RateLimiter::tooManyAttempts($bucket, $max)) {
                $seconds = RateLimiter::availableIn($bucket);

                return Reply::state(
                    'rate_limited',
                    "Rate limit reached: at most {$max} {$this->name()} calls per hour. "
                        . "Try again in {$seconds} seconds.",
                    NextSteps::RATE_LIMITED,
                    ['retry_after_seconds' => $seconds],
                    Reply::TRANSIENT,
                    retryable: true,
                );
            }

            RateLimiter::hit($bucket, 3600);
        } catch (Throwable $e) {
            // Fail open by design (see above), but report it: while this is
            // firing, no MCP tool is rate limited.
            report($e);
            Log::error('MCP hourly limit unavailable; allowing call', [
                'tool' => $this->name(),
                'user_id' => $this->user()->id,
                'error' => $e->getMessage(),
            ]);
        }

        return null;
    }

    /**
     * Invoke an existing API controller action with a synthetic request so
     * tools reuse the exact REST behavior (plan limits, ownership checks,
     * validation) instead of duplicating it. ValidationException is left to
     * bubble up — handle() converts it into a tool error. An optional
     * $transform reshapes the successful response data for tool output;
     * $notFound is the reply for a record that doesn't exist (Reply::notFound).
     *
     * Temporary seam: the pre-MCP code is frozen, so tools call controllers
     * in-process. Once that code is editable, extract each endpoint's gate +
     * validation rules + persistence into an action class shared by the
     * controller and the tool, then delete this.
     */
    protected function callController(
        callable $action,
        array $params = [],
        ?callable $transform = null,
        ?Reply $notFound = null,
    ): array|Reply {
        $notFound ??= Reply::notFound('Not found.', NextSteps::FIX_ARGUMENTS);

        $request = new Request($params);
        $request->setUserResolver(fn () => $this->user());

        try {
            $response = $action($request);
        } catch (ModelNotFoundException) {
            return $notFound;
        } catch (HttpResponseException $e) {
            // Controllers that abort(response()->json(..., 4xx)) land here.
            $response = $e->getResponse();
        }

        if ($response instanceof JsonResponse) {
            $data = $response->getData(true);

            if ($response->getStatusCode() >= 400) {
                return $this->refusal($response, $notFound);
            }

            $data = is_array($data) ? $data : ['data' => $data];

            return $transform ? $transform($data) : $data;
        }

        if ($response instanceof Response) {
            // A body-less answer, e.g. the 204 of a delete.
            return match (true) {
                $response->getStatusCode() >= 400 => Reply::error('Request failed (HTTP ' . $response->getStatusCode() . ').', Reply::SERVER_ERROR),
                $transform !== null => $transform([]),
                default => ['success' => true],
            };
        }

        $data = match (true) {
            $response instanceof Arrayable => $response->toArray(),
            is_array($response) => $response,
            default => ['data' => $response],
        };

        return $transform ? $transform($data) : $data;
    }

    /**
     * Refusal codes a controller sends for something that is not a failure:
     * [status, category, whether the same call can work after a wait].
     */
    private const EXPECTED_CODES = [
        'quota_paused' => ['limit_reached', Reply::BUSINESS, false],
        'post_limit' => ['limit_reached', Reply::BUSINESS, false],
        'ai_rate_limited' => ['rate_limited', Reply::TRANSIENT, true],
        'needs_input' => ['needs_input', Reply::VALIDATION, false],
        'plan_required' => ['not_on_plan', Reply::BUSINESS, false],
    ];

    /**
     * A controller's 4xx/5xx as a tool reply. A limit that was reached and a
     * choice the user still has to make are states the AI relays, not failed
     * tool calls; anything else is an error with the controller's own text.
     */
    private function refusal(JsonResponse $response, Reply $notFound): Reply
    {
        $status = $response->getStatusCode();
        $data = $response->getData(true);
        $text = match (true) {
            ! is_array($data) => (string) $data,
            is_string($data['message'] ?? null) => $data['message'],
            is_string($data['error'] ?? null) => $data['error'],
            default => 'Request failed (HTTP ' . $status . ').',
        };
        $message = $this->userFacingError($text);
        $expected = self::EXPECTED_CODES[is_array($data) ? ($data['code'] ?? '') : ''] ?? null;

        // A plan's limit of N things; a limit of 0 means the plan has none.
        if ($expected === null && preg_match("/plan's limit of (\\d+)/i", $text, $limit) === 1) {
            $expected = [$limit[1] === '0' ? 'not_on_plan' : 'limit_reached', Reply::BUSINESS, false];
        }

        // Forbidden for a reason we don't know: the account, not the arguments.
        if ($expected === null && $status === 403) {
            $expected = ['not_permitted', Reply::PERMISSION, false];
        }

        if ($expected !== null) {
            [$state, $category, $retryable] = $expected;
            $wait = (int) $response->headers->get('Retry-After');

            return Reply::state(
                $state,
                $message,
                match ($state) {
                    'needs_input' => NextSteps::NEEDS_INPUT,
                    'rate_limited' => NextSteps::RATE_LIMITED,
                    'not_on_plan' => NextSteps::NOT_ON_PLAN,
                    'not_permitted' => NextSteps::NOT_PERMITTED,
                    default => NextSteps::LIMIT_REACHED,
                },
                $retryable && $wait > 0 ? ['retry_after_seconds' => $wait] : [],
                $category,
                $retryable,
            );
        }

        return match (true) {
            $status === 404 => $notFound,
            $status >= 500 => Reply::error($message, Reply::UPSTREAM),
            default => Reply::error($message),
        };
    }

    /**
     * Reword controller errors that don't suit an AI client.
     *
     * The web app's plan-limit message ends with "or upgrade your plan to add
     * more". OpenAI's plugin guidelines say a plugin "must not… promote
     * upgrades", while it may "explain that a certain feature is not available
     * with the user's current plan". The web app keeps its own wording; only
     * what the AI sees is rewritten.
     */
    /**
     * The link the user actually shares: the offer page plus ?trk={parameter_id},
     * built the same way the web app builds it (TrackingEventForm) so clicks
     * are attributed. The API only returns the parameter id.
     */
    /** Page size for list tools, matching the common MCP pattern (Notion, GitHub). */
    protected const PAGE_SIZE = 25;

    protected const MAX_PAGE_SIZE = 50;

    /**
     * Validation rules for a list tool's `limit` and `page` inputs. A limit
     * above the maximum is not an error: pageOf() serves the maximum.
     */
    protected static function pageRules(): array
    {
        return [
            'limit' => 'nullable|integer|min:1',
            'page' => 'nullable|integer|min:1',
        ];
    }

    /**
     * One page of a list, plus how many there are in total and whether more
     * pages follow. Anthropic asks servers to be frugal with tokens, and a
     * capped list without "has_more" lets the AI report the first page as
     * everything the user has.
     */
    protected static function pageOf(iterable $items, array $validated, string $key, ?callable $map = null): array
    {
        $all = collect($items)->values();
        $limit = min((int) ($validated['limit'] ?? self::PAGE_SIZE), self::MAX_PAGE_SIZE);
        $page = (int) ($validated['page'] ?? 1);
        $slice = $all->slice(($page - 1) * $limit, $limit)->values();

        return [
            $key => ($map ? $slice->map($map) : $slice)->all(),
            'page' => $page,
            'total' => $all->count(),
            'has_more' => $all->count() > $page * $limit,
        ];
    }

    /**
     * A username is a public handle, never an address. LinkedIn's OIDC userinfo
     * has no handle, and rows written before LinkedInProvider stopped storing
     * the member's email there still hold it — an interior '@' means an email
     * and is dropped. A leading '@' (YouTube customUrl) is a handle and kept.
     */
    protected static function publicHandle(?string $username): ?string
    {
        if ($username === null || $username === '' || str_contains(ltrim($username, '@'), '@')) {
            return null;
        }

        return $username;
    }

    protected static function trackedUrl(string $offerUrl, string $parameterId): string
    {
        return $offerUrl . (str_contains($offerUrl, '?') ? '&' : '?') . 'trk=' . $parameterId;
    }

    protected function userFacingError(string $message): string
    {
        // Quota refusals (App\Support\Quota\QuotaMessage) end with an upgrade
        // nudge for the web app; the AI may hear about the limit, not the upsell.
        $message = (string) preg_replace('/\s*Upgrade (to get higher limits|to access higher limits|for priority access)\.$/', '', $message);

        if (preg_match("/plan's limit of (\d+) (\w+)/i", $message, $matches) === 1) {
            $noun = rtrim($matches[2], 's');

            // A limit of none is not a limit to manage: the plan lacks the feature.
            if ($matches[1] === '0') {
                return ucfirst($noun) . 's are not included in your current ViewsMax plan.';
            }

            return "Your current ViewsMax plan allows {$matches[1]} {$noun}(s), and you've reached that limit. "
                . "Delete an existing {$noun} to add another.";
        }

        return $message;
    }

    /**
     * Shape a post (with targets) for tool output.
     */
    protected function serializePost(Post $post): array
    {
        return [
            'id' => $post->id,
            'caption' => $post->caption,
            'status' => $post->status,
            'scheduled_at' => $post->scheduled_at?->toIso8601String(),
            'media' => $post->media ?? [],
            'created_at' => $post->created_at?->toIso8601String(),
            'targets' => $post->targets->map(fn ($t) => [
                'platform' => $t->platform,
                'status' => $t->status,
                'error' => $t->error,
                'platform_post_id' => $t->platform_post_id,
                'published_at' => $t->published_at?->toIso8601String(),
            ])->all(),
            'publish_result' => $result = $this->publishResult($post),
            'next_steps' => NextSteps::forPublishState($result['state']),
        ];
    }

    /**
     * A plain overall result for the AI to relay. The post's own status turns
     * "posted" as soon as publishing starts, and clients read that as success
     * even while platforms are still publishing or have failed.
     */
    private function publishResult(Post $post): array
    {
        if ($post->status === Post::STATUS_DRAFT) {
            return ['state' => 'draft', 'message' => 'Saved as a draft. Nothing has been published.'];
        }

        if ($post->status === Post::STATUS_SCHEDULED) {
            return [
                'state' => 'scheduled',
                'message' => 'Scheduled for ' . $post->scheduled_at?->toIso8601String() . '. Nothing has been published yet.',
            ];
        }

        $byStatus = $post->targets->groupBy('status')->map(fn ($targets) => $targets->pluck('platform')->all());
        $inProgress = array_merge($byStatus['pending'] ?? [], $byStatus['publishing'] ?? []);
        $published = $byStatus['published'] ?? [];
        $failed = $byStatus['failed'] ?? [];

        if ($inProgress !== []) {
            return [
                'state' => 'in_progress',
                'message' => 'Still publishing on ' . implode(', ', $inProgress) . '. Check again with get_post '
                    . "in a few seconds, and don't report it as published or failed until then.",
            ];
        }

        if ($failed === []) {
            return ['state' => 'published', 'message' => 'Published on ' . implode(', ', $published) . '.'];
        }

        if ($published === []) {
            return ['state' => 'failed', 'message' => 'Failed on ' . implode(', ', $failed) . '. See targets[].error.'];
        }

        return [
            'state' => 'partly_failed',
            'message' => 'Published on ' . implode(', ', $published) . '; failed on ' . implode(', ', $failed)
                . '. See targets[].error.',
        ];
    }

    /** Platforms the outlier database covers. */
    public const OUTLIER_PLATFORMS = ['youtube', 'tiktok', 'instagram'];

    /** Schema of a `platform` argument naming one of them. */
    protected static function outlierPlatform(string $description = 'youtube, tiktok, or instagram.'): array
    {
        return ['type' => 'string', 'enum' => self::OUTLIER_PLATFORMS, 'description' => $description];
    }

    /** Most transcript text a breakdown result carries, in characters. */
    protected const MAX_TRANSCRIPT_CHARS = 15_000;

    /**
     * A breakdown (as OutlierBreakdownController returns it) for tool output.
     * The hook, structure and visual notes are short by design; the transcript
     * of a long video is not (about 20,000 characters for twelve minutes), so
     * it is left out unless asked for, and then cut at whole lines and flagged.
     */
    protected static function serializeBreakdown(array $breakdown, bool $withTranscript = false): array
    {
        $transcript = $breakdown['payload']['transcript'] ?? null;

        if (is_array($transcript) && ! $withTranscript) {
            unset($breakdown['payload']['transcript']);
            $breakdown['payload']['transcript_lines'] = count($transcript);

            return $breakdown + ['next_steps' => NextSteps::forBreakdown($breakdown)
                . ($transcript === [] ? '' : ' ' . NextSteps::TRANSCRIPT_ON_REQUEST)];
        }

        if (is_array($transcript)) {
            $kept = [];
            $characters = 0;
            foreach ($transcript as $line) {
                $characters += mb_strlen((string) ($line['text'] ?? ''));
                if ($characters > self::MAX_TRANSCRIPT_CHARS) {
                    break;
                }
                $kept[] = $line;
            }

            if (count($kept) < count($transcript)) {
                $breakdown['payload']['transcript'] = $kept;
                $breakdown['payload']['transcript_truncated'] = true;
            }
        }

        return $breakdown + ['next_steps' => NextSteps::forBreakdown($breakdown)];
    }

    /** Title characters shown per video in a list; get_outlier has the whole title. */
    private const LIST_TITLE_CHARS = 120;

    /**
     * An outlier for a list: what the AI needs to rank the videos and pick
     * one. Left to get_outlier: the thumbnail and avatar URLs (a third of a
     * row, and nothing an AI client can show), the rest of a long title, and
     * fields that repeat another (seconds beside the duration, the channel's
     * platform beside the video's). Fields without a value are left out.
     */
    protected function summarizeOutlier(array $video): array
    {
        $row = $this->serializeOutlier($video);
        unset($row['thumbnail_url'], $row['duration_seconds'], $row['channel']['avatar'], $row['channel']['platform']);

        if (mb_strlen((string) $row['title']) > self::LIST_TITLE_CHARS) {
            $row['title'] = mb_substr($row['title'], 0, self::LIST_TITLE_CHARS) . '…';
        }
        if (is_numeric($row['outlier_score'])) {
            $row['outlier_score'] = round((float) $row['outlier_score'], 1);
        }
        if (is_string($row['published_at'])) {
            $row['published_at'] = substr($row['published_at'], 0, 10);
        }
        if (! $row['featured']) {
            unset($row['featured']);
        }
        if (is_array($row['channel'])) {
            $row['channel'] = array_filter($row['channel'], fn ($value) => $value !== null);
        }

        return array_filter($row, fn ($value) => $value !== null);
    }

    /**
     * Shape an outlier video (as serialized by the REST controllers, with its
     * channel) for tool output. Works on the JSON array form so tools can
     * reuse controller responses unchanged.
     */
    protected function serializeOutlier(array $video): array
    {
        $platform = (string) ($video['platform'] ?? 'youtube');
        $videoId = (string) ($video['youtube_video_id'] ?? '');
        $channel = is_array($video['channel'] ?? null) ? $video['channel'] : null;

        return [
            'platform' => $platform,
            'video_id' => $videoId,
            'url' => GenerateOutlierBreakdownJob::nativeUrl($platform, $videoId, $channel['handle'] ?? $channel['channel_name'] ?? null),
            'title' => $video['title'] ?? null,
            'thumbnail_url' => $video['thumbnail_url'] ?? null,
            'views' => $video['views'] ?? null,
            'like_count' => $video['like_count'] ?? null,
            'comment_count' => $video['comment_count'] ?? null,
            'outlier_score' => $video['outlier_score'] ?? null,
            'engagement_rate' => $video['engagement_rate'] ?? null,
            'duration' => $video['formatted_duration'] ?? $video['duration'] ?? null,
            'duration_seconds' => $video['duration_in_seconds'] ?? null,
            'is_short' => $video['is_short'] ?? null,
            'published_at' => $video['published_at'] ?? null,
            'featured' => (bool) ($video['featured'] ?? false),
            'channel' => $channel ? [
                'id' => $channel['youtube_channel_id'] ?? null,
                'name' => $channel['channel_name'] ?? null,
                'platform' => $channel['platform'] ?? $platform,
                'subscriber_count' => $channel['subscriber_count'] ?? null,
                'average_views' => $channel['average_views'] ?? null,
                'country' => $channel['country'] ?? null,
                'avatar' => $channel['profile_image_url'] ?? null,
            ] : null,
        ];
    }
}
