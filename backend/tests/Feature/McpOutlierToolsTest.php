<?php

namespace Tests\Feature;

use App\Jobs\GenerateOutlierBreakdownJob;
use App\Jobs\IngestOutlierByUrlJob;
use App\Models\OutlierBreakdown;
use App\Models\OutlierChannel;
use App\Models\OutlierVideo;
use App\Models\SavedOutlier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * MCP tools for the Outliers area. They reuse the REST controllers, so plan
 * gates, validation and ownership behave exactly like the web app.
 */
class McpOutlierToolsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
    }

    private function mcpKey(User $user, string $access = 'full'): string
    {
        $login = $user->createToken('mobile-app')->plainTextToken;

        return $this->withHeaders(['Authorization' => 'Bearer ' . $login])
            ->postJson('/api/user/api-key/rotate', ['access' => $access])
            ->json('data.key');
    }

    private function callTool(string $key, string $tool, array $arguments = []): TestResponse
    {
        return $this->withHeaders([
            'Authorization' => 'Bearer ' . $key,
            'Accept' => 'application/json',
        ])->postJson('/api/mcp', [
            'jsonrpc' => '2.0',
            'id' => 1,
            'method' => 'tools/call',
            'params' => ['name' => $tool, 'arguments' => $arguments],
        ]);
    }

    private function toolJson(TestResponse $response): array
    {
        $response->assertOk();
        $this->assertFalse(
            $response->json('result.isError') ?? false,
            'Tool returned error: ' . json_encode($response->json('result'))
        );

        return json_decode($response->json('result.content.0.text'), true);
    }

    private function assertToolError(TestResponse $response, ?string $contains = null): void
    {
        $response->assertOk();
        $this->assertTrue((bool) $response->json('result.isError'), 'Expected a tool error');
        if ($contains !== null) {
            $this->assertStringContainsString($contains, $response->json('result.content.0.text'));
        }
    }

    private function seedOutlier(string $platform = 'youtube', string $videoId = 'vid1', array $extra = []): OutlierVideo
    {
        $channel = OutlierChannel::create([
            'platform' => $platform, 'youtube_channel_id' => 'chan-' . $videoId, 'channel_name' => 'Creator ' . $videoId,
            'subscriber_count' => 12000, 'average_views' => 2000, 'country' => 'US',
        ]);

        return OutlierVideo::create($extra + [
            'platform' => $platform, 'channel_id' => $channel->id, 'youtube_video_id' => $videoId,
            'title' => 'Outlier ' . $videoId, 'thumbnail_url' => 'https://example.com/t.jpg',
            'views' => 100000, 'like_count' => 5000, 'comment_count' => 300,
            'outlier_score' => 50, 'published_at' => now()->subDays(3),
        ]);
    }

    /** A normal result saying the call can't be done right now (App\Mcp\Reply::state), not an error. */
    private function assertToolState(TestResponse $response, string $status, ?string $contains = null): array
    {
        $response->assertOk();
        $this->assertFalse((bool) $response->json('result.isError'), 'Expected a state, got an error: ' . json_encode($response->json('result')));
        $data = json_decode($response->json('result.content.0.text'), true);
        $this->assertSame($status, $data['status'] ?? null);
        $this->assertNotEmpty($data['next_steps']);
        if ($contains !== null) {
            $this->assertStringContainsString($contains, $data['message'] . ' ' . $data['next_steps']);
        }

        return $data;
    }

    public function test_outlier_tools_are_listed_and_scoped(): void
    {
        $names = fn (string $key) => collect($this->withHeaders(['Authorization' => 'Bearer ' . $key])
            ->postJson('/api/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/list', 'params' => ['per_page' => 50]])
            ->json('result.tools'))->pluck('name');

        $full = $names($this->mcpKey(User::factory()->create()));
        foreach ([
            'list_outliers', 'search_outliers', 'get_outlier', 'fetch_outlier',
            'get_outlier_breakdown', 'generate_outlier_breakdown',
            'list_saved_outliers', 'save_outlier', 'remove_saved_outlier',
        ] as $tool) {
            $this->assertContains($tool, $full, "Missing tool {$tool}");
        }

        // Read-only keys see the read tools and none of the writes.
        $read = $names($this->mcpKey(User::factory()->create(), 'read'));
        // TEMP: add_outlier_channel and get_outlier_channel_ingest are hidden from the MCP for now
        foreach (['list_outliers', 'get_outlier', 'get_outlier_breakdown', 'list_saved_outliers'] as $tool) {
            $this->assertContains($tool, $read);
        }
        foreach (['search_outliers', 'fetch_outlier', 'generate_outlier_breakdown', 'save_outlier', 'remove_saved_outlier'] as $tool) {
            $this->assertNotContains($tool, $read, "Read-only key should not see {$tool}");
        }

        // Feature flag off → neither channel tool is advertised.
        config()->set('services.outliers.channel_ingest_enabled', false);
        $flagged = $names($this->mcpKey(User::factory()->create()));
        $this->assertNotContains('add_outlier_channel', $flagged);
        $this->assertNotContains('get_outlier_channel_ingest', $flagged);
    }

    public function test_add_outlier_channel_queues_an_ingest_and_can_be_polled(): void
    {
        $this->markTestSkipped('TEMP: add_outlier_channel is hidden from the MCP for now (see ViewsMaxServer::$tools).');

        $key = $this->mcpKey(User::factory()->create());

        $queued = $this->toolJson($this->callTool($key, 'add_outlier_channel', ['input' => 'https://www.tiktok.com/@khaby.lame']));
        $this->assertTrue($queued['queued']);
        $this->assertSame('queued', $queued['status']);
        $this->assertSame('tiktok', $queued['platform']);
        $this->assertSame('khaby.lame', $queued['handle']);
        $this->assertIsInt($queued['ingest_id']);
        Queue::assertPushed(\App\Jobs\IngestOutlierChannelJob::class, 1);

        $polled = $this->toolJson($this->callTool($key, 'get_outlier_channel_ingest', ['ingest_id' => $queued['ingest_id']]));
        $this->assertSame('queued', $polled['status']);
        $this->assertNull($polled['channel']);

        // Video links and bare handles without a platform are rejected with guidance.
        $this->assertToolError($this->callTool($key, 'add_outlier_channel', ['input' => 'https://www.tiktok.com/@x/video/1']), 'video link');
        $this->assertToolError($this->callTool($key, 'add_outlier_channel', ['input' => '@someone']), 'platform');

        // Someone else's ingest is not visible.
        $otherKey = $this->mcpKey(User::factory()->create());
        $this->assertToolError($this->callTool($otherKey, 'get_outlier_channel_ingest', ['ingest_id' => $queued['ingest_id']]));
    }

    public function test_list_outliers_returns_serialized_videos_with_channel(): void
    {
        $this->seedOutlier('youtube', 'yt1');
        $this->seedOutlier('tiktok', 'tt1', ['outlier_score' => 80]);
        $key = $this->mcpKey(User::factory()->create());

        $data = $this->toolJson($this->callTool($key, 'list_outliers', ['min_score' => 20, 'per_page' => 10]));

        $this->assertSame('done', $data['status']);
        $this->assertCount(2, $data['outliers']);
        $this->assertSame(10, $data['per_page']);

        $yt = collect($data['outliers'])->firstWhere('video_id', 'yt1');
        $this->assertSame('youtube', $yt['platform']);
        $this->assertSame('https://www.youtube.com/watch?v=yt1', $yt['url']);
        $this->assertSame(100000, $yt['views']);
        $this->assertEquals(50, $yt['outlier_score']);
        $this->assertSame('Creator yt1', $yt['channel']['name']);
        $this->assertSame(12000, $yt['channel']['subscriber_count']);
        $this->assertSame('US', $yt['channel']['country']);

        // Platform filter narrows the feed.
        $only = $this->toolJson($this->callTool($key, 'list_outliers', ['platform' => 'tiktok']));
        $this->assertSame(['tt1'], array_column($only['outliers'], 'video_id'));
    }

    public function test_list_outliers_rows_carry_what_is_needed_to_pick_one_and_nothing_to_display(): void
    {
        // A row was 800-900 characters on production: a page of 20 came to
        // 17,000 and the largest page to 43,000. A third of each row was two
        // image URLs an AI client can't show, plus empty and duplicated fields.
        $caption = str_repeat('Tu parles à Claude comme tout le monde ou tu l\'as équipé ? ', 5);
        $this->seedOutlier('tiktok', 'long1', [
            'title' => $caption, 'outlier_score' => 52.0504576403022, 'like_count' => null,
            'published_at' => '2026-11-28 12:01:03',
        ]);
        foreach (range(1, 14) as $i) {
            $this->seedOutlier('youtube', "many{$i}", ['title' => $caption]);
        }
        $key = $this->mcpKey(User::factory()->create());

        $text = $this->callTool($key, 'list_outliers')->json('result.content.0.text');
        $data = json_decode($text, true);

        // Ten by default: enough to show a top five from.
        $this->assertSame([10, 15], [count($data['outliers']), $data['total']]);
        $this->assertLessThan(6500, mb_strlen($text));

        $row = collect($this->toolJson($this->callTool($key, 'list_outliers', ['platform' => 'tiktok']))['outliers'])->first();
        $this->assertSame(
            // No thumbnail, no like_count (it has none), no duration (unknown here).
            ['platform', 'video_id', 'url', 'title', 'views', 'comment_count', 'outlier_score', 'engagement_rate',
                'published_at', 'channel'],
            array_keys($row)
        );
        $this->assertSame(['id', 'name', 'subscriber_count', 'average_views', 'country'], array_keys($row['channel']));
        $this->assertSame(121, mb_strlen($row['title']));
        $this->assertStringEndsWith('…', $row['title']);
        $this->assertSame(52.1, $row['outlier_score']);
        $this->assertSame('2026-11-28', $row['published_at']);

        // The whole record, images included, is one call away.
        $whole = $this->toolJson($this->callTool($key, 'get_outlier', ['platform' => 'tiktok', 'video_id' => 'long1']));
        $this->assertSame(trim($caption), trim($whole['title']));
        $this->assertArrayHasKey('thumbnail_url', $whole);
        $this->assertArrayHasKey('avatar', $whole['channel']);
        $this->assertArrayHasKey('like_count', $whole);
    }

    public function test_outlier_tools_that_read_the_database_work_without_a_youtube_api_key(): void
    {
        // Browsing stored outliers never calls the YouTube API, so a missing
        // YOUTUBE_API_KEY (fresh checkout, self-hosted install, CI) must not
        // stop the controller from being constructed.
        config(['services.youtube.key' => null]);
        $this->seedOutlier('youtube', 'nokey1');
        $key = $this->mcpKey(User::factory()->create());

        $data = $this->toolJson($this->callTool($key, 'get_outlier', ['platform' => 'youtube', 'video_id' => 'nokey1']));

        $this->assertSame('nokey1', $data['video_id']);
    }

    public function test_list_outliers_rejects_bad_arguments(): void
    {
        $key = $this->mcpKey(User::factory()->create());

        $this->assertToolError($this->callTool($key, 'list_outliers', ['platform' => 'vimeo']));
        // More than the maximum is not an error: the maximum is served.
        $this->assertSame(50, $this->toolJson($this->callTool($key, 'list_outliers', ['per_page' => 500]))['per_page']);
        // Platform names are matched whatever their case.
        $this->toolJson($this->callTool($key, 'list_outliers', ['platform' => 'YouTube']));
    }

    public function test_get_outlier_and_not_found(): void
    {
        $this->seedOutlier('instagram', 'ig1');
        $key = $this->mcpKey(User::factory()->create());

        $data = $this->toolJson($this->callTool($key, 'get_outlier', ['platform' => 'instagram', 'video_id' => 'ig1']));
        $this->assertSame('ig1', $data['video_id']);
        $this->assertSame('https://www.instagram.com/p/ig1/', $data['url']);
        $this->assertSame('Outlier ig1', $data['title']);

        // Never fetched is a state with the way forward, not a failed call.
        $this->assertToolState($this->callTool($key, 'get_outlier', ['platform' => 'youtube', 'video_id' => 'missing']), 'not_fetched', 'fetch_outlier');
    }

    public function test_get_outlier_reports_a_queued_ingest_as_a_state_not_an_error(): void
    {
        $key = $this->mcpKey(User::factory()->create());

        $queued = $this->toolJson($this->callTool($key, 'fetch_outlier', [
            'platform' => 'youtube', 'url' => 'https://www.youtube.com/watch?v=slowvid1234',
        ]));
        $this->assertTrue($queued['queued']);

        // The download hasn't landed (the queue is faked): polling is a state, not a failure.
        $polled = $this->toolJson($this->callTool($key, 'get_outlier', ['platform' => 'youtube', 'video_id' => 'slowvid1234']));
        $this->assertSame('ingesting', $polled['status']);
        $this->assertSame('slowvid1234', $polled['video_id']);

        // Once the row exists the same call returns the video.
        $this->seedOutlier('youtube', 'slowvid1234');
        $ready = $this->toolJson($this->callTool($key, 'get_outlier', ['platform' => 'youtube', 'video_id' => 'slowvid1234']));
        $this->assertSame('ready', $ready['status']);
        $this->assertSame('Outlier slowvid1234', $ready['title']);
    }

    public function test_get_outlier_relays_a_failed_download(): void
    {
        $key = $this->mcpKey(User::factory()->create());
        OutlierBreakdown::create([
            'platform' => 'tiktok', 'video_id' => 'gone1',
            'status' => OutlierBreakdown::STATUS_FAILED, 'error' => 'Download failed: This video is private.',
        ]);

        $this->assertToolState(
            $this->callTool($key, 'get_outlier', ['platform' => 'tiktok', 'video_id' => 'gone1']),
            'failed',
            'This video is private'
        );
    }

    public function test_fetch_outlier_returns_known_video_or_queues_ingest(): void
    {
        $this->seedOutlier('youtube', 'known123');
        $key = $this->mcpKey(User::factory()->create());

        $known = $this->toolJson($this->callTool($key, 'fetch_outlier', [
            'platform' => 'youtube', 'url' => 'https://www.youtube.com/watch?v=known123',
        ]));
        $this->assertFalse($known['queued']);
        $this->assertSame('known123', $known['outlier']['video_id']);
        Queue::assertNotPushed(IngestOutlierByUrlJob::class);

        $queued = $this->toolJson($this->callTool($key, 'fetch_outlier', [
            'platform' => 'youtube', 'url' => 'https://www.youtube.com/watch?v=newvid456',
        ]));
        $this->assertTrue($queued['queued']);
        $this->assertSame('newvid456', $queued['video_id']);
        $this->assertNull($queued['outlier']);
        Queue::assertPushed(IngestOutlierByUrlJob::class, 1);
    }

    public function test_fetch_outlier_is_write_only_and_validates_url(): void
    {
        $readKey = $this->mcpKey(User::factory()->create(), 'read');
        // A read-only key can't fetch (it queues work): told so, not run.
        $this->assertToolState($this->callTool($readKey, 'fetch_outlier', ['platform' => 'youtube', 'url' => 'https://youtube.com/watch?v=x']), 'read_only_access', 'read-only');

        $key = $this->mcpKey(User::factory()->create());
        $this->assertToolError($this->callTool($key, 'fetch_outlier', ['platform' => 'youtube', 'url' => 'not a url']));
    }

    public function test_breakdown_generate_then_read(): void
    {
        $this->seedOutlier('youtube', 'brk1');
        $key = $this->mcpKey(User::factory()->create());

        $none = $this->toolJson($this->callTool($key, 'get_outlier_breakdown', ['platform' => 'youtube', 'video_id' => 'brk1']));
        $this->assertSame('none', $none['status']);

        $pending = $this->toolJson($this->callTool($key, 'generate_outlier_breakdown', ['platform' => 'youtube', 'video_id' => 'brk1']));
        $this->assertSame(OutlierBreakdown::STATUS_PENDING, $pending['status']);
        Queue::assertPushed(GenerateOutlierBreakdownJob::class, 1);

        OutlierBreakdown::where('video_id', 'brk1')->update([
            'status' => OutlierBreakdown::STATUS_COMPLETED,
            'payload' => ['hook' => 'Opens with a bold claim'],
        ]);

        $done = $this->toolJson($this->callTool($key, 'get_outlier_breakdown', ['platform' => 'youtube', 'video_id' => 'brk1']));
        $this->assertSame(OutlierBreakdown::STATUS_COMPLETED, $done['status']);
        $this->assertSame('Opens with a bold claim', $done['payload']['hook']);

        // Unknown video cannot be generated.
        $this->assertToolState($this->callTool($key, 'generate_outlier_breakdown', ['platform' => 'youtube', 'video_id' => 'nope']), 'not_fetched', 'fetch_outlier');
    }

    public function test_saved_outliers_come_back_a_page_at_a_time(): void
    {
        // Anthropic Directory Policy 5B: servers "must be frugal with their use
        // of tokens". The whole library used to come back in one reply.
        $user = User::factory()->create();
        $key = $this->mcpKey($user);
        foreach (range(1, 27) as $i) {
            $this->seedOutlier('youtube', "pg{$i}");
            $this->toolJson($this->callTool($key, 'save_outlier', ['platform' => 'youtube', 'video_id' => "pg{$i}"]));
        }

        $first = $this->toolJson($this->callTool($key, 'list_saved_outliers'));
        $this->assertCount(25, $first['saved']);
        $this->assertSame(['page' => 1, 'total' => 27, 'has_more' => true],
            array_intersect_key($first, array_flip(['page', 'total', 'has_more'])));

        $second = $this->toolJson($this->callTool($key, 'list_saved_outliers', ['page' => 2]));
        $this->assertCount(2, $second['saved']);
        $this->assertFalse($second['has_more']);

        $this->assertCount(10, $this->toolJson($this->callTool($key, 'list_saved_outliers', ['limit' => 10]))['saved']);
        // More than the maximum is not an error: the maximum is served.
        $this->assertCount(27, $this->toolJson($this->callTool($key, 'list_saved_outliers', ['limit' => 500]))['saved']);
    }

    public function test_search_outliers_description_names_every_way_to_add_tiktok_and_instagram(): void
    {
        // Topic search is YouTube only. The description used to say TikTok and
        // Instagram videos could only be added one link at a time, which hid
        // add_outlier_channel from the AI.
        $key = $this->mcpKey(User::factory()->create());
        $tools = collect($this->withHeaders(['Authorization' => 'Bearer ' . $key, 'Accept' => 'application/json'])
            ->postJson('/api/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/list', 'params' => ['per_page' => 50]])
            ->json('result.tools'))->keyBy('name');

        $description = $tools['search_outliers']['description'];
        $this->assertStringContainsString('fetch_outlier', $description);
        // TEMP: add_outlier_channel is hidden from the MCP, so the description must not point at it.
        $this->assertStringNotContainsString('add_outlier_channel', $description);
        $this->assertStringNotContainsString('one URL at a time', $description);
    }

    public function test_save_list_and_remove_saved_outliers(): void
    {
        $this->seedOutlier('youtube', 'sv1');
        $user = User::factory()->create();
        $key = $this->mcpKey($user);

        // Must exist in the outlier database first.
        $this->assertToolState($this->callTool($key, 'save_outlier', ['platform' => 'youtube', 'video_id' => 'ghost']), 'not_fetched', 'fetch_outlier');

        $saved = $this->toolJson($this->callTool($key, 'save_outlier', [
            'platform' => 'youtube', 'video_id' => 'sv1', 'tags' => ['hooks', 'Q3 ideas'],
        ]));
        $this->assertSame('sv1', $saved['video_id']);
        $this->assertEqualsCanonicalizing(['hooks', 'Q3 ideas'], $saved['tags']);
        $this->assertSame('Outlier sv1', $saved['snapshot']['title']);
        $this->assertSame('Creator sv1', $saved['snapshot']['channel_name']);
        $this->assertSame(100000, $saved['snapshot']['views']);

        $list = $this->toolJson($this->callTool($key, 'list_saved_outliers', ['tags' => ['hooks']]));
        $this->assertCount(1, $list['saved']);
        $this->assertSame($saved['id'], $list['saved'][0]['id']);
        // The list keeps the numbers and names; the image URLs stay in the saved record.
        $this->assertSame('Outlier sv1', $list['saved'][0]['snapshot']['title']);
        $this->assertArrayHasKey('thumbnail_url', $saved['snapshot']);
        $this->assertSame([], array_intersect(['thumbnail_url', 'thumbnail_medium_url', 'channel_avatar'], array_keys($list['saved'][0]['snapshot'])));

        $this->assertEmpty($this->toolJson($this->callTool($key, 'list_saved_outliers', ['q' => 'unrelated']))['saved']);

        // Another user's library is invisible and untouchable.
        $otherKey = $this->mcpKey(User::factory()->create());
        $this->assertEmpty($this->toolJson($this->callTool($otherKey, 'list_saved_outliers'))['saved']);
        $this->assertToolError($this->callTool($otherKey, 'remove_saved_outlier', ['id' => $saved['id']]));
        $this->assertSame(1, SavedOutlier::count());

        $this->toolJson($this->callTool($key, 'remove_saved_outlier', ['id' => $saved['id']]));
        $this->assertSame(0, SavedOutlier::count());
    }

    public function test_search_outliers_queues_a_scrape(): void
    {
        $key = $this->mcpKey(User::factory()->create());

        $data = $this->toolJson($this->callTool($key, 'search_outliers', ['term' => 'faceless automation']));

        $this->assertSame('queued', $data['status']);
        $this->assertSame('faceless automation', $data['term']);
    }
}
