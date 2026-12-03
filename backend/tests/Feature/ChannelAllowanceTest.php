<?php

namespace Tests\Feature;

use App\Models\Channel;
use App\Models\Plan;
use App\Models\Post;
use App\Models\PostTarget;
use App\Models\Role;
use App\Models\SocialAccount;
use App\Models\SocialHandleClaim;
use App\Models\User;
use App\Services\Social\ChannelLimitException;
use App\Services\Social\Providers\FacebookProvider;
use App\Services\Social\Providers\XProvider;
use App\Services\StripeService;
use App\Support\ChannelAllowance;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Grandfathered (legacy flat-price) subscribers keep the channel limit their
 * plan was sold with (config pricing.legacy_limits: Starter 5, Creator 30).
 * A connect past it is refused before anything is stored, on every connect
 * path; per-channel plans are never refused (each channel is billed).
 */
class ChannelAllowanceTest extends TestCase
{
    use RefreshDatabase;

    private Plan $starter;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'social.platforms.x.client_id' => 'x-client', 'social.platforms.x.client_secret' => 'x-secret',
            'social.platforms.facebook.client_id' => 'fb-client', 'social.platforms.facebook.client_secret' => 'fb-secret',
            'services.google.client_id' => 'gid', 'services.google.client_secret' => 'gsecret',
        ]);
        $this->starter = Plan::create([
            'name' => 'starter', 'display_name' => 'Starter', 'price' => 4, 'currency' => 'USD', 'billing_cycle' => 'monthly', 'is_active' => true,
            'stripe_price_id' => 'price_starter_m', 'stripe_price_id_yearly' => 'price_starter_y', 'legacy_prices' => ['price_starter_flat' => 29],
        ]);
        // Per-channel connects sync the Stripe quantity; nothing here is about that.
        $this->mock(StripeService::class, fn ($mock) => $mock->shouldReceive('updateSubscriptionQuantity')->andReturn(['id' => 'sub_1']));
    }

    /** A legacy Starter subscriber ($29 flat) with $channels Facebook Pages connected. */
    private function legacyUser(int $channels = 5, string $priceId = 'price_starter_flat'): User
    {
        $user = User::factory()->create(['email' => 'legacy'.uniqid().'@example.com']);
        $user->plans()->attach($this->starter->id, [
            'status' => 'active', 'stripe_subscription_id' => 'sub_1', 'stripe_price_id' => $priceId, 'quantity' => 1, 'expires_at' => now()->addMonth(),
        ]);
        foreach (range(1, $channels) as $i) {
            $this->page($user, "p$i");
        }

        return $user;
    }

    private function page(User $user, string $id): SocialAccount
    {
        return SocialAccount::create(['user_id' => $user->id, 'platform' => 'facebook', 'platform_account_id' => $id, 'name' => "Page $id", 'access_token' => 'tok', 'status' => 'connected']);
    }

    private function fakeX(string $id = '111'): void
    {
        Http::fake([
            'api.twitter.com/2/oauth2/token' => Http::response(['access_token' => 'tok', 'refresh_token' => 'ref', 'expires_in' => 7200, 'scope' => 'tweet.read tweet.write users.read offline.access media.write']),
            'api.twitter.com/2/users/me*' => Http::response(['data' => ['id' => $id, 'name' => 'Jo', 'username' => 'jo']]),
        ]);
    }

    private function auth(User $user): array
    {
        $this->app['auth']->forgetGuards();

        return ['Authorization' => 'Bearer '.$user->createToken('t')->plainTextToken, 'Accept' => 'application/json'];
    }

    public function test_a_legacy_starter_subscriber_is_refused_a_sixth_channel_before_anything_is_stored(): void
    {
        $this->fakeX();
        $user = $this->legacyUser(5);

        try {
            (new XProvider)->connectFromCode($user, 'code', 'https://app/cb');
            $this->fail('expected ChannelLimitException');
        } catch (ChannelLimitException $e) {
            $this->assertSame('Your legacy Starter plan includes 5 channels. Switch to per-channel pricing in Billing to add more.', $e->getMessage());
        }

        $this->assertSame(0, SocialAccount::where('platform', 'x')->count());
        $this->assertSame(0, SocialHandleClaim::where('platform', 'x')->count(), 'a refused connect claims nothing');
    }

    public function test_below_the_limit_a_legacy_subscriber_can_connect(): void
    {
        $this->fakeX();
        $user = $this->legacyUser(4);

        (new XProvider)->connectFromCode($user, 'code', 'https://app/cb');

        $this->assertSame(5, $user->socialAccounts()->count());
    }

    public function test_the_connect_endpoint_answers_422_with_the_reason(): void
    {
        $this->fakeX();
        $user = $this->legacyUser(5);

        $headers = $this->auth($user);
        $state = $this->withHeaders($headers)
            ->getJson('/api/social/x/auth-url?redirect_uri=https://app.test/social/callback')
            ->assertOk()->json('data.state');

        $this->withHeaders($headers)
            ->postJson('/api/social/x/exchange', ['code' => 'code', 'state' => $state])
            ->assertStatus(422)
            ->assertJsonFragment(['message' => 'Your legacy Starter plan includes 5 channels. Switch to per-channel pricing in Billing to add more.']);
    }

    public function test_reconnecting_an_account_already_connected_is_allowed_at_the_limit(): void
    {
        $this->fakeX('111');
        $user = $this->legacyUser(4);
        SocialAccount::create(['user_id' => $user->id, 'platform' => 'x', 'platform_account_id' => '111', 'name' => 'Jo', 'access_token' => 'old', 'status' => 'needs_reauth']);

        (new XProvider)->connectFromCode($user, 'code', 'https://app/cb');

        $this->assertSame('connected', SocialAccount::where('platform', 'x')->sole()->status);
    }

    public function test_a_channel_posted_to_and_disconnected_this_period_still_takes_a_place(): void
    {
        $this->fakeX();
        $user = $this->legacyUser(5);
        $posted = SocialAccount::where('platform_account_id', 'p5')->sole();
        $post = $user->posts()->create(['caption' => 'hi', 'media' => [], 'status' => Post::STATUS_SCHEDULED, 'scheduled_at' => now()]);
        $post->targets()->create(['platform' => 'facebook', 'social_account_id' => $posted->id, 'status' => PostTarget::STATUS_PENDING])
            ->update(['status' => PostTarget::STATUS_PUBLISHED, 'published_at' => now()]);
        $posted->delete();

        $this->expectException(ChannelLimitException::class);
        (new XProvider)->connectFromCode($user, 'code', 'https://app/cb');
    }

    public function test_per_channel_subscribers_are_never_refused(): void
    {
        $this->fakeX();
        $user = $this->legacyUser(5, 'price_starter_m');

        (new XProvider)->connectFromCode($user, 'code', 'https://app/cb');

        $this->assertNull(ChannelAllowance::limit($user));
        $this->assertSame(6, $user->socialAccounts()->count());
    }

    public function test_admins_and_promotional_customers_are_exempt(): void
    {
        $user = $this->legacyUser(5);
        $user->roles()->attach(Role::firstOrCreate(['name' => 'admin'], ['display_name' => 'Administrator'])->id);

        $this->assertNull(ChannelAllowance::limit($user->fresh()));
    }

    public function test_a_retired_plan_uses_its_own_channel_limit(): void
    {
        $pro = Plan::create(['name' => 'pro', 'display_name' => 'Pro', 'price' => 59, 'currency' => 'USD', 'is_active' => false, 'stripe_price_id' => 'price_pro', 'max_channels' => 2]);
        $user = User::factory()->create();
        $user->plans()->attach($pro->id, ['status' => 'active', 'stripe_subscription_id' => 'sub_pro', 'stripe_price_id' => 'price_pro', 'expires_at' => now()->addMonth()]);
        $this->page($user, 'p1');
        $this->page($user, 'p2');

        $this->assertSame('Your Pro plan includes 2 channels. Switch to per-channel pricing in Billing to add more.', ChannelAllowance::refusal($user, 'x', ['111']));
    }

    public function test_any_other_path_is_stopped_by_the_model_backstop(): void
    {
        $user = $this->legacyUser(5);

        try {
            $this->page($user, 'p6');
            $this->fail('expected ChannelLimitException');
        } catch (ChannelLimitException) {
        }

        $this->assertSame(5, $user->socialAccounts()->count());
    }

    public function test_a_facebook_connect_over_the_limit_creates_no_pages(): void
    {
        Http::fake([
            '*/oauth/access_token*' => Http::response(['access_token' => 'long', 'token_type' => 'bearer', 'expires_in' => 5184000]),
            '*/me/permissions*' => Http::response(['data' => collect((array) config('social.platforms.facebook.scopes', []))->map(fn ($p) => ['permission' => $p, 'status' => 'granted'])->all()]),
            '*/me/accounts*' => Http::response(['data' => [
                ['id' => 'new-1', 'name' => 'New One', 'access_token' => 'pt1'],
                ['id' => 'new-2', 'name' => 'New Two', 'access_token' => 'pt2'],
            ]]),
            '*' => Http::response([], 200), // never reach the real Graph API
        ]);
        $user = $this->legacyUser(4);

        try {
            app(FacebookProvider::class)->connectFromCode($user, 'code', 'https://app/cb');
            $this->fail('expected ChannelLimitException');
        } catch (ChannelLimitException) {
        }

        $this->assertSame(0, SocialAccount::whereIn('platform_account_id', ['new-1', 'new-2'])->count(), 'all or nothing');
    }

    public function test_the_youtube_connect_answers_422_and_keeps_the_tokens_already_stored(): void
    {
        Http::fake([
            'oauth2.googleapis.com/token' => Http::response(['access_token' => 'new-at', 'refresh_token' => 'new-rt', 'expires_in' => 3600, 'token_type' => 'Bearer', 'scope' => 'https://www.googleapis.com/auth/youtube.readonly']),
            'www.googleapis.com/youtube/v3/channels*' => Http::response(['items' => [[
                'id' => 'chan-new',
                'snippet' => ['title' => 'New Channel', 'description' => '', 'customUrl' => '@new', 'publishedAt' => '2020-01-01T00:00:00Z', 'thumbnails' => ['default' => ['url' => 'https://img/d.png']]],
                'statistics' => ['subscriberCount' => '1', 'videoCount' => '1', 'viewCount' => '1'],
            ]]]),
            '*' => Http::response([], 200),
        ]);
        $user = $this->legacyUser(5);
        $user->forceFill(['youtube_access_token' => 'kept-at', 'youtube_refresh_token' => 'kept-rt'])->save();

        $this->withHeaders($this->auth($user))
            ->postJson('/api/auth/youtube/exchange', ['code' => 'c', 'redirect_uri' => 'https://app.test/oauth/callback'])
            ->assertStatus(422)
            ->assertJsonFragment(['message' => 'Your legacy Starter plan includes 5 channels. Switch to per-channel pricing in Billing to add more.']);

        $this->assertSame(0, Channel::count());
        $this->assertSame(0, SocialAccount::where('platform', 'youtube')->count());
        $this->assertSame('kept-at', $user->fresh()->youtube_access_token);
    }

    public function test_the_legacy_tiktok_exchange_answers_422(): void
    {
        config(['services.tiktok.client_key' => 'tk', 'services.tiktok.client_secret' => 'ts', 'social.platforms.tiktok.client_id' => 'tk', 'social.platforms.tiktok.client_secret' => 'ts']);
        Http::fake([
            'open.tiktokapis.com/v2/oauth/token/' => Http::response(['access_token' => 'tt', 'refresh_token' => 'tr', 'expires_in' => 86400, 'open_id' => 'tt-open']),
            'open.tiktokapis.com/v2/user/info/*' => Http::response(['data' => ['user' => ['open_id' => 'tt-open', 'display_name' => 'Tik', 'avatar_url' => 'https://img/a.png']]]),
        ]);
        $user = $this->legacyUser(5);

        $this->withHeaders($this->auth($user))
            ->postJson('/api/auth/tiktok/exchange', ['code' => 'c', 'redirect_uri' => 'https://app.test/cb', 'code_verifier' => str_repeat('v', 43)])
            ->assertStatus(422)
            ->assertJsonFragment(['message' => 'Your legacy Starter plan includes 5 channels. Switch to per-channel pricing in Billing to add more.']);

        $this->assertSame(0, SocialAccount::where('platform', 'tiktok')->count());
    }
}
