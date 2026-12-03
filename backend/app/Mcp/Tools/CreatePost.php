<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\PostController;
use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Models\Post;
use App\Services\Social\PostPublishDispatcher;
use App\Services\Social\SocialProviderManager;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Create or publish a post')]
#[IsReadOnly(false)]
#[IsDestructive(true)]
#[IsOpenWorld(true)]
class CreatePost extends ViewsMaxTool
{
    /** Common names AI clients use for platforms we support. */
    public const PLATFORM_ALIASES = ['twitter' => 'x'];

    /**
     * Caption character limits per platform, so the AI can trim before
     * calling create_post/update_post instead of finding out from the UI
     * after the draft is already saved. Sourced from the frontend's PLATFORM
     * catalog (src/components/post/composer.tsx) — keep these two in sync by
     * hand; the platforms rarely change their limits.
     */
    public const PLATFORM_CHAR_LIMITS = [
        'tiktok' => 2200,
        'youtube' => 5000,
        'x' => 280,
        'linkedin' => 3000,
        'threads' => 500,
        'instagram' => 2200,
        'facebook' => 5000,
        'bluesky' => 300,
        'pinterest' => 800,
        'telegram' => 4096,
    ];

    /**
     * TikTok's Content Sharing Guidelines: "Users must manually select the
     * privacy status ... there should be no default value." Clients without
     * our skills have picked a value on their own, so the tools say it too.
     */
    public const TIKTOK_PRIVACY_RULE = 'Ask the user which TikTok privacy_level to use and wait for '
        . 'their answer; never choose it for them.';

    /**
     * YouTube API Services policy: clients "must clearly identify any content
     * visibility settings that will be set". A YouTube upload with no
     * privacy_status goes out public, so the AI has to ask first.
     */
    public const YOUTUBE_PRIVACY_RULE = 'Ask the user which YouTube privacy_status to use (public, '
        . 'unlisted, or private) and wait for their answer; without it the video is uploaded as private.';

    /** Pinterest's media + board rule, only while Pinterest is set up. */
    public static function pinterestRule(): string
    {
        return in_array('pinterest', self::availablePlatforms(), true)
            ? 'Pinterest needs an image or video url (2-5 images become one carousel Pin; '
                . 'only the first 5 are used, and they must all have the same width-to-height '
                . 'ratio) and every Pin goes on a board '
                . '(list_connected_accounts lists them). If the account has only one board, '
                . 'tell the user the Pin goes on that board. If it has several, list them by '
                . 'name and ask which board the Pin should go on, then wait for the answer. '
                . 'No boards: offer create_pinterest_board. Pass it as '
                . 'options.pinterest.board_id (one Pinterest account) or '
                . 'options.pinterest.board_ids {social_account_id: board_id} (several). '
                . 'Send title, link and alt_text only when the user gives them; empty means '
                . 'the Pin has none. A video Pin also needs options.pinterest.cover_url. '
            : '';
    }

    /** What a Telegram post can carry, only while Telegram is set up. */
    public static function telegramRule(): string
    {
        return in_array('telegram', self::availablePlatforms(), true)
            ? 'Telegram posts to the connected channel or group: text, or 1-10 images/videos '
                . '(several become one album; photos up to 10 MB, videos up to 50 MB). With media, '
                . 'text over 1024 characters is sent as its own message right after the media. '
                . 'Telegram chats are connected in the ViewsMax app, not from here. '
            : '';
    }

    /** The options.pinterest keys, only while Pinterest is set up. */
    public static function pinterestOptions(): string
    {
        return in_array('pinterest', self::availablePlatforms(), true)
            ? '; pinterest: { board_id or board_ids (required to publish, user picks), '
                . 'title (max 100), link (max 2048), alt_text (max 500), cover_url (required '
                . 'for video) — none of these are filled in for the user }'
            : '';
    }

    public static function privacyRules(): string
    {
        return self::TIKTOK_PRIVACY_RULE . ' ' . self::YOUTUBE_PRIVACY_RULE;
    }

    public function name(): string
    {
        return 'create_post';
    }

    public function description(): string
    {
        $platforms = implode(', ', self::availablePlatforms());

        return "Compose a social post for one or more platforms ({$platforms}). "
            . 'Target either platforms[] or brand_id (from list_brands, posts to '
            . 'every connected account in the brand) — not both. '
            . 'status "draft" (default) saves without publishing, "posted" publishes '
            . 'immediately, "scheduled" publishes at scheduled_at. TikTok takes a '
            . 'video (with a url) or a photo slideshow (one or more image urls); '
            . 'YouTube requires a video with a path — both come from upload_media. '
            . 'YouTube also requires a title: the caption (or overrides.youtube) is the '
            . 'video title, so it must not be empty when publishing or scheduling. '
            . 'Instagram needs an image or video url. '
            . self::pinterestRule()
            . self::telegramRule()
            . 'TikTok photo slideshows accept options.tiktok.auto_add_music (boolean, '
            . 'default false) to let TikTok auto-add its recommended background music; '
            . 'there is no music option for video posts or for Instagram. '
            . 'Publishing/scheduling to TikTok requires options.tiktok.privacy_level '
            . '(one of PUBLIC_TO_EVERYONE, MUTUAL_FOLLOW_FRIENDS, FOLLOWER_OF_CREATOR, '
            . 'SELF_ONLY) — there is no default; branded_content cannot be SELF_ONLY. '
            . self::privacyRules() . ' '
            . 'Caption character limits: ' . self::formatCharLimits() . '. '
            . 'Publishing is asynchronous: check per-platform results with get_post. '
            . "Each call creates a new post, so don't repeat a call that already succeeded.";
    }

    /** e.g. "tiktok: 2200, youtube: 5000, x: 280, ..." */
    public static function formatCharLimits(): string
    {
        return collect(self::PLATFORM_CHAR_LIMITS)
            ->only(self::availablePlatforms())
            ->map(fn ($limit, $platform) => "{$platform}: {$limit}")
            ->implode(', ');
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->raw('platforms', [
                'type' => 'array',
                'items' => ['type' => 'string'],
                'description' => 'Target platforms: ' . implode(', ', self::availablePlatforms())
                    . '. Omit when brand_id is given.',
            ])
            ->integer('brand_id')->description('Post to every connected account in this brand (see list_brands) instead of platforms.')->optional()
            ->string('caption')->description('Post text / caption. For YouTube it is the video title (required to publish).')->optional()
            ->raw('status', ['type' => 'string', 'enum' => self::STATUSES, 'description' => 'draft (default), scheduled, or posted.' . self::STATUS_NOTE])
            ->string('scheduled_at')->description('ISO-8601 datetime; required when status is scheduled.')->optional()
            ->raw('media', [
                'type' => 'array',
                'items' => [
                    'type' => 'object',
                    'properties' => [
                        'type' => ['type' => 'string', 'enum' => ['image', 'video']],
                        'url' => ['type' => 'string'],
                        'path' => ['type' => 'string'],
                    ],
                ],
                'description' => 'Media entries from upload_media (or any public URL).',
            ])
            ->raw('overrides', [
                'type' => 'object',
                'description' => 'Optional per-platform caption overrides, keyed by platform.',
            ])
            ->raw('options', [
                'type' => 'object',
                'properties' => self::optionProperties(),
                'description' => 'Optional per-platform publish options, keyed by platform. '
                    . 'Known keys — tiktok: { privacy_level, disable_comment, disable_duet, '
                    . 'disable_stitch, auto_add_music (boolean, default false — auto-adds '
                    . "TikTok's recommended music to photo slideshows; ignored for video) }; "
                    . 'youtube: { privacy_status: public|unlisted|private, title (video title, max 100 chars, no < or >; empty = the caption\'s first 100 characters) }; '
                    . 'instagram: { cover_url }; linkedin: { first_comment }'
                    . self::pinterestOptions() . '.',
            ])
            ->raw('comments', [
                'type' => 'array',
                'items' => [
                    'type' => 'object',
                    'properties' => [
                        'body' => ['type' => 'string'],
                        'delay_seconds' => ['type' => 'integer'],
                    ],
                    'required' => ['body'],
                ],
                'description' => 'Optional follow-up comments posted after each target publishes '
                    . '(X reply threads, LinkedIn/Instagram comments, Threads replies; platforms '
                    . 'without a comment API skip them). delay_seconds (0-7200) waits before '
                    . 'posting, measured from the previous message in the chain. On X each body '
                    . 'must fit 280 characters.',
            ])
            ->boolean('shorten_links')->description('Replace URLs in the caption/overrides/comments with tracked short links (/l/{slug}) that count clicks.')->optional();
    }

    public const STATUSES = [Post::STATUS_DRAFT, Post::STATUS_SCHEDULED, Post::STATUS_POSTED];

    /** The two words for "out": the post is `posted`, a platform target is `published`. */
    public const STATUS_NOTE = ' A post is "posted" once publishing has started ("published" is accepted too); '
        . 'each platform target then reports published or failed.';

    /**
     * The option values with a fixed set, declared so a client sees them in
     * the schema and "public" or "self only" still match. Other option keys
     * are described in prose and pass through as given.
     */
    public static function optionProperties(): array
    {
        return [
            'tiktok' => ['type' => 'object', 'properties' => [
                'privacy_level' => ['type' => 'string', 'enum' => [
                    'PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY',
                ]],
                'disable_comment' => ['type' => 'boolean'],
                'disable_duet' => ['type' => 'boolean'],
                'disable_stitch' => ['type' => 'boolean'],
                'auto_add_music' => ['type' => 'boolean'],
            ]],
            'youtube' => ['type' => 'object', 'properties' => [
                'privacy_status' => ['type' => 'string', 'enum' => ['public', 'unlisted', 'private']],
            ]],
        ];
    }

    protected function run(array $arguments): array|Reply
    {
        if ($limited = $this->hourlyLimit('create_post')) {
            return $limited;
        }

        // AI pre-guards only; PostController::store owns the payload rules.
        $this->validate($arguments, [
            'platforms' => 'required_without:brand_id|array|min:1',
            'platforms.*' => 'string|max:40',
            'brand_id' => 'nullable|integer',
            'scheduled_at' => 'nullable|date|required_if:status,' . Post::STATUS_SCHEDULED,
        ]);

        $status = is_string($arguments['status'] ?? null) && $arguments['status'] !== ''
            ? $arguments['status']
            : Post::STATUS_DRAFT;
        $media = is_array($arguments['media'] ?? null) ? $arguments['media'] : [];

        if ($error = self::pastScheduleError($status, $arguments['scheduled_at'] ?? null)) {
            return Reply::error($error);
        }

        $params = self::scheduledAtInUtc(array_intersect_key($arguments, array_flip([
            'caption', 'status', 'scheduled_at', 'media', 'overrides', 'options', 'comments', 'shorten_links',
        ])));

        if (! empty($arguments['brand_id'])) {
            if (! empty($arguments['platforms'])) {
                return Reply::error('Provide platforms or brand_id, not both.');
            }

            [$targets, $platforms, $refusal] = $this->expandBrand((int) $arguments['brand_id']);
            if ($refusal !== null) {
                return $refusal;
            }
            if ($error = self::videoRuleError($status, $platforms, $media)) {
                return self::needsMedia($error);
            }

            $params['targets'] = $targets;
            $params['brand_id'] = (int) $arguments['brand_id'];
        } else {
            $platforms = self::normalizePlatforms($arguments['platforms']);
            if ($error = self::unsupportedPlatformError($platforms)) {
                return Reply::error($error);
            }
            if ($error = self::videoRuleError($status, $platforms, $media)) {
                return self::needsMedia($error);
            }

            $params['platforms'] = $platforms;
        }

        return $this->callController(
            fn (Request $request) => app(PostController::class)->store($request),
            $params,
            fn (array $data) => $this->serializePost(
                $this->user()->posts()->with('targets')->findOrFail($data['id'])
            )
        );
    }

    /**
     * Expand a brand into account-pinned targets: healthy social accounts are
     * pinned, legacy connections (YouTube/TikTok) post unpinned, accounts that
     * can't post right now (needs_reauth etc.) are skipped.
     *
     * @return array{0: array<int, array<string, mixed>>, 1: array<int, string>, 2: ?Reply} [targets, platforms, refusal]
     */
    private function expandBrand(int $brandId): array
    {
        $brand = $this->user()->brands()->with(['socialAccounts', 'connections'])->find($brandId);
        if (! $brand) {
            return [[], [], Reply::notFound("Brand {$brandId} not found.", NextSteps::FIND_BRAND)];
        }

        $targets = $brand->socialAccounts
            ->where('status', \App\Models\SocialAccount::STATUS_CONNECTED)
            ->map(fn ($a) => ['platform' => $a->platform, 'social_account_id' => $a->id])
            ->values();

        $legacy = $brand->connections
            ->pluck('provider')
            ->unique()
            ->map(fn ($p) => ['platform' => $p]);

        $targets = $targets->concat($legacy)->values()->all();
        if ($targets === []) {
            // Nothing to post to is a state the user fixes on the Connections
            // page, not a failed call.
            return [[], [], Reply::state(
                'not_connected',
                "Brand \"{$brand->name}\" has no connected accounts that can post right now.",
                NextSteps::NOT_CONNECTED,
            )];
        }

        return [$targets, array_values(array_unique(array_column($targets, 'platform'))), null];
    }

    /** Lowercase and map aliases (e.g. twitter -> x), dropping duplicates. */
    public static function normalizePlatforms(array $platforms): array
    {
        return collect($platforms)
            ->map(fn ($p) => strtolower(trim((string) $p)))
            ->map(fn ($p) => self::PLATFORM_ALIASES[$p] ?? $p)
            ->unique()
            ->values()
            ->all();
    }

    /**
     * A scheduled time that has already passed publishes on the scheduler's
     * next tick. AI clients without a clock have scheduled "in 2 minutes" for
     * a time in the past, so refuse it and tell them the real time.
     */
    public static function pastScheduleError(string $status, mixed $scheduledAt): ?string
    {
        if ($status !== Post::STATUS_SCHEDULED || ! is_string($scheduledAt) || $scheduledAt === '') {
            return null;
        }

        try {
            $when = Carbon::parse($scheduledAt);
        } catch (\Throwable) {
            return null;
        }

        if ($when->isFuture()) {
            return null;
        }

        return 'scheduled_at ' . $when->utc()->toIso8601ZuluString() . ' is in the past, so the post would '
            . 'publish immediately. The current time is ' . now()->utc()->toIso8601ZuluString()
            . '. Work out the time again from that, or ask the user.';
    }

    /**
     * The model stores a datetime's wall-clock time and drops its offset, so
     * "11:55+03:00" would be saved as 11:55 UTC and publish three hours late.
     * AI clients send local offsets; convert to UTC before saving.
     */
    public static function scheduledAtInUtc(array $params): array
    {
        if (! is_string($params['scheduled_at'] ?? null) || $params['scheduled_at'] === '') {
            return $params;
        }

        try {
            $params['scheduled_at'] = Carbon::parse($params['scheduled_at'])->utc()->toIso8601ZuluString();
        } catch (\Throwable) {
            // Leave it for the controller's validation to report.
        }

        return $params;
    }

    /**
     * Platforms the AI may offer: they have a publisher and app credentials.
     * Anything else shows as "Coming soon" on the Connections page, so there
     * is no account to post to.
     */
    public static function availablePlatforms(): array
    {
        $providers = app(SocialProviderManager::class);

        return array_values(array_filter(
            PostPublishDispatcher::platforms(),
            fn (string $platform) => $providers->isConfigured($platform)
        ));
    }

    public static function unsupportedPlatformError(array $platforms): ?string
    {
        $available = self::availablePlatforms();
        $unsupported = array_values(array_diff($platforms, PostPublishDispatcher::platforms()));

        if ($unsupported) {
            return 'Unsupported platform(s): ' . implode(', ', $unsupported)
                . '. Supported platforms: ' . implode(', ', $available) . '.';
        }

        $notSetUp = array_values(array_diff($platforms, $available));

        return $notSetUp
            ? self::notSetUpError($notSetUp[0], $available)
            : null;
    }

    public static function notSetUpError(string $platform, array $available): string
    {
        $label = config("social.platforms.{$platform}.label", ucfirst($platform));

        return "{$label} isn't available to connect on ViewsMax yet. "
            . ($available
                ? 'Platforms you can use: ' . implode(', ', $available) . '.'
                : 'No platforms are available right now.');
    }

    /** The post needs media first: a question for the user, not a failed call. */
    public static function needsMedia(string $message): Reply
    {
        return Reply::state('needs_input', $message, NextSteps::NEEDS_MEDIA, [], Reply::VALIDATION);
    }

    /**
     * Pre-guard mirroring PostController's publish-time media rules so the AI
     * gets an actionable error (pointing at upload_media) before delegation.
     * On store the controller enforces the same rules; on update it only does
     * when platforms are resent, so UpdatePost relies on this for the
     * keep-existing-targets case.
     */
    public static function videoRuleError(string $status, array $platforms, array $media): ?string
    {
        $publishing = in_array($status, [Post::STATUS_SCHEDULED, Post::STATUS_POSTED], true);
        if (! $publishing) {
            return null;
        }

        $hasVideoUrl = collect($media)->contains(fn ($m) => ($m['type'] ?? null) === 'video' && ! empty($m['url']));
        $hasVideoPath = collect($media)->contains(fn ($m) => ($m['type'] ?? null) === 'video' && ! empty($m['path']));
        $hasImageUrl = collect($media)->contains(fn ($m) => ($m['type'] ?? null) === 'image' && ! empty($m['url']));

        if (in_array('tiktok', $platforms, true) && ! $hasVideoUrl && ! $hasImageUrl) {
            return 'TikTok requires a video (with a url) or at least one image (a photo slideshow) before publishing or scheduling. Use upload_media first.';
        }
        if (in_array('youtube', $platforms, true) && ! $hasVideoPath) {
            return 'YouTube requires a video media entry with a path before publishing or scheduling. Use upload_media first.';
        }
        if (in_array('pinterest', $platforms, true) && ! $hasVideoUrl && ! $hasImageUrl) {
            return 'Pinterest requires an image or a video (with a url) before publishing or scheduling. Use upload_media first.';
        }

        return null;
    }
}
