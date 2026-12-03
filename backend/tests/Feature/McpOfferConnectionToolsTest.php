<?php

namespace Tests\Feature;

use App\Models\BeehiivConnection;
use App\Models\Offer;
use App\Models\SocialAccount;
use App\Models\TrackingLink;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * MCP tools for the remaining sidebar areas: Monetization/Offers, Analytics,
 * and Connections. These tools reuse the existing
 * controllers, so behavior (plan limits, ownership, validation) is identical
 * to the REST API the frontend uses.
 */
class McpOfferConnectionToolsTest extends TestCase
{
    use RefreshDatabase;

    private function mcpKey(User $user): string
    {
        $login = $user->createToken('mobile-app')->plainTextToken;

        return $this->withHeaders(['Authorization' => 'Bearer ' . $login])
            ->postJson('/api/user/api-key/rotate')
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

    private function assertToolError(TestResponse $response): void
    {
        $response->assertOk();
        $this->assertTrue((bool) $response->json('result.isError'));
    }

    public function test_new_tools_are_listed(): void
    {
        $key = $this->mcpKey(User::factory()->create());

        $names = collect($this->withHeaders(['Authorization' => 'Bearer ' . $key])
            ->postJson('/api/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/list', 'params' => ['per_page' => 50]])
            ->json('result.tools'))->pluck('name');

        foreach ([
            // TEMP: create_offer and create_tracking_link are hidden from the MCP for now
            'list_offers', 'get_offer', 'update_offer', 'delete_offer',
            'get_offer_stats', 'get_stats_timeseries',
            'disconnect_account', 'get_connect_url',
        ] as $tool) {
            $this->assertContains($tool, $names, "Missing tool {$tool}");
        }
    }

    // ── Offers ──────────────────────────────────────────────────────────────

    public function test_create_offer_and_get_offer(): void
    {
        $this->markTestSkipped('TEMP: create_offer is hidden from the MCP for now (see ViewsMaxServer::$tools).');

        $user = User::factory()->create();
        $key = $this->mcpKey($user);

        $data = $this->toolJson($this->callTool($key, 'create_offer', [
            'name' => 'Summer promo',
            'offer_url' => 'https://example.com/summer',
            'goals' => [
                ['event_type' => 'conversion', 'conversion_url' => '/thanks', 'conversion_value' => 50],
            ],
        ]));

        $this->assertArrayHasKey('id', $data);
        $offer = Offer::find($data['id']);
        $this->assertSame($user->id, $offer->user_id);
        $this->assertSame('https://example.com/summer', $offer->offer_url);

        $fetched = $this->toolJson($this->callTool($key, 'get_offer', ['id' => $data['id']]));
        $this->assertSame('Summer promo', $fetched['name']);
    }

    public function test_list_offers_caps_how_much_it_returns(): void
    {
        // Anthropic Directory Policy 5B: MCP servers "must be frugal with their
        // use of tokens". The web app still receives every offer; only the tool
        // trims the list, the same way list_posts does.
        $user = User::factory()->create();
        foreach (range(1, 4) as $i) {
            $user->offers()->create(['name' => "Offer {$i}", 'offer_url' => "https://example.com/{$i}"]);
        }

        $key = $this->mcpKey($user);

        $this->assertCount(4, $this->toolJson($this->callTool($key, 'list_offers'))['data']);
        $this->assertCount(2, $this->toolJson($this->callTool($key, 'list_offers', ['limit' => 2]))['data']);
        $this->assertToolError($this->callTool($key, 'list_offers', ['limit' => 500]));

        // A capped list has to say there is more, or the AI reports the first
        // page as everything the user has.
        $first = $this->toolJson($this->callTool($key, 'list_offers', ['limit' => 3]));
        $this->assertSame([1, 4, true], [$first['page'], $first['total'], $first['has_more']]);
        $second = $this->toolJson($this->callTool($key, 'list_offers', ['limit' => 3, 'page' => 2]));
        $this->assertCount(1, $second['data']);
        $this->assertFalse($second['has_more']);
    }

    public function test_plan_limit_error_explains_the_limit_without_promoting_an_upgrade(): void
    {
        $this->markTestSkipped('TEMP: create_offer is hidden from the MCP for now (see ViewsMaxServer::$tools).');

        // OpenAI: plugins "must not display subscription plans, initiate new
        // subscriptions, or promote upgrades", but they "may explain that a
        // certain feature is not available with the user's current plan".
        // The web app keeps its own wording; only the MCP reply is reworded.
        $this->mock(\App\Http\Controllers\TrackingEventController::class, fn ($mock) => $mock
            ->shouldReceive('store')
            ->andReturn(response()->json([
                'success' => false,
                'message' => "You've reached your plan's limit of 1 offer(s). Delete an existing offer or upgrade your plan to add more.",
            ], 422)));

        $key = $this->mcpKey(User::factory()->create());
        $response = $this->callTool($key, 'create_offer', ['offer_url' => 'https://example.com/promo']);

        $response->assertOk();
        $this->assertTrue((bool) $response->json('result.isError'));
        $text = $response->json('result.content.0.text');
        $this->assertStringContainsString('allows 1 offer', $text);
        $this->assertStringContainsString('Delete an existing offer', $text);
        $this->assertStringNotContainsStringIgnoringCase('upgrade', $text);
    }

    public function test_offers_are_scoped_to_the_key_owner(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $foreign = $other->offers()->create(['offer_url' => 'https://example.com/other']);

        $key = $this->mcpKey($user);

        $this->assertToolError($this->callTool($key, 'get_offer', ['id' => $foreign->id]));
        $this->assertToolError($this->callTool($key, 'delete_offer', ['id' => $foreign->id]));
    }

    public function test_update_and_delete_offer(): void
    {
        $user = User::factory()->create();
        $offer = $user->offers()->create(['name' => 'Old', 'offer_url' => 'https://example.com/x']);

        $key = $this->mcpKey($user);

        $this->toolJson($this->callTool($key, 'update_offer', ['id' => $offer->id, 'name' => 'New']));
        $this->assertSame('New', $offer->fresh()->name);

        $this->toolJson($this->callTool($key, 'delete_offer', ['id' => $offer->id]));
        $this->assertNull(Offer::find($offer->id));
    }

    public function test_create_tracking_link_for_own_offer(): void
    {
        $this->markTestSkipped('TEMP: create_tracking_link is hidden from the MCP for now (see ViewsMaxServer::$tools).');

        $user = User::factory()->create();
        $offer = $user->offers()->create(['offer_url' => 'https://example.com/x']);

        $key = $this->mcpKey($user);

        $this->toolJson($this->callTool($key, 'create_tracking_link', [
            'tracking_event_id' => $offer->id,
            'placement' => 'website',
            'name' => 'Homepage link',
        ]));

        $this->assertSame(1, TrackingLink::where('tracking_event_id', $offer->id)->count());

        // Foreign offers are rejected by the controller's ownership validation.
        $other = User::factory()->create();
        $foreign = $other->offers()->create(['offer_url' => 'https://example.com/o']);
        $this->assertToolError($this->callTool($key, 'create_tracking_link', [
            'tracking_event_id' => $foreign->id,
        ]));
    }

    public function test_offer_tools_return_the_full_tracked_link_url(): void
    {
        $this->markTestSkipped('TEMP: create_tracking_link is hidden from the MCP for now (see ViewsMaxServer::$tools).');

        // Without the URL the AI can only show a parameter id; the user needs
        // the link they paste into a video description or bio.
        $user = User::factory()->create();
        $offer = $user->offers()->create(['offer_url' => 'https://example.com/workshop']);
        $withQuery = $user->offers()->create(['offer_url' => 'https://example.com/page?ref=yt']);
        $key = $this->mcpKey($user);

        $link = $this->toolJson($this->callTool($key, 'create_tracking_link', [
            'tracking_event_id' => $offer->id,
            'placement' => 'x',
        ]));
        $this->assertSame('https://example.com/workshop?trk=' . $link['parameter_id'], $link['url']);

        $other = $this->toolJson($this->callTool($key, 'create_tracking_link', [
            'tracking_event_id' => $withQuery->id,
            'placement' => 'x',
        ]));
        $this->assertSame('https://example.com/page?ref=yt&trk=' . $other['parameter_id'], $other['url']);

        $fetched = $this->toolJson($this->callTool($key, 'get_offer', ['id' => $offer->id]));
        $this->assertSame($link['url'], $fetched['links'][0]['url']);

        $listed = collect($this->toolJson($this->callTool($key, 'list_offers'))['data'])->keyBy('id');
        $this->assertSame($link['url'], $listed[$offer->id]['links'][0]['url']);
    }

    public function test_create_tracking_link_with_beehiiv_post_id_sets_beehiiv_placement(): void
    {
        $this->markTestSkipped('TEMP: create_tracking_link is hidden from the MCP for now (see ViewsMaxServer::$tools).');

        // Mirrors the Offer Detail page's Beehiiv-post picker: attaching a post
        // auto-sets placement, the same way youtube_video_id sets "video".
        $user = User::factory()->create();
        $offer = $user->offers()->create(['offer_url' => 'https://example.com/x']);
        $key = $this->mcpKey($user);

        $data = $this->toolJson($this->callTool($key, 'create_tracking_link', [
            'tracking_event_id' => $offer->id,
            'beehiiv_post_id' => 'post_abc123',
        ]));

        $link = TrackingLink::findOrFail($data['id']);
        $this->assertSame('beehiiv', $link->placement);
        $this->assertSame('post_abc123', $link->beehiiv_post_id);
    }

    // ── Analytics ───────────────────────────────────────────────────────────

    public function test_get_offer_stats_returns_aggregates(): void
    {
        $user = User::factory()->create();
        $user->offers()->create(['offer_url' => 'https://example.com/x']);

        $key = $this->mcpKey($user);
        $data = $this->toolJson($this->callTool($key, 'get_offer_stats', []));

        foreach (['views', 'clicks', 'callsBooked', 'emailSignups', 'sales', 'eventCount'] as $field) {
            $this->assertArrayHasKey($field, $data['data'] ?? $data, "Missing stats field {$field}");
        }
    }

    public function test_get_stats_timeseries_returns_daily_buckets(): void
    {
        $user = User::factory()->create();
        $key = $this->mcpKey($user);

        $data = $this->toolJson($this->callTool($key, 'get_stats_timeseries', [
            'from' => now()->subDays(6)->toDateString(),
            'to' => now()->toDateString(),
        ]));

        $this->assertNotEmpty($data);
    }

    // ── Connections ─────────────────────────────────────────────────────────

    public function test_disconnect_account_removes_social_account(): void
    {
        $user = User::factory()->create();
        SocialAccount::create([
            'user_id' => $user->id,
            'platform' => 'x',
            'platform_account_id' => 'x-1',
            'name' => 'My X',
            'status' => 'connected',
        ]);

        $key = $this->mcpKey($user);
        $this->toolJson($this->callTool($key, 'disconnect_account', ['platform' => 'x']));

        $this->assertSame(0, SocialAccount::where('user_id', $user->id)->count());
    }

    public function test_disconnect_account_takes_the_channel_off_the_bill(): void
    {
        // A bulk query delete fires no model events, so per-channel billing
        // never heard about the disconnect and kept charging for it.
        $user = User::factory()->create();
        $plan = \App\Models\Plan::create(['name' => 'creator', 'display_name' => 'Creator', 'price' => 7, 'currency' => 'USD', 'is_active' => true, 'stripe_price_id' => 'price_creator_m', 'stripe_price_id_yearly' => 'price_creator_y']);
        foreach (['x' => 'x-1', 'facebook' => 'p-1'] as $platform => $id) {
            SocialAccount::create(['user_id' => $user->id, 'platform' => $platform, 'platform_account_id' => $id, 'name' => $id, 'status' => 'connected']);
        }
        $user->plans()->attach($plan->id, ['status' => 'active', 'stripe_subscription_id' => 'sub_1', 'stripe_price_id' => 'price_creator_m', 'quantity' => 2, 'expires_at' => now()->addMonth()]);
        $this->mock(\App\Services\StripeService::class, fn ($mock) => $mock->shouldReceive('updateSubscriptionQuantity')->once()->with('sub_1', 1)->andReturn(['id' => 'sub_1']));

        $key = $this->mcpKey($user);
        $this->toolJson($this->callTool($key, 'disconnect_account', ['platform' => 'x']));

        $this->assertSame(1, (int) $user->plans()->first()->pivot->quantity);
    }

    public function test_disconnect_youtube_revokes_the_google_grant(): void
    {
        \Illuminate\Support\Facades\Http::fake([\App\Services\Social\GoogleGrantRevoker::REVOKE_URL => \Illuminate\Support\Facades\Http::response('', 200)]);
        $user = User::factory()->create();
        SocialAccount::create([
            'user_id' => $user->id, 'platform' => 'youtube', 'platform_account_id' => 'UC1', 'name' => 'Chan',
            'access_token' => 'access-1', 'refresh_token' => 'refresh-1', 'status' => 'connected',
        ]);

        $key = $this->mcpKey($user);
        $this->toolJson($this->callTool($key, 'disconnect_account', ['platform' => 'youtube']));

        $this->assertSame(0, SocialAccount::where('user_id', $user->id)->count());
        \Illuminate\Support\Facades\Http::assertSent(fn ($r) => $r->url() === \App\Services\Social\GoogleGrantRevoker::REVOKE_URL && $r['token'] === 'refresh-1');
    }

    public function test_disconnect_account_errors_when_nothing_connected(): void
    {
        $key = $this->mcpKey(User::factory()->create());
        $this->assertToolError($this->callTool($key, 'disconnect_account', ['platform' => 'x']));
    }

    public function test_list_connected_accounts_includes_beehiiv(): void
    {
        // Beehiiv is a separate connection type (its own model, API-key based
        // instead of OAuth) bolted on after these tools were written — it must
        // show up here the same way the other platforms do.
        $user = User::factory()->create();
        BeehiivConnection::create([
            'user_id' => $user->id,
            'api_key' => 'test-key',
            'publication_id' => 'pub_1',
            'publication_name' => 'My Newsletter',
            'status' => BeehiivConnection::STATUS_CONNECTED,
        ]);

        $key = $this->mcpKey($user);
        $data = $this->toolJson($this->callTool($key, 'list_connected_accounts', []));

        $beehiiv = collect($data['accounts'])->firstWhere('platform', 'beehiiv');
        $this->assertNotNull($beehiiv, 'Beehiiv missing from list_connected_accounts');
        $this->assertSame('My Newsletter', $beehiiv['account_name']);
        $this->assertSame('connected', $beehiiv['status']);
    }

    public function test_list_connected_accounts_includes_pinterest_boards(): void
    {
        // Every Pin goes on a board, so the AI needs the board ids to pass as
        // options.pinterest.board_id. They're fetched live (Pinterest forbids
        // storing API data). Other platforms carry no boards key.
        config(['social.platforms.pinterest.client_id' => 'id', 'social.platforms.pinterest.client_secret' => 'secret']);
        \Illuminate\Support\Facades\Http::fake(['api.pinterest.com/v5/boards*' => \Illuminate\Support\Facades\Http::response([
            'items' => [['id' => 'b1', 'name' => 'Recipes', 'privacy' => 'PUBLIC']], 'bookmark' => null,
        ])]);
        $user = User::factory()->create();
        SocialAccount::create([
            'user_id' => $user->id,
            'platform' => 'pinterest',
            'platform_account_id' => 'pin-1',
            'username' => 'creatorlab',
            'access_token' => 'tok',
            'status' => SocialAccount::STATUS_CONNECTED,
            'token_expires_at' => now()->addDays(30),
        ]);
        SocialAccount::create([
            'user_id' => $user->id,
            'platform' => 'x',
            'platform_account_id' => 'x-1',
            'access_token' => 'tok',
            'status' => SocialAccount::STATUS_CONNECTED,
        ]);

        $data = $this->toolJson($this->callTool($this->mcpKey($user), 'list_connected_accounts'));

        $pinterest = collect($data['accounts'])->firstWhere('platform', 'pinterest');
        $this->assertSame([['id' => 'b1', 'name' => 'Recipes']], $pinterest['boards']);
        $this->assertArrayNotHasKey('boards', collect($data['accounts'])->firstWhere('platform', 'x'));
    }

    public function test_create_pinterest_board_creates_a_board_once_pinterest_is_set_up(): void
    {
        $user = User::factory()->create();
        $account = SocialAccount::create([
            'user_id' => $user->id, 'platform' => 'pinterest', 'platform_account_id' => 'pin-1',
            'access_token' => 'tok', 'token_expires_at' => now()->addDays(30), 'status' => SocialAccount::STATUS_CONNECTED,
        ]);
        $key = $this->mcpKey($user);

        // Hidden while Pinterest has no app keys.
        config(['social.platforms.pinterest.client_id' => null, 'social.platforms.pinterest.client_secret' => null]);
        $this->assertToolError($this->callTool($key, 'create_pinterest_board', ['social_account_id' => $account->id, 'name' => 'X']));

        config(['social.platforms.pinterest.client_id' => 'id', 'social.platforms.pinterest.client_secret' => 'secret']);
        \Illuminate\Support\Facades\Http::fake(['api.pinterest.com/v5/boards' => \Illuminate\Support\Facades\Http::response(['id' => '777', 'name' => 'Weeknight dinners', 'privacy' => 'PUBLIC'], 201)]);
        $data = $this->toolJson($this->callTool($key, 'create_pinterest_board', ['social_account_id' => $account->id, 'name' => 'Weeknight dinners']));

        $this->assertSame('777', $data['board']['id']);
        $this->assertSame('Weeknight dinners', $data['board']['name']);
    }

    public function test_disconnect_account_removes_beehiiv_connection(): void
    {
        $user = User::factory()->create();
        BeehiivConnection::create([
            'user_id' => $user->id,
            'api_key' => 'test-key',
            'publication_id' => 'pub_1',
            'status' => BeehiivConnection::STATUS_CONNECTED,
        ]);

        $key = $this->mcpKey($user);
        $this->toolJson($this->callTool($key, 'disconnect_account', ['platform' => 'beehiiv']));

        $this->assertNull($user->beehiivConnection()->first());
    }

    public function test_get_connect_url_returns_the_connections_page(): void
    {
        // The FE completes OAuth via its own popup flow, so the tool points
        // the user at the Connections page instead of minting an OAuth URL
        // whose redirect the FE cannot complete.
        config([
            'mcp.frontend_url' => 'https://app.viewsmax.test/',
            'social.platforms.youtube.client_id' => 'google-client',
            'social.platforms.youtube.client_secret' => 'google-secret',
        ]);

        $key = $this->mcpKey(User::factory()->create());
        $data = $this->toolJson($this->callTool($key, 'get_connect_url', ['platform' => 'youtube']));

        $this->assertSame('https://app.viewsmax.test/dashboard/connections', $data['connect_page_url']);
        $this->assertSame('youtube', $data['platform']);
        $this->assertNotEmpty($data['instructions']);
    }

    public function test_get_connect_url_refuses_a_platform_the_connections_page_shows_as_coming_soon(): void
    {
        // Without app credentials the Connections page disables the platform's
        // Connect button, so pointing the user there would be a dead end.
        config([
            'social.platforms.tiktok.client_id' => null,
            'social.platforms.tiktok.client_secret' => null,
            'social.platforms.youtube.client_id' => 'google-client',
            'social.platforms.youtube.client_secret' => 'google-secret',
        ]);

        $key = $this->mcpKey(User::factory()->create());
        $response = $this->callTool($key, 'get_connect_url', ['platform' => 'tiktok']);

        $this->assertToolError($response);
        $text = $response->json('result.content.0.text');
        $this->assertStringContainsString("TikTok isn't available to connect on ViewsMax yet", $text);
        $this->assertStringContainsString('youtube', $text);
        $this->assertStringNotContainsString('tiktok,', $text);
    }

    public function test_get_connect_url_only_offers_platforms_you_can_post_to(): void
    {
        // Google Business can be connected in the backend, but the Connections
        // page doesn't show it and nothing can post to it, so it's not offered.
        foreach (['google_business', 'tiktok'] as $platform) {
            config([
                "social.platforms.{$platform}.client_id" => "{$platform}-client",
                "social.platforms.{$platform}.client_secret" => "{$platform}-secret",
            ]);
        }

        $key = $this->mcpKey(User::factory()->create());
        $response = $this->callTool($key, 'get_connect_url', ['platform' => 'google_business']);

        $this->assertToolError($response);
        $this->assertStringContainsString("isn't available to connect on ViewsMax yet", $response->json('result.content.0.text'));
        $this->assertStringNotContainsString('google_business', $response->json('result.content.0.text'));
        $this->assertStringContainsString('tiktok', $response->json('result.content.0.text'));

        $unknown = $this->callTool($key, 'get_connect_url', ['platform' => 'snapchat']);
        $this->assertToolError($unknown);
        $this->assertStringNotContainsString('google_business', $unknown->json('result.content.0.text'));
    }

    public function test_connected_accounts_say_which_platforms_are_supported(): void
    {
        // Seeing no Facebook account, ChatGPT told the user to "connect
        // Facebook first", which isn't possible. The reply names what is.
        config([
            'social.platforms.x.client_id' => 'x-client',
            'social.platforms.x.client_secret' => 'x-secret',
            'social.platforms.facebook.client_id' => null,
            'social.platforms.facebook.client_secret' => null,
        ]);

        $key = $this->mcpKey(User::factory()->create());
        $data = $this->toolJson($this->callTool($key, 'list_connected_accounts'));

        $this->assertContains('x', $data['supported_platforms']);
        $this->assertNotContains('facebook', $data['supported_platforms']);
        $this->assertStringContainsString("Other platforms can't be connected", $data['note']);
    }

    public function test_connected_accounts_point_to_the_connections_page_when_nothing_is_connected(): void
    {
        config(['mcp.frontend_url' => 'https://app.viewsmax.test/']);

        $user = User::factory()->create();
        $key = $this->mcpKey($user);

        $data = $this->toolJson($this->callTool($key, 'list_connected_accounts'));
        $this->assertSame([], $data['accounts']);
        $this->assertSame('https://app.viewsmax.test/dashboard/connections', $data['connect_page_url']);
        $this->assertStringContainsString('connect_page_url', $data['next_step']);
        $this->assertStringContainsString('click Connect', $data['next_step']);

        SocialAccount::create([
            'user_id' => $user->id,
            'platform' => 'x',
            'platform_account_id' => 'x-1',
            'name' => 'My X',
            'status' => 'connected',
        ]);

        $data = $this->toolJson($this->callTool($key, 'list_connected_accounts'));
        $this->assertCount(1, $data['accounts']);
        $this->assertArrayNotHasKey('connect_page_url', $data);
        $this->assertArrayNotHasKey('next_step', $data);
    }

    public function test_get_connect_url_rejects_unknown_platform(): void
    {
        $key = $this->mcpKey(User::factory()->create());
        $this->assertToolError($this->callTool($key, 'get_connect_url', ['platform' => 'myspace']));
    }

}
