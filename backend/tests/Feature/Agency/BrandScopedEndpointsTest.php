<?php

namespace Tests\Feature\Agency;

use App\Models\AgencyMember;
use App\Models\Brand;
use App\Models\Connection;
use App\Models\Offer;
use App\Models\Post;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Staff and clients see only their brands; agency admins see every brand, or
 * one brand when the switcher sends X-Brand-Id.
 */
class BrandScopedEndpointsTest extends TestCase
{
    use AgencyTestHelpers;
    use RefreshDatabase;

    private User $owner;

    private Brand $brandA;

    private Brand $brandB;

    private SocialAccount $xA;

    private SocialAccount $xB;

    private Connection $ytA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->owner = $this->agencyOwner();
        $this->xA = $this->account('x', 'xa');
        $this->xB = $this->account('x', 'xb');
        $this->ytA = $this->owner->connections()->create(['provider' => 'youtube', 'account_name' => 'Chan A', 'account_id' => 'UCA', 'access_token' => 't']);

        $this->brandA = $this->brandFor($this->owner, 'Brand A');
        $this->brandA->socialAccounts()->attach($this->xA->id);
        $this->brandA->connections()->attach($this->ytA->id);
        $this->brandB = $this->brandFor($this->owner, 'Brand B');
        $this->brandB->socialAccounts()->attach($this->xB->id);
    }

    private function account(string $platform, string $id): SocialAccount
    {
        return $this->owner->socialAccounts()->create([
            'platform' => $platform, 'platform_account_id' => $id, 'name' => "Acct {$id}", 'username' => $id,
            'access_token' => 't', 'token_expires_at' => now()->addDay(), 'scopes' => [], 'status' => SocialAccount::STATUS_CONNECTED,
        ]);
    }

    private function postOn(SocialAccount|null $account, string $caption, ?Brand $brand = null): Post
    {
        $post = Post::create(['user_id' => $this->owner->id, 'caption' => $caption, 'status' => Post::STATUS_DRAFT, 'brand_id' => $brand?->id]);
        $post->targets()->create(['platform' => $account?->platform ?? 'x', 'social_account_id' => $account?->id, 'status' => 'pending']);

        return $post;
    }

    private function staffOfA(): User
    {
        return $this->agencyMember($this->owner, AgencyMember::ROLE_STAFF, [$this->brandA]);
    }

    public function test_staff_see_only_their_brands_posts(): void
    {
        $this->postOn($this->xA, 'A post');
        $this->postOn($this->xB, 'B post');
        $this->postOn(null, 'Legacy unpinned');
        Post::create(['user_id' => $this->owner->id, 'caption' => 'Filed under A', 'status' => 'draft', 'brand_id' => $this->brandA->id]);

        $captions = collect($this->as($this->staffOfA())->getJson('/api/posts')->assertOk()->json('data'))->pluck('caption')->sort()->values()->all();

        $this->assertSame(['A post', 'Filed under A'], $captions);
    }

    public function test_a_post_outside_the_scope_is_not_found(): void
    {
        $b = $this->postOn($this->xB, 'B post');
        $staff = $this->staffOfA();

        $this->as($staff)->getJson("/api/posts/{$b->id}")->assertNotFound();
        $this->as($staff)->putJson("/api/posts/{$b->id}", ['caption' => 'hijack'])->assertNotFound();
        $this->as($staff)->deleteJson("/api/posts/{$b->id}")->assertNotFound();
    }

    public function test_admins_see_everything_or_one_brand_with_the_header(): void
    {
        $this->postOn($this->xA, 'A post');
        $this->postOn($this->xB, 'B post');
        $this->postOn(null, 'Legacy unpinned');

        $this->as($this->owner)->getJson('/api/posts')->assertJsonCount(3, 'data');
        $this->as($this->owner, ['X-Brand-Id' => (string) $this->brandB->id])->getJson('/api/posts')
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.caption', 'B post');
    }

    public function test_the_header_must_name_a_brand_in_reach(): void
    {
        $foreign = $this->brandFor(User::factory()->create(), 'Other');

        $this->as($this->staffOfA(), ['X-Brand-Id' => (string) $this->brandB->id])->getJson('/api/posts')->assertForbidden();
        $this->as($this->owner, ['X-Brand-Id' => (string) $foreign->id])->getJson('/api/posts')->assertNotFound();
    }

    public function test_staff_with_no_brands_see_nothing(): void
    {
        $this->postOn($this->xA, 'A post');
        $nobody = $this->agencyMember($this->owner, AgencyMember::ROLE_CLIENT);

        $this->as($nobody)->getJson('/api/posts')->assertOk()->assertJsonCount(0, 'data');
        $this->as($nobody)->getJson('/api/social/accounts')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_accounts_connections_and_brands_follow_the_scope(): void
    {
        $staff = $this->staffOfA();

        $this->as($staff)->getJson('/api/social/accounts')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $this->xA->id);
        $this->as($staff)->getJson('/api/connections')->assertJsonCount(1, 'data');
        $this->as($staff)->getJson('/api/brands')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Brand A');
        $this->as($this->owner)->getJson('/api/brands')->assertJsonCount(2, 'data');
    }

    public function test_performance_analytics_cover_only_the_scope(): void
    {
        $ids = collect($this->as($this->staffOfA())->getJson('/api/analytics/performance')->assertOk()->json('data.accounts'))->pluck('id')->all();

        $this->assertSame([$this->xA->id], $ids);
    }

    public function test_a_new_post_is_filed_under_the_current_brand_and_must_target_its_accounts(): void
    {
        $staff = $this->staffOfA();

        $this->as($staff)->postJson('/api/posts', [
            'caption' => 'For A', 'status' => 'draft', 'targets' => [['platform' => 'x', 'social_account_id' => $this->xA->id]],
        ])->assertCreated();
        $this->assertSame($this->brandA->id, Post::where('caption', 'For A')->value('brand_id'));

        $this->as($staff)->postJson('/api/posts', [
            'caption' => 'Sneaky', 'status' => 'draft', 'targets' => [['platform' => 'x', 'social_account_id' => $this->xB->id]],
        ])->assertUnprocessable();

        $this->as($staff)->postJson('/api/posts', ['caption' => 'Unpinned', 'status' => 'draft', 'platforms' => ['x']])
            ->assertUnprocessable();
    }

    public function test_offers_are_filed_under_the_current_brand(): void
    {
        $this->owner->offers()->create(['offer_url' => 'https://example.com/old']);

        $this->as($this->owner, ['X-Brand-Id' => (string) $this->brandA->id])
            ->postJson('/api/tracking-events', ['offer_url' => 'https://example.com/a'])
            ->assertSuccessful();

        $this->assertSame($this->brandA->id, Offer::where('offer_url', 'https://example.com/a')->value('brand_id'));

        $urls = collect($this->as($this->staffOfA())->getJson('/api/tracking-events')->assertOk()->json('data'))->pluck('offer_url')->all();
        $this->assertSame(['https://example.com/a'], $urls);

        $this->as($this->owner)->getJson('/api/tracking-events')->assertJsonCount(2, 'data');
    }

    public function test_the_offer_date_filter_never_reaches_another_users_offers(): void
    {
        $stranger = User::factory()->create();
        $offer = $stranger->offers()->create(['offer_url' => 'https://example.com/theirs']);
        \App\Models\TrackingLink::create(['tracking_event_id' => $offer->id, 'placement' => 'youtube', 'parameter_id' => 'trk-theirs', 'name' => 'theirs']);

        $urls = collect($this->as($this->owner)->getJson('/api/tracking-events?from='.now()->subDay()->toDateString())->assertOk()->json('data'))
            ->pluck('offer_url')->all();

        $this->assertNotContains('https://example.com/theirs', $urls);
    }

    public function test_boost_settings_follow_the_scope(): void
    {
        \App\Models\BoostSetting::create(['user_id' => $this->owner->id, 'social_account_id' => $this->xA->id, 'feature' => 'auto_repost', 'enabled' => true, 'likes_threshold' => 5]);
        \App\Models\BoostSetting::create(['user_id' => $this->owner->id, 'social_account_id' => $this->xB->id, 'feature' => 'auto_repost', 'enabled' => true, 'likes_threshold' => 5]);

        $this->as($this->staffOfA())->getJson('/api/boosts/settings')->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.social_account_id', $this->xA->id);
    }

    public function test_youtube_channels_follow_the_scope(): void
    {
        \App\Models\Channel::create(['user_id' => $this->owner->id, 'youtube_channel_id' => 'UCA', 'channel_name' => 'Chan A']);
        \App\Models\Channel::create(['user_id' => $this->owner->id, 'youtube_channel_id' => 'UCB', 'channel_name' => 'Chan B']);

        $names = collect($this->as($this->staffOfA())->getJson('/api/channels')->assertOk()->json('data'))->pluck('channel_name')->all();

        $this->assertSame(['Chan A'], $names);
    }
}
