<?php

namespace Tests\Feature;

use App\Http\Middleware\McpAuditLog;
use App\Mcp\Reply;
use App\Mcp\Tools\ViewsMaxTool;
use App\Mcp\ViewsMaxServer;
use App\Models\Offer;
use App\Models\OutlierBreakdown;
use App\Models\OutlierChannel;
use App\Models\OutlierVideo;
use App\Models\Post;
use App\Models\SavedOutlier;
use App\Models\SocialAccount;
use App\Models\User;
use App\Models\Video;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Support\CallsMcpTools;
use Tests\TestCase;

/**
 * The rules every MCP tool result has to keep, checked for every registered
 * tool so that a new tool is covered the day it is added.
 *
 * Why: Claude's connector directory reported a high error rate for the
 * server. One cause was a result too large for the client (list_offers:
 * 112,000 characters of raw models, pretty-printed). The base class now
 * enforces size and encoding (ViewsMaxTool::handle is final); these tests
 * keep it that way and hold each tool to a worst-case account.
 */
class McpToolContractTest extends TestCase
{
    use CallsMcpTools;
    use RefreshDatabase;

    /** A default call should leave plenty of room; only the largest page may come near the limit. */
    private const DEFAULT_BUDGET = ViewsMaxTool::MAX_RESULT_CHARS / 3;

    protected function setUp(): void
    {
        parent::setUp();

        Queue::fake();
        Storage::fake('public');
        config(['filesystems.media_disk' => 'public']);
        Http::fake(['example.com/*' => Http::response(
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='),
            200,
            ['Content-Type' => 'image/png']
        )]);

        // Every platform is set up except Pinterest: create_pinterest_board
        // only exists with Pinterest keys, and its one result (a board id and
        // name from Pinterest's API) has nothing that grows.
        foreach (array_keys(config('social.platforms')) as $platform) {
            $configured = $platform !== 'pinterest';
            config([
                "social.platforms.{$platform}.client_id" => $configured ? "{$platform}-client" : null,
                "social.platforms.{$platform}.client_secret" => $configured ? "{$platform}-secret" : null,
            ]);
        }
    }

    // ── How tools are built ─────────────────────────────────────────────────

    public function test_every_registered_tool_extends_the_base_class_that_enforces_the_rules(): void
    {
        foreach ((new ViewsMaxServer)->tools as $class) {
            $this->assertTrue(
                is_subclass_of($class, ViewsMaxTool::class),
                "{$class} must extend ViewsMaxTool: its final handle() is what keeps results compact and under the size limit."
            );
        }
    }

    public function test_no_tool_builds_its_own_result_or_encodes_json_itself(): void
    {
        // A tool returns data from run(); ViewsMaxTool::handle() encodes it.
        // A tool that calls ToolResult::json() gets the vendor's pretty
        // printing and no size check — how the oversized results started.
        foreach (glob(app_path('Mcp/Tools/*.php')) as $file) {
            if (basename($file) === 'ViewsMaxTool.php') {
                continue;
            }

            $source = file_get_contents($file);
            foreach (['ToolResult', 'json_encode', 'JSON_PRETTY_PRINT', 'function handle(', 'Validator::validate('] as $forbidden) {
                $this->assertStringNotContainsString(
                    $forbidden,
                    $source,
                    basename($file) . " must not use {$forbidden}: return an array or a Reply from run()."
                );
            }
        }
    }

    // ── What the base class enforces ────────────────────────────────────────

    /** A throwaway tool whose run() returns whatever the test hands it. */
    private function toolReturning(mixed $result): ViewsMaxTool
    {
        return new class($result) extends ViewsMaxTool
        {
            public function __construct(private mixed $result) {}

            public function name(): string
            {
                return 'probe';
            }

            public function description(): string
            {
                return 'Test probe.';
            }

            protected function run(array $arguments): array|Reply
            {
                return $this->result;
            }
        };
    }

    public function test_results_are_compact_json_without_escaped_slashes_or_unicode(): void
    {
        $result = $this->toolReturning(['url' => 'https://example.com/a', 'title' => 'مرحبا', 'n' => ['a' => 1]])
            ->handle([])->toArray();

        $this->assertFalse($result['isError']);
        $this->assertSame('{"url":"https://example.com/a","title":"مرحبا","n":{"a":1}}', $result['content'][0]['text']);
    }

    public function test_a_result_over_the_size_limit_is_refused_and_recorded_as_too_large(): void
    {
        $result = $this->toolReturning(['blob' => str_repeat('x', ViewsMaxTool::MAX_RESULT_CHARS)])->handle([])->toArray();

        $this->assertTrue($result['isError']);
        $this->assertStringContainsString('too large', $result['content'][0]['text']);
        $this->assertStringContainsString('smaller limit', $result['content'][0]['text']);
        $this->assertSame(Reply::TOO_LARGE, request()->attributes->get(McpAuditLog::OUTCOME_ATTRIBUTE));
    }

    public function test_a_model_in_a_result_is_refused_outside_production(): void
    {
        // A raw model brings its relations along; a tool has to choose fields.
        $this->expectException(\LogicException::class);
        $this->expectExceptionMessage('probe put a App\\Models\\User in its result at "user"');

        $this->toolReturning(['user' => new User])->handle([]);
    }

    public function test_a_state_is_a_normal_result_and_an_error_is_an_error(): void
    {
        $state = $this->toolReturning(Reply::state('limit_reached', 'Daily limit used.', 'Tell the user.'))->handle([])->toArray();
        $this->assertFalse($state['isError']);
        $this->assertSame(
            '{"status":"limit_reached","error_category":"business","is_retryable":false,"message":"Daily limit used.","next_steps":"Tell the user."}',
            $state['content'][0]['text']
        );
        $this->assertSame(Reply::EXPECTED_STATE, request()->attributes->get(McpAuditLog::OUTCOME_ATTRIBUTE));

        $error = $this->toolReturning(Reply::error('No post with id 9.'))->handle([])->toArray();
        $this->assertTrue($error['isError']);
        $this->assertSame(
            '{"error_category":"validation","is_retryable":false,"message":"No post with id 9.","next_steps":"Correct the arguments the message names and call the tool again."}',
            $error['content'][0]['text']
        );
        $this->assertSame(Reply::BAD_ARGS, request()->attributes->get(McpAuditLog::OUTCOME_ATTRIBUTE));
    }

    public function test_every_state_and_error_says_its_category_and_whether_a_retry_can_work(): void
    {
        // The AI branches on these two fields instead of guessing from prose:
        // wait and retry (transient), fix the call (validation), take another
        // path (business), or send the user to fix their account (permission).
        $text = fn (Reply $reply) => json_decode($this->toolReturning($reply)->handle([])->toArray()['content'][0]['text'], true);
        $kind = fn (array $result) => [$result['error_category'], $result['is_retryable']];

        $this->assertSame(['business', false], $kind($text(Reply::state('limit_reached', 'm', 'n'))));
        $this->assertSame(['transient', true], $kind($text(Reply::state('rate_limited', 'm', 'n', [], Reply::TRANSIENT, true))));
        $this->assertSame(['permission', false], $kind($text(Reply::state('read_only_access', 'm', 'n', [], Reply::PERMISSION))));
        $this->assertSame(['validation', false], $kind($text(Reply::error('m'))));
        $this->assertSame(['validation', false], $kind($text(Reply::error('m', Reply::TOO_LARGE))));
        $this->assertSame(['transient', true], $kind($text(Reply::error('m', Reply::UPSTREAM))));
        $this->assertSame(['transient', true], $kind($text(Reply::error('m', Reply::SERVER_ERROR))));
        $this->assertSame(['not_found', false], $kind($text(Reply::notFound('m', 'n'))));

        // And every one of them says what to do next.
        foreach ([Reply::error('m'), Reply::error('m', Reply::UPSTREAM), Reply::notFound('m', 'look it up'), Reply::state('s', 'm', 'n')] as $reply) {
            $this->assertNotSame('', $text($reply)['next_steps']);
        }
    }

    // ── What the server tells the AI to call ────────────────────────────────

    /** Every tool the code defines, served or withdrawn, by name. */
    private function definedToolNames(): array
    {
        return collect(glob(app_path('Mcp/Tools/*.php')))
            ->map(fn (string $file) => 'App\\Mcp\\Tools\\' . basename($file, '.php'))
            ->reject(fn (string $class) => $class === ViewsMaxTool::class)
            ->mapWithKeys(fn (string $class) => [$class => app($class)->name()])
            ->all();
    }

    public function test_every_tool_class_is_either_served_or_listed_as_withdrawn(): void
    {
        // A tool left out of both lists would answer "Tool not found" to a
        // client that still has it: withdrawn tools must be named as such.
        $server = new ViewsMaxServer;

        $this->assertEqualsCanonicalizing(
            array_keys($this->definedToolNames()),
            [...$server->tools, ...$server->retired],
            'Every class in app/Mcp/Tools belongs in ViewsMaxServer::$tools or ::$retired.'
        );
        $this->assertSame([], array_values(array_intersect($server->tools, $server->retired)));
    }

    public function test_nothing_the_server_says_names_a_tool_it_does_not_serve(): void
    {
        // Descriptions, next_steps, the instructions and the prompt tell the
        // AI which tool to call next. A name that isn't served is a call that
        // fails, on every conversation that reaches that step.
        config(['social.platforms.pinterest.client_id' => 'id', 'social.platforms.pinterest.client_secret' => 'secret']);
        $key = $this->mcpKey($this->agencyUser());

        $tools = collect($this->rpc($key, 'tools/list', ['per_page' => 50])->json('result.tools'));
        $served = $tools->pluck('name')->all();

        $texts = [
            'tool descriptions and schemas' => json_encode($tools->all(), JSON_UNESCAPED_SLASHES),
            'server instructions' => $this->rpc($key, 'initialize', [
                'protocolVersion' => '2025-03-26', 'capabilities' => [], 'clientInfo' => ['name' => 't', 'version' => '1'],
            ])->json('result.instructions'),
            'find-outliers prompt' => $this->rpc($key, 'prompts/get', ['name' => 'find-outliers', 'arguments' => ['niche' => 'golf']])
                ->json('result.messages.0.content.text'),
            'next steps' => implode("\n", [
                ...array_filter((new \ReflectionClass(\App\Mcp\NextSteps::class))->getConstants(), 'is_string'),
                \App\Mcp\NextSteps::breakdownFailed(null),
                \App\Mcp\NextSteps::breakdownFailed('Download failed'),
            ]),
        ];

        $verbs = 'list|get|create|update|delete|search|fetch|save|remove|generate|upload|disconnect|add';
        foreach ($texts as $where => $text) {
            preg_match_all("/\\b(?:{$verbs})_[a-z]+(?:_[a-z]+)*\\b/", (string) $text, $matches);

            $this->assertSame(
                [],
                array_values(array_diff(array_unique($matches[0]), $served)),
                "The {$where} name tools the server does not serve."
            );
        }
    }

    // ── Every tool, on an account with a lot of everything ──────────────────

    private const LONG = 'فيديو يشرح كيف تبني جمهورك خطوة بخطوة https://example.com/watch?v=abc ';

    /**
     * An account at the heavy end: more rows than the largest page of every
     * list, long captions, long video descriptions, a long transcript.
     *
     * @return array<string, mixed> ids the tool calls below need
     */
    private function heavyAccount(User $user): array
    {
        $account = SocialAccount::create([
            'user_id' => $user->id, 'platform' => 'x', 'platform_account_id' => 'x-1', 'name' => 'My X', 'status' => 'connected',
        ]);
        SocialAccount::create([
            'user_id' => $user->id, 'platform' => 'bluesky', 'platform_account_id' => 'b-1', 'name' => 'My Bluesky', 'status' => 'connected',
        ]);
        $brand = $user->brands()->create(['name' => 'Main brand']);
        $brand->socialAccounts()->attach($account->id);

        $posts = collect(range(1, 60))->map(function (int $i) use ($user) {
            $post = $user->posts()->create([
                'caption' => Str::limit(str_repeat(self::LONG, 60), 3000, ''),
                'status' => Post::STATUS_DRAFT,
                'media' => [['type' => 'image', 'url' => "https://example.com/media/{$i}.png"]],
            ]);
            foreach (['x', 'linkedin'] as $platform) {
                $post->targets()->create(['platform' => $platform, 'status' => 'pending']);
            }

            return $post;
        });

        foreach (range(1, 18) as $v) {
            Video::create([
                'youtube_video_id' => "vid{$v}", 'title' => "فيديو {$v}",
                'description' => Str::limit(str_repeat(self::LONG, 40), 2000, ''),
                'thumbnail_url' => "https://example.com/t/{$v}.jpg", 'view_count' => 1000 * $v,
            ]);
        }
        $offers = collect(range(1, 30))->map(function (int $i) use ($user) {
            $offer = $user->offers()->create(['name' => "عرض {$i}", 'offer_url' => "https://example.com/offer/{$i}"]);
            $offer->goals()->create(['event_type' => 'conversion', 'conversion_url' => '/thanks', 'conversion_value' => 50]);
            foreach (range(1, 18) as $v) {
                $offer->links()->create([
                    'youtube_video_id' => "vid{$v}", 'placement' => 'video', 'name' => "Link {$v}",
                    'parameter_id' => "p{$i}x{$v}", 'description' => 'In the video description',
                ]);
            }

            return $offer;
        });

        $channel = OutlierChannel::create([
            'platform' => 'youtube', 'youtube_channel_id' => 'chan-1', 'channel_name' => 'Creator',
            'subscriber_count' => 12000, 'average_views' => 2000, 'country' => 'US',
        ]);
        foreach (range(1, 60) as $i) {
            OutlierVideo::create([
                'platform' => 'youtube', 'channel_id' => $channel->id, 'youtube_video_id' => sprintf('outlier%04d', $i),
                'title' => Str::limit(str_repeat(self::LONG, 3), 200, ''), 'thumbnail_url' => "https://example.com/o/{$i}.jpg",
                'views' => 100000 + $i, 'like_count' => 5000, 'comment_count' => 300,
                'outlier_score' => 50 + $i, 'published_at' => now()->subDays(3),
            ]);
        }
        $saved = collect(range(1, 60))->map(fn (int $i) => SavedOutlier::create([
            'user_id' => $user->id, 'platform' => 'youtube', 'video_id' => sprintf('outlier%04d', $i),
            'snapshot' => [
                'title' => Str::limit(str_repeat(self::LONG, 3), 200, ''), 'thumbnail_url' => "https://example.com/o/{$i}.jpg",
                'thumbnail_medium_url' => "https://example.com/o/{$i}-m.jpg", 'views' => 100000, 'like_count' => 5000,
                'comment_count' => 300, 'outlier_score' => 50, 'engagement_rate' => 5.3, 'duration' => 'PT58S',
                'published_at' => now()->toIso8601String(), 'channel_name' => 'Creator',
                'channel_avatar' => 'https://example.com/a.jpg', 'subscriber_count' => 12000,
                'channel_average_views' => 2000, 'platform' => 'youtube',
            ],
        ]));
        OutlierBreakdown::create([
            'platform' => 'youtube', 'video_id' => 'outlier0001', 'status' => OutlierBreakdown::STATUS_COMPLETED,
            'payload' => [
                'hook' => [['time' => '0:00', 'line' => 'Opens with a bold claim', 'note' => 'Pattern break']],
                'transcript' => array_map(
                    fn (int $i) => ['time' => "{$i}:00", 'text' => Str::limit(str_repeat(self::LONG, 3), 150, ''), 'label' => null],
                    range(1, 400)
                ),
            ],
        ]);

        return [
            'post' => $posts[0]->id, 'post_to_delete' => $posts[1]->id,
            'offer' => $offers[0]->id, 'offer_to_delete' => $offers[1]->id,
            'saved' => $saved[0]->id,
        ];
    }

    /**
     * Arguments for a default call and for the largest call of every tool.
     * Reads come first; the calls that delete come last.
     *
     * @return array<string, array{0: array<string, mixed>, 1?: array<string, mixed>}>
     */
    private function calls(array $ids): array
    {
        return [
            'list_connected_accounts' => [[]],
            'list_brands' => [[]],
            'list_posts' => [[], ['limit' => 500]],
            'get_post' => [['id' => $ids['post']]],
            'list_offers' => [[], ['limit' => 500]],
            'get_offer' => [['id' => $ids['offer']], ['id' => $ids['offer'], 'limit' => 500]],
            'get_offer_stats' => [[]],
            'get_stats_timeseries' => [[], ['from' => '2020-01-01']],
            'get_connect_url' => [['platform' => 'x']],
            'list_outliers' => [[], ['per_page' => 500]],
            'get_outlier' => [['platform' => 'youtube', 'video_id' => 'outlier0001']],
            'fetch_outlier' => [['platform' => 'youtube', 'url' => 'https://www.youtube.com/watch?v=outlier0001']],
            'get_outlier_breakdown' => [
                ['platform' => 'youtube', 'video_id' => 'outlier0001'],
                ['platform' => 'youtube', 'video_id' => 'outlier0001', 'include_transcript' => true],
            ],
            'generate_outlier_breakdown' => [['platform' => 'youtube', 'video_id' => 'outlier0001']],
            'list_saved_outliers' => [[], ['limit' => 500]],
            'search_outliers' => [['term' => 'ai agents']],
            'save_outlier' => [['platform' => 'youtube', 'video_id' => 'outlier0002', 'tags' => ['hooks']]],
            'upload_media' => [['url' => 'https://example.com/a.png']],
            'create_post' => [['caption' => 'Hello', 'platforms' => ['x']]],
            'update_post' => [['id' => $ids['post'], 'caption' => 'Edited']],
            'create_offer' => [['offer_url' => 'https://example.com/new', 'name' => 'New offer']],
            'update_offer' => [['id' => $ids['offer'], 'name' => 'Renamed']],
            'create_tracking_link' => [['tracking_event_id' => $ids['offer'], 'placement' => 'x']],
            'remove_saved_outlier' => [['id' => $ids['saved']]],
            'delete_post' => [['id' => $ids['post_to_delete']]],
            'delete_offer' => [['id' => $ids['offer_to_delete']]],
            'disconnect_account' => [['platform' => 'bluesky']],
        ];
    }

    public function test_every_tool_returns_a_compact_result_that_fits_on_a_heavy_account(): void
    {
        $user = $this->agencyUser();
        $key = $this->mcpKey($user);
        $calls = $this->calls($this->heavyAccount($user));

        $registered = collect($this->rpc($key, 'tools/list', ['per_page' => 50])->json('result.tools'))->pluck('name');
        $this->assertEqualsCanonicalizing(
            $registered->all(),
            array_keys($calls),
            'Every registered tool needs a call here, on data large enough to show how big its result gets.'
        );

        foreach ($calls as $tool => $variants) {
            foreach ($variants as $n => $arguments) {
                $text = $this->toolText($this->callTool($key, $tool, $arguments));
                $label = "{$tool} " . json_encode($arguments);

                $this->assertIsArray($data = json_decode($text, true), "{$label}: the result is not JSON");
                $this->assertArrayHasKey('next_steps', $data, "{$label}: every result carries next_steps");
                $this->assertStringNotContainsString("\n  ", $text, "{$label}: pretty-printed");
                $this->assertStringNotContainsString('\\/', $text, "{$label}: escaped slashes");
                $this->assertDoesNotMatchRegularExpression('/\\\\u[0-9a-f]{4}/', $text, "{$label}: escaped unicode");
                $this->assertLessThanOrEqual(
                    $n === 0 ? self::DEFAULT_BUDGET : ViewsMaxTool::MAX_RESULT_CHARS,
                    mb_strlen($text),
                    "{$label}: " . mb_strlen($text) . ' characters'
                );
            }
        }
    }
}
