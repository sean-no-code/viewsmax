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
        $key = $this->mcpKey($this->agencyUser());

        $names = collect($this->withHeaders(['Authorization' => 'Bearer ' . $key])
            ->postJson('/api/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/list', 'params' => ['per_page' => 50]])
            ->json('result.tools'))->pluck('name');

        foreach ([
            'list_offers', 'create_offer', 'get_offer', 'update_offer', 'delete_offer',
            'create_tracking_link',
            'get_offer_stats', 'get_stats_timeseries',
            'disconnect_account', 'get_connect_url',
        ] as $tool) {
            $this->assertContains($tool, $names, "Missing tool {$tool}");
        }
    }

    // ── Offers ──────────────────────────────────────────────────────────────

    public function test_create_offer_and_get_offer(): void
    {
        $user = $this->agencyUser();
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

        $this->assertSame('Summer promo', $data['name']);
        $this->assertSame('conversion', $data['goals'][0]['event_type']);
        $this->assertStringContainsString('create_tracking_link', $data['next_steps']);

        $fetched = $this->toolJson($this->callTool($key, 'get_offer', ['id' => $data['id']]));
        $this->assertSame('Summer promo', $fetched['name']);
        $this->assertSame([], $fetched['links']);
    }

    public function test_list_offers_caps_how_much_it_returns(): void
    {
        // Anthropic Directory Policy 5B: MCP servers "must be frugal with their
        // use of tokens". The web app still receives every offer; only the tool
        // trims the list, the same way list_posts does.
        $user = $this->agencyUser();
        foreach (range(1, 4) as $i) {
            $user->offers()->create(['name' => "Offer {$i}", 'offer_url' => "https://example.com/{$i}"]);
        }

        $key = $this->mcpKey($user);

        $this->assertCount(4, $this->toolJson($this->callTool($key, 'list_offers'))['offers']);
        $this->assertCount(2, $this->toolJson($this->callTool($key, 'list_offers', ['limit' => 2]))['offers']);
        // More than the maximum is not an error: the maximum is served.
        $this->assertCount(4, $this->toolJson($this->callTool($key, 'list_offers', ['limit' => 500]))['offers']);

        // A capped list has to say there is more, or the AI reports the first
        // page as everything the user has.
        $first = $this->toolJson($this->callTool($key, 'list_offers', ['limit' => 3]));
        $this->assertSame([1, 4, true], [$first['page'], $first['total'], $first['has_more']]);
        $second = $this->toolJson($this->callTool($key, 'list_offers', ['limit' => 3, 'page' => 2]));
        $this->assertCount(1, $second['offers']);
        $this->assertFalse($second['has_more']);
    }

    public function test_plan_limit_error_explains_the_limit_without_promoting_an_upgrade(): void
    {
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

        $key = $this->mcpKey($this->agencyUser());
        $response = $this->callTool($key, 'create_offer', ['offer_url' => 'https://example.com/promo']);

        // A plan limit is a state the AI relays, not a failed tool call.
        $data = $this->toolJson($response);
        $this->assertSame('limit_reached', $data['status']);
        $text = $data['message'];
        $this->assertStringContainsString('allows 1 offer', $text);
        $this->assertStringContainsString('Delete an existing offer', $text);
        $this->assertStringNotContainsStringIgnoringCase('upgrade', $text);
    }

    public function test_offer_tools_are_for_the_agency_plan_and_say_so_on_other_plans(): void
    {
        // Monetization (offers, tracked links, their stats) is the Agency
        // tier's feature. On another plan the tools don't run and don't fail:
        // they say the plan doesn't include it, without an upsell.
        $user = User::factory()->withPlan('active', $this->planNamed('creator'))->create();
        $offer = $user->offers()->create(['name' => 'Kept', 'offer_url' => 'https://example.com/kept']);
        $key = $this->mcpKey($user);

        $calls = [
            'list_offers' => [],
            'create_offer' => ['offer_url' => 'https://example.com/new'],
            'get_offer' => ['id' => $offer->id],
            'update_offer' => ['id' => $offer->id, 'name' => 'Changed'],
            'delete_offer' => ['id' => $offer->id],
            'create_tracking_link' => ['tracking_event_id' => $offer->id],
            'get_offer_stats' => [],
            'get_stats_timeseries' => [],
        ];
        foreach ($calls as $tool => $arguments) {
            $data = $this->toolJson($this->callTool($key, $tool, $arguments));

            $this->assertSame(['not_on_plan', 'business', false], [$data['status'], $data['error_category'], $data['is_retryable']], $tool);
            $this->assertStringContainsString('not included in your current ViewsMax plan', $data['message'], $tool);
            $this->assertStringNotContainsStringIgnoringCase('upgrad', $data['message'] . $data['next_steps'], $tool);
            $this->assertStringNotContainsStringIgnoringCase('agency', $data['message'] . $data['next_steps'], $tool);
        }

        // Nothing ran: the offer is as it was and nothing was added.
        $this->assertSame('Kept', $offer->fresh()->name);
        $this->assertSame(1, Offer::count());
        $this->assertSame(0, TrackingLink::count());

        // Posting and research are on every plan.
        $this->assertArrayHasKey('accounts', $this->toolJson($this->callTool($key, 'list_connected_accounts')));
    }

    public function test_offer_tools_work_for_agency_admins_and_promotional_customers(): void
    {
        foreach ([$this->agencyUser(), User::factory()->admin()->create(), User::factory()->promotional()->create()] as $user) {
            $data = $this->toolJson($this->callTool($this->mcpKey($user), 'list_offers'));

            $this->assertArrayHasKey('offers', $data);
            $this->assertArrayNotHasKey('status', $data);
        }

        // A plan-less account in its free window is not on Agency either.
        $trial = $this->toolJson($this->callTool($this->mcpKey(User::factory()->create()), 'list_offers'));
        $this->assertSame('not_on_plan', $trial['status']);
    }

    public function test_a_feature_the_plan_does_not_include_is_named_as_such(): void
    {
        // A plan with no offers at all is not "a limit reached": there is
        // nothing to delete. Say the plan doesn't include it, without an upsell.
        $this->mock(\App\Http\Controllers\TrackingEventController::class, fn ($mock) => $mock
            ->shouldReceive('store')
            ->andReturn(response()->json([
                'success' => false,
                'message' => "You've reached your plan's limit of 0 offer(s). Delete an existing offer or upgrade your plan to add more.",
            ], 422)));

        $key = $this->mcpKey($this->agencyUser());
        $data = $this->toolJson($this->callTool($key, 'create_offer', ['offer_url' => 'https://example.com/promo']));

        $this->assertSame(['not_on_plan', 'business', false], [$data['status'], $data['error_category'], $data['is_retryable']]);
        $this->assertSame('Offers are not included in your current ViewsMax plan.', $data['message']);
        $this->assertStringNotContainsStringIgnoringCase('delete', $data['message']);
        $this->assertStringNotContainsStringIgnoringCase('upgrad', $data['message'] . $data['next_steps']);
    }

    public function test_a_controller_that_forbids_the_call_is_not_reported_as_bad_arguments(): void
    {
        // No tool reaches a plan-gated endpoint today. When one does, its 403
        // must not read as "fix your arguments".
        $forbid = fn (array $body) => $this->mock(\App\Http\Controllers\TrackingEventController::class, fn ($mock) => $mock
            ->shouldReceive('store')->andReturn(response()->json($body, 403)));
        $key = $this->mcpKey($this->agencyUser());

        $forbid(['success' => false, 'code' => 'plan_required', 'message' => 'Channel analytics is part of the Creator plan.']);
        $plan = $this->toolJson($this->callTool($key, 'create_offer', ['offer_url' => 'https://example.com/promo']));
        $this->assertSame(['not_on_plan', 'business', false], [$plan['status'], $plan['error_category'], $plan['is_retryable']]);
        $this->assertSame('Channel analytics is part of the Creator plan.', $plan['message']);

        $forbid(['success' => false, 'message' => 'This action is unauthorized.']);
        $other = $this->toolJson($this->callTool($key, 'create_offer', ['offer_url' => 'https://example.com/promo']));
        $this->assertSame(['not_permitted', 'permission', false], [$other['status'], $other['error_category'], $other['is_retryable']]);
    }

    public function test_offers_are_scoped_to_the_key_owner(): void
    {
        $user = $this->agencyUser();
        $other = $this->agencyUser();
        $foreign = $other->offers()->create(['offer_url' => 'https://example.com/other']);

        $key = $this->mcpKey($user);

        $this->assertToolError($this->callTool($key, 'get_offer', ['id' => $foreign->id]));
        $this->assertToolError($this->callTool($key, 'delete_offer', ['id' => $foreign->id]));
    }

    public function test_update_and_delete_offer(): void
    {
        $user = $this->agencyUser();
        $offer = $user->offers()->create(['name' => 'Old', 'offer_url' => 'https://example.com/x']);

        $key = $this->mcpKey($user);

        $this->toolJson($this->callTool($key, 'update_offer', ['id' => $offer->id, 'name' => 'New']));
        $this->assertSame('New', $offer->fresh()->name);

        $this->toolJson($this->callTool($key, 'delete_offer', ['id' => $offer->id]));
        $this->assertNull(Offer::find($offer->id));
    }

    public function test_create_tracking_link_for_own_offer(): void
    {
        $user = $this->agencyUser();
        $offer = $user->offers()->create(['offer_url' => 'https://example.com/x']);

        $key = $this->mcpKey($user);

        $link = $this->toolJson($this->callTool($key, 'create_tracking_link', [
            'tracking_event_id' => $offer->id,
            'placement' => 'Website',
            'name' => 'Homepage link',
        ]));

        $this->assertSame(1, TrackingLink::where('tracking_event_id', $offer->id)->count());
        $this->assertSame(['website', 'Homepage link', $offer->id], [$link['placement'], $link['name'], $link['offer_id']]);
        $this->assertArrayHasKey('next_steps', $link);

        // A placement outside the list is named, with the valid ones.
        $bad = $this->callTool($key, 'create_tracking_link', ['tracking_event_id' => $offer->id, 'placement' => 'billboard']);
        $this->assertToolError($bad);
        $this->assertStringContainsString('placement must be one of: video, email, x,', $bad->json('result.content.0.text'));

        // Foreign offers are rejected by the controller's ownership validation.
        $other = $this->agencyUser();
        $foreign = $other->offers()->create(['offer_url' => 'https://example.com/o']);
        $refused = $this->callTool($key, 'create_tracking_link', ['tracking_event_id' => $foreign->id]);
        $this->assertToolError($refused);
        $this->assertStringContainsString('list_offers', $refused->json('result.content.0.text'));
        $this->assertSame(0, TrackingLink::where('tracking_event_id', $foreign->id)->count());
    }

    public function test_offer_tools_return_the_full_tracked_link_url(): void
    {
        // Without the URL the AI can only show a parameter id; the user needs
        // the link they paste into a video description or bio.
        $user = $this->agencyUser();
        $offer = $user->offers()->create(['offer_url' => 'https://example.com/workshop']);
        $withQuery = $user->offers()->create(['offer_url' => 'https://example.com/page?ref=yt']);
        $key = $this->mcpKey($user);

        $link = $this->toolJson($this->callTool($key, 'create_tracking_link', [
            'tracking_event_id' => $offer->id,
            'placement' => 'x',
        ]));
        $this->assertSame('https://example.com/workshop?trk=' . TrackingLink::find($link['id'])->parameter_id, $link['url']);

        $other = $this->toolJson($this->callTool($key, 'create_tracking_link', [
            'tracking_event_id' => $withQuery->id,
            'placement' => 'x',
        ]));
        $this->assertSame('https://example.com/page?ref=yt&trk=' . TrackingLink::find($other['id'])->parameter_id, $other['url']);

        $fetched = $this->toolJson($this->callTool($key, 'get_offer', ['id' => $offer->id]));
        $this->assertSame($link['url'], $fetched['links'][0]['url']);

        // The list is one summary per offer; the links are in get_offer.
        $listed = collect($this->toolJson($this->callTool($key, 'list_offers'))['offers'])->keyBy('id');
        $this->assertSame(1, $listed[$offer->id]['link_count']);
        $this->assertArrayNotHasKey('links', $listed[$offer->id]);
    }

    public function test_update_offer_cannot_replace_or_delete_tracking_links(): void
    {
        // The REST endpoint behind update_offer treats `links` as the full
        // list and deletes every link not in it, clicks included. The tool
        // never declared `links`, but it used to forward it anyway.
        $user = $this->agencyUser();
        $offer = $user->offers()->create(['name' => 'Course', 'offer_url' => 'https://example.com/course']);
        $key = $this->mcpKey($user);
        foreach (['x', 'email'] as $placement) {
            $this->toolJson($this->callTool($key, 'create_tracking_link', ['tracking_event_id' => $offer->id, 'placement' => $placement]));
        }

        foreach ([[], [['placement' => 'tiktok', 'name' => 'New link']]] as $links) {
            $updated = $this->toolJson($this->callTool($key, 'update_offer', ['id' => $offer->id, 'name' => 'Course v2', 'links' => $links]));
            $this->assertSame('Course v2', $updated['name']);
            $this->assertSame(2, $updated['link_count']);
        }

        $this->assertSame(['email', 'x'], TrackingLink::where('tracking_event_id', $offer->id)->orderBy('placement')->pluck('placement')->all());
    }

    public function test_get_offer_carries_each_links_numbers_and_pages_them(): void
    {
        $user = $this->agencyUser();
        $offer = $user->offers()->create(['name' => 'Course', 'offer_url' => 'https://example.com/course']);
        $key = $this->mcpKey($user);
        $ids = [];
        foreach (['x', 'email', 'blog'] as $placement) {
            $ids[$placement] = $this->toolJson($this->callTool($key, 'create_tracking_link', ['tracking_event_id' => $offer->id, 'placement' => $placement]))['id'];
        }
        $visitor = \App\Models\TrackingVisitor::create(['visitor_id' => 'v-1']);
        foreach (range(1, 3) as $i) {
            \App\Models\TrackingClick::create(['tracking_visitor_id' => $visitor->id, 'tracking_link_id' => $ids['email'], 'referrer' => 'https://mail.example.com/inbox']);
        }

        $data = $this->toolJson($this->callTool($key, 'get_offer', ['id' => $offer->id, 'limit' => 2]));

        $this->assertSame([3, 3, 1], [$data['link_count'], $data['clicks'], $data['link_visitors']]);
        $this->assertCount(2, $data['links']);
        $this->assertTrue($data['links_has_more']);
        // Most clicked first.
        $this->assertSame(['email', 3, 1], [$data['links'][0]['placement'], $data['links'][0]['clicks'], $data['links'][0]['link_visitors']]);
        $this->assertSame([['host' => 'mail.example.com', 'count' => 3]], $data['links'][0]['top_referrers']);
        $this->assertStringStartsWith('https://example.com/course?trk=', $data['links'][0]['url']);

        $second = $this->toolJson($this->callTool($key, 'get_offer', ['id' => $offer->id, 'limit' => 2, 'page' => 2]));
        $this->assertCount(1, $second['links']);
        $this->assertFalse($second['links_has_more']);
    }

    public function test_create_tracking_link_with_beehiiv_post_id_sets_beehiiv_placement(): void
    {
        // Mirrors the Offer Detail page's Beehiiv-post picker: attaching a post
        // auto-sets placement, the same way youtube_video_id sets "video".
        $user = $this->agencyUser();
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
        $user = $this->agencyUser();
        $user->offers()->create(['offer_url' => 'https://example.com/x']);

        $key = $this->mcpKey($user);
        $data = $this->toolJson($this->callTool($key, 'get_offer_stats', []));

        // Same names and types as every other tool: snake_case, numbers as
        // numbers (the web API says callsBooked and gives sales as "297.00").
        // site_visitors is all traffic to the user's pages, so it is named
        // apart from the link_visitors of list_offers / get_offer.
        $this->assertSame(
            ['offers', 'video_views', 'site_visitors', 'clicks', 'conversions', 'calls_booked', 'email_signups', 'revenue', 'view_conversion_rate', 'next_steps'],
            array_keys($data)
        );
        $this->assertSame([1, 0], [$data['offers'], $data['site_visitors']]);
        $this->assertIsNotString($data['revenue']);
        $this->assertEquals(0, $data['revenue']);
        $this->assertStringContainsString('site_visitors', $data['next_steps']);

        // A date nobody can read is an argument problem, not a server crash.
        $bad = $this->callTool($key, 'get_offer_stats', ['from' => 'last Blursday']);
        $this->assertToolError($bad);
        $this->assertStringContainsString('from must be a date (YYYY-MM-DD', $bad->json('result.content.0.text'));
    }

    public function test_get_stats_timeseries_returns_daily_buckets(): void
    {
        $user = $this->agencyUser();
        $key = $this->mcpKey($user);

        $data = $this->toolJson($this->callTool($key, 'get_stats_timeseries', [
            'from' => now()->subDays(6)->toDateString(),
            'to' => now()->toDateString(),
        ]));

        $this->assertCount(7, $data['days']);
        $this->assertFalse($data['truncated']);
        $this->assertSame(['date', 'clicks', 'site_visitors', 'video_views', 'conversions', 'revenue'], array_keys($data['days'][0]));
    }

    public function test_get_stats_timeseries_returns_at_most_a_year_of_days(): void
    {
        // One row per day: three years would be over a thousand rows.
        $key = $this->mcpKey($this->agencyUser());

        $data = $this->toolJson($this->callTool($key, 'get_stats_timeseries', [
            'from' => now()->subYears(3)->toDateString(),
            'to' => now()->toDateString(),
        ]));

        $this->assertCount(366, $data['days']);
        $this->assertTrue($data['truncated']);
        $this->assertSame(now()->toDateString(), $data['days'][365]['date']);
        $this->assertStringContainsString('earlier days', $data['next_steps']);
    }

    // ── Connections ─────────────────────────────────────────────────────────

    public function test_disconnect_account_removes_social_account(): void
    {
        $user = $this->agencyUser();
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
        $user = $this->agencyUser();
        SocialAccount::create([
            'user_id' => $user->id, 'platform' => 'youtube', 'platform_account_id' => 'UC1', 'name' => 'Chan',
            'access_token' => 'access-1', 'refresh_token' => 'refresh-1', 'status' => 'connected',
        ]);

        $key = $this->mcpKey($user);
        $this->toolJson($this->callTool($key, 'disconnect_account', ['platform' => 'youtube']));

        $this->assertSame(0, SocialAccount::where('user_id', $user->id)->count());
        \Illuminate\Support\Facades\Http::assertSent(fn ($r) => $r->url() === \App\Services\Social\GoogleGrantRevoker::REVOKE_URL && $r['token'] === 'refresh-1');
    }

    public function test_disconnect_account_says_so_when_nothing_is_connected(): void
    {
        // Nothing to disconnect is not a failure; "Twitter" is read as x.
        $key = $this->mcpKey($this->agencyUser());
        $data = $this->toolJson($this->callTool($key, 'disconnect_account', ['platform' => 'Twitter']));

        $this->assertSame('not_connected', $data['status']);
        $this->assertSame('No connected x account found.', $data['message']);
    }

    public function test_list_connected_accounts_includes_beehiiv(): void
    {
        // Beehiiv is a separate connection type (its own model, API-key based
        // instead of OAuth) bolted on after these tools were written — it must
        // show up here the same way the other platforms do.
        $user = $this->agencyUser();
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
        $user = $this->agencyUser();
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
        $user = $this->agencyUser();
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
        $user = $this->agencyUser();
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

        $key = $this->mcpKey($this->agencyUser());
        $data = $this->toolJson($this->callTool($key, 'get_connect_url', ['platform' => 'youtube']));

        $this->assertSame('https://app.viewsmax.test/dashboard/connections', $data['connect_page_url']);
        $this->assertSame('youtube', $data['platform']);
        $this->assertStringContainsString('click Connect next to youtube', $data['next_steps']);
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

        $key = $this->mcpKey($this->agencyUser());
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

        $key = $this->mcpKey($this->agencyUser());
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

        $key = $this->mcpKey($this->agencyUser());
        $data = $this->toolJson($this->callTool($key, 'list_connected_accounts'));

        $this->assertContains('x', $data['supported_platforms']);
        $this->assertNotContains('facebook', $data['supported_platforms']);
        $this->assertStringContainsString("Other platforms can't be connected", $data['note']);
    }

    public function test_connected_accounts_point_to_the_connections_page_when_nothing_is_connected(): void
    {
        config(['mcp.frontend_url' => 'https://app.viewsmax.test/']);

        $user = $this->agencyUser();
        $key = $this->mcpKey($user);

        $data = $this->toolJson($this->callTool($key, 'list_connected_accounts'));
        $this->assertSame([], $data['accounts']);
        $this->assertSame('https://app.viewsmax.test/dashboard/connections', $data['connect_page_url']);
        $this->assertStringContainsString('connect_page_url', $data['next_steps']);
        $this->assertStringContainsString('click Connect', $data['next_steps']);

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
        $this->assertStringNotContainsString('click Connect', $data['next_steps']);
    }

    public function test_get_connect_url_rejects_unknown_platform(): void
    {
        $key = $this->mcpKey($this->agencyUser());
        $this->assertToolError($this->callTool($key, 'get_connect_url', ['platform' => 'myspace']));
    }

}
