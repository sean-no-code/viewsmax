<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\User;
use App\Services\StripeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Covers the Pricing + Features ticket: numeric plan limits, the offers cap
 * (with soft-delete), and downgrade-over-cap blocking. Channels/posts limits
 * are stored in plan data but intentionally left dormant (see CLAUDE.md).
 */
class PlanLimitsTest extends TestCase
{
    use RefreshDatabase;

    /** Log in and return auth headers, mirroring OfferFlowTest. */
    private function authHeaders(User $user): array
    {
        $login = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);
        $login->assertOk();

        return [
            'Authorization' => 'Bearer ' . $login->json('data.token'),
            'Accept' => 'application/json',
        ];
    }

    private function plan(string $name, array $limits = [], ?string $priceId = null): Plan
    {
        return Plan::create(array_merge([
            'name' => $name,
            'display_name' => ucfirst($name),
            'price' => 29.00,
            'currency' => 'USD',
            'billing_cycle' => 'monthly',
            'is_active' => true,
            'stripe_price_id' => $priceId,
        ], $limits));
    }

    private function subscribe(User $user, Plan $plan): void
    {
        $user->plans()->attach($plan->id, [
            'stripe_subscription_id' => 'sub_' . $plan->name,
            'stripe_price_id' => $plan->stripe_price_id,
            'status' => 'active',
            'starts_at' => now(),
            'expires_at' => now()->addMonth(),
        ]);
    }

    private function createOffer(array $headers, string $name): \Illuminate\Testing\TestResponse
    {
        return $this->withHeaders($headers)->postJson('/api/tracking-events', [
            'name' => $name,
            'offer_url' => 'https://example.com/' . str()->slug($name),
        ]);
    }

    // --- Plan data ---------------------------------------------------------

    public function test_seeded_plans_expose_numeric_limits(): void
    {
        $this->seed(\Database\Seeders\PlanSeeder::class);

        $user = User::factory()->create();
        $headers = $this->authHeaders($user);

        $response = $this->withHeaders($headers)->getJson('/api/plans');
        $response->assertOk();

        $plans = collect($response->json('data'))->keyBy('name');

        // Channels are paid for, not capped (per-channel pricing).
        $this->assertNull($plans['starter']['max_channels']);
        $this->assertSame(1, $plans['starter']['max_offers']);
        $this->assertSame(400, $plans['starter']['max_posts_per_month']);

        $this->assertNull($plans['creator']['max_channels']);
        $this->assertSame(5, $plans['creator']['max_offers']);
        $this->assertNull($plans['creator']['max_posts_per_month']); // unlimited

        $this->assertNull($plans['agency']['max_channels']); // unlimited
        $this->assertNull($plans['agency']['max_offers']); // unlimited

        // Pro is no longer sold: a fresh database never gets the row.
        $this->assertFalse($plans->has('pro'));
        $this->assertDatabaseMissing('plans', ['name' => 'pro']);
    }

    public function test_seeding_retires_the_pro_plan_and_keeps_its_subscribers(): void
    {
        // As on production: Pro exists, is linked to its Stripe price and has a subscriber.
        $pro = $this->plan('pro', ['max_offers' => 10], 'price_pro');
        $subscriber = User::factory()->create();
        $this->subscribe($subscriber, $pro);

        $this->seed(\Database\Seeders\PlanSeeder::class);

        // Kept, still linked to its price (renewal webhooks find the plan by it), not for sale.
        $this->assertDatabaseHas('plans', ['id' => $pro->id, 'stripe_price_id' => 'price_pro', 'is_active' => false]);
        $this->assertSame('pro', $subscriber->fresh()->activePlan()->name);

        $names = collect($this->withHeaders($this->authHeaders($subscriber))->getJson('/api/plans')->json('data'))->pluck('name');
        $this->assertFalse($names->contains('pro'));
        $this->assertEqualsCanonicalizing(['free', 'starter', 'creator', 'agency'], $names->all());
    }

    public function test_the_retire_pro_migration_takes_the_plan_off_sale(): void
    {
        // Deploys run migrations, not the seeder, so this is what retires Pro in production.
        $pro = $this->plan('pro', [], 'price_pro');
        $starter = $this->plan('starter', [], 'price_starter');

        (require database_path('migrations/2026_11_23_120000_retire_the_pro_plan.php'))->up();

        $this->assertFalse($pro->fresh()->is_active);
        $this->assertSame('price_pro', $pro->fresh()->stripe_price_id);
        $this->assertTrue($starter->fresh()->is_active);
    }

    public function test_changing_to_a_retired_plan_is_refused(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user, $this->plan('starter', [], 'price_starter'));
        $this->plan('pro', ['is_active' => false], 'price_pro');

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldNotReceive('changeSubscriptionPrice');
        });

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/user-plans/change-plan', ['price_id' => 'price_pro'])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'The Pro plan is no longer available.');

        $this->assertSame('starter', $user->fresh()->activePlan()->name);
    }

    public function test_seeding_retires_legacy_plans_without_deleting_them(): void
    {
        // Simulate pre-existing legacy plans (as on staging/prod).
        $legacy = Plan::create([
            'name' => 'creator_pro',
            'display_name' => 'Creator Pro',
            'price' => 29.99,
            'currency' => 'USD',
            'billing_cycle' => 'monthly',
            'is_active' => true,
        ]);

        $this->seed(\Database\Seeders\PlanSeeder::class);

        // Row still exists (no data loss / subscribers untouched) but is inactive.
        $this->assertDatabaseHas('plans', [
            'id' => $legacy->id,
            'name' => 'creator_pro',
            'is_active' => false,
        ]);

        // ...and it's gone from the public pricing page, which now shows the tiers.
        $user = User::factory()->create();
        $headers = $this->authHeaders($user);
        $names = collect($this->withHeaders($headers)->getJson('/api/plans')->json('data'))
            ->pluck('name');

        $this->assertFalse($names->contains('creator_pro'));
        $this->assertTrue($names->contains('starter'));
        $this->assertTrue($names->contains('agency'));
    }

    // --- Per-channel pricing -----------------------------------------------

    /** The six configured tiered prices, as .env would set them. */
    private function configurePerChannelPrices(): void
    {
        config(['services.stripe.prices' => [
            'starter' => ['month' => 'price_starter_m', 'year' => 'price_starter_y'],
            'creator' => ['month' => 'price_creator_m', 'year' => 'price_creator_y'],
            'agency' => ['month' => 'price_agency_m', 'year' => 'price_agency_y'],
        ]]);
    }

    public function test_seeded_plans_are_sold_per_channel(): void
    {
        $this->configurePerChannelPrices();
        $this->seed(\Database\Seeders\PlanSeeder::class);

        $plans = collect($this->withHeaders($this->authHeaders(User::factory()->create()))->getJson('/api/plans')->json('data'))->keyBy('name');

        foreach (['starter' => '4.00', 'creator' => '7.00', 'agency' => '10.00'] as $name => $firstChannel) {
            $this->assertNull($plans[$name]['max_channels'], "$name has no channel cap");
            $this->assertSame($firstChannel, $plans[$name]['price'], "$name price is its first channel");
            $this->assertSame("price_{$name}_m", $plans[$name]['stripe_price_id']);
            $this->assertSame("price_{$name}_y", $plans[$name]['stripe_price_id_yearly']);
            $this->assertSame(config("pricing.tiers.$name"), $plans[$name]['channel_tiers']);
        }

        $this->assertNull($plans['free']['channel_tiers']);
        $this->assertNull($plans['free']['stripe_price_id_yearly']);
    }

    public function test_reseeding_keeps_a_per_channel_plans_price_at_its_first_channel(): void
    {
        // The flat-price guard (a linked plan keeps the price Stripe synced) must not
        // leave a per-channel row at its old flat amount.
        $this->configurePerChannelPrices();
        $this->plan('creator', ['price' => 39.00], 'price_creator_m');

        $this->seed(\Database\Seeders\PlanSeeder::class);

        $this->assertSame('7.00', (string) Plan::where('name', 'creator')->value('price'));
    }

    public function test_the_per_channel_migration_grandfathers_the_flat_price(): void
    {
        // As on production: Creator is a $39 flat plan with a subscriber on that price.
        $this->configurePerChannelPrices();
        $creator = $this->plan('creator', ['max_channels' => 30, 'price' => 39.00], 'price_creator_flat');
        $subscriber = User::factory()->create();
        $this->subscribe($subscriber, $creator);
        $pro = $this->plan('pro', ['is_active' => false], 'price_pro');

        (require database_path('migrations/2026_12_02_120100_move_plans_to_per_channel_pricing.php'))->up();

        $creator->refresh();
        $this->assertSame('price_creator_m', $creator->stripe_price_id);
        $this->assertSame('price_creator_y', $creator->stripe_price_id_yearly);
        $this->assertEquals(['price_creator_flat' => 39.0], $creator->legacy_prices);
        $this->assertSame('7.00', (string) $creator->price);
        $this->assertNull($creator->max_channels);
        $this->assertTrue($creator->is_active);

        // The subscriber keeps the plan, pays what they paid, and nobody else can buy that price.
        $this->assertTrue(Plan::findByStripePriceId('price_creator_flat')->is($creator));
        $this->assertEquals(39.0, $creator->legacyAmountFor('price_creator_flat'));
        $this->assertFalse($creator->sellsPrice('price_creator_flat'));
        $this->assertNull($creator->intervalOf('price_creator_flat'));
        $this->assertSame('creator', $subscriber->fresh()->activePlan()->name);
        $this->assertSame('price_creator_flat', $subscriber->fresh()->activePlan()->pivot->stripe_price_id);

        // Flat retired plans are untouched.
        $pro->refresh();
        $this->assertSame('price_pro', $pro->stripe_price_id);
        $this->assertNull($pro->legacy_prices);
        $this->assertFalse($pro->isPerChannel());
    }

    public function test_the_per_channel_migration_is_safe_without_the_new_prices_configured(): void
    {
        // Env not set yet: the row must not keep selling its flat id as if it were tiered.
        config(['services.stripe.prices' => ['starter' => ['month' => null, 'year' => null]]]);
        $starter = $this->plan('starter', ['price' => 19.00], 'price_starter_flat');

        (require database_path('migrations/2026_12_02_120100_move_plans_to_per_channel_pricing.php'))->up();

        $starter->refresh();
        $this->assertNull($starter->stripe_price_id);
        $this->assertEquals(['price_starter_flat' => 19.0], $starter->legacy_prices);
        $this->assertFalse($starter->sellsPrice('price_starter_flat'));
        $this->assertTrue(Plan::findByStripePriceId('price_starter_flat')->is($starter));
    }

    public function test_plans_are_found_by_any_of_their_stripe_price_ids(): void
    {
        $creator = $this->plan('creator', [
            'stripe_price_id_yearly' => 'price_creator_y',
            'legacy_prices' => ['price_creator_flat' => 39, 'price_creator_older' => 29],
        ], 'price_creator_m');
        $retired = $this->plan('pro', ['is_active' => false, 'stripe_price_id_yearly' => 'price_pro_y'], 'price_pro');

        foreach (['price_creator_m', 'price_creator_y', 'price_creator_flat', 'price_creator_older'] as $id) {
            $this->assertTrue(Plan::findByStripePriceId($id)?->is($creator), $id);
        }
        $this->assertNull(Plan::findByStripePriceId('price_nope'));
        $this->assertNull(Plan::findByStripePriceId(null));

        $this->assertSame('month', $creator->intervalOf('price_creator_m'));
        $this->assertSame('year', $creator->intervalOf('price_creator_y'));
        $this->assertNull($creator->intervalOf('price_creator_flat'));
        $this->assertSame('price_creator_y', $creator->priceIdFor('year'));
        $this->assertSame('price_creator_m', $creator->priceIdFor('month'));

        $this->assertTrue($creator->sellsPrice('price_creator_m'));
        $this->assertTrue($creator->sellsPrice('price_creator_y'));
        $this->assertFalse($creator->sellsPrice('price_creator_flat'));
        $this->assertFalse($retired->sellsPrice('price_pro'), 'a retired plan sells nothing');
        $this->assertFalse($retired->sellsPrice('price_pro_y'));

        $this->assertTrue($creator->isPerChannel());
        $this->assertEquals(29.0, $creator->legacyAmountFor('price_creator_older'));
        $this->assertNull($creator->legacyAmountFor('price_creator_m'));
    }

    // --- Offers cap --------------------------------------------------------

    public function test_offer_creation_is_blocked_at_the_plan_limit(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user, $this->plan('starter', ['max_offers' => 1]));
        $headers = $this->authHeaders($user);

        $this->createOffer($headers, 'First')->assertCreated();

        $blocked = $this->createOffer($headers, 'Second');
        $blocked->assertStatus(422);
        $this->assertStringContainsString('offer', strtolower($blocked->json('message') ?? ''));
    }

    public function test_soft_deleted_offer_does_not_count_toward_the_limit(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user, $this->plan('starter', ['max_offers' => 1]));
        $headers = $this->authHeaders($user);

        $first = $this->createOffer($headers, 'First');
        $first->assertCreated();
        $offerId = $first->json('id');

        // Soft-delete it, then a new offer should be allowed again.
        $this->withHeaders($headers)->deleteJson("/api/tracking-events/{$offerId}")
            ->assertNoContent();

        $this->createOffer($headers, 'Second')->assertCreated();

        // The deleted one is hidden from listings.
        $this->withHeaders($headers)->getJson('/api/tracking-events')
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_user_without_an_active_plan_is_locked_out_before_any_cap_applies(): void
    {
        // A past_due / expired / never-subscribed user with no open signup window
        // has no access at all (UserAccess::ACCESS_EXPIRED) — they never reach the
        // offer cap, let alone get unlimited offers.
        $this->plan('free', ['max_offers' => 0]);

        $user = User::factory()->withoutWindow()->create();
        $past = $this->plan('pro', ['max_offers' => 10], 'price_pro');
        $user->plans()->attach($past->id, [
            'stripe_subscription_id' => 'sub_pastdue',
            'stripe_price_id' => 'price_pro',
            'status' => 'past_due',
            'starts_at' => now()->subMonth(),
            'expires_at' => now()->subDay(),
        ]);

        $headers = $this->authHeaders($user);

        $this->createOffer($headers, 'Should be blocked')
            ->assertStatus(402)
            ->assertJsonPath('code', 'subscription_inactive');
    }

    public function test_unlimited_plan_allows_many_offers(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user, $this->plan('agency', ['max_offers' => null]));
        $headers = $this->authHeaders($user);

        $this->createOffer($headers, 'One')->assertCreated();
        $this->createOffer($headers, 'Two')->assertCreated();
        $this->createOffer($headers, 'Three')->assertCreated();
    }

    // --- Downgrade over cap ------------------------------------------------

    public function test_downgrade_is_blocked_when_over_the_target_offer_cap(): void
    {
        $user = User::factory()->create();
        $pro = $this->plan('pro', ['max_offers' => 10], 'price_pro');
        $this->plan('starter', ['max_offers' => 1], 'price_starter');
        $this->subscribe($user, $pro);
        $headers = $this->authHeaders($user);

        // Three active offers — over the Starter cap of 1.
        $this->createOffer($headers, 'One')->assertCreated();
        $this->createOffer($headers, 'Two')->assertCreated();
        $this->createOffer($headers, 'Three')->assertCreated();

        // Stripe must not be touched when the downgrade is blocked.
        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldNotReceive('changeSubscriptionPrice');
        });

        $response = $this->withHeaders($headers)->postJson('/api/user-plans/change-plan', [
            'price_id' => 'price_starter',
        ]);

        $response->assertStatus(422);
        $this->assertStringContainsString('delete', strtolower($response->json('message') ?? ''));
    }

    public function test_upgrade_is_never_blocked_by_the_offer_cap(): void
    {
        $user = User::factory()->create();
        $starter = $this->plan('starter', ['max_offers' => 1], 'price_starter');
        $this->plan('pro', ['max_offers' => 10], 'price_pro');
        $this->subscribe($user, $starter);
        $headers = $this->authHeaders($user);

        // At the Starter cap (1 offer); upgrading to Pro must still go through.
        $this->createOffer($headers, 'Only one')->assertCreated();

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('changeSubscriptionPrice')
                ->once()
                ->with('sub_starter', 'price_pro', null) // a flat plan sends no quantity
                ->andReturn(['status' => 'active']);
        });

        $response = $this->withHeaders($headers)->postJson('/api/user-plans/change-plan', [
            'price_id' => 'price_pro',
        ]);

        $response->assertOk()->assertJsonPath('success', true);
    }

    public function test_upgrade_to_unlimited_tier_is_allowed_over_any_count(): void
    {
        $user = User::factory()->create();
        $creator = $this->plan('creator', ['max_offers' => 5], 'price_creator');
        $this->plan('agency', ['max_offers' => null], 'price_agency'); // unlimited
        $this->subscribe($user, $creator);
        $headers = $this->authHeaders($user);

        foreach (['a', 'b', 'c', 'd', 'e'] as $n) {
            $this->createOffer($headers, "Offer {$n}")->assertCreated();
        }

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('changeSubscriptionPrice')->once()->andReturn(['status' => 'active']);
        });

        $this->withHeaders($headers)->postJson('/api/user-plans/change-plan', [
            'price_id' => 'price_agency',
        ])->assertOk();
    }

    public function test_downgrade_proceeds_when_within_the_target_cap(): void
    {
        $user = User::factory()->create();
        $pro = $this->plan('pro', ['max_offers' => 10], 'price_pro');
        $this->plan('starter', ['max_offers' => 1], 'price_starter');
        $this->subscribe($user, $pro);
        $headers = $this->authHeaders($user);

        $this->createOffer($headers, 'Only one')->assertCreated();

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('changeSubscriptionPrice')
                ->once()
                ->andReturn(['status' => 'active']);
        });

        $response = $this->withHeaders($headers)->postJson('/api/user-plans/change-plan', [
            'price_id' => 'price_starter',
        ]);

        $response->assertOk()->assertJsonPath('success', true);
    }

    public function test_upgrade_updates_local_plan_so_the_new_cap_applies_immediately(): void
    {
        // After upgrading Starter -> Pro the local subscription must point at Pro
        // immediately (not wait on the webhook), so the higher offer cap applies.
        $user = User::factory()->create();
        $starter = $this->plan('starter', ['max_offers' => 1], 'price_starter');
        $pro = $this->plan('pro', ['max_offers' => 10], 'price_pro');
        $this->subscribe($user, $starter);
        $headers = $this->authHeaders($user);

        $this->createOffer($headers, 'First')->assertCreated();

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('changeSubscriptionPrice')->once()->andReturn(['status' => 'active']);
        });

        $this->withHeaders($headers)->postJson('/api/user-plans/change-plan', [
            'price_id' => 'price_pro',
        ])->assertOk();

        // The active subscription row now references Pro + the Pro price.
        $this->assertDatabaseHas('user_plans', [
            'user_id' => $user->id,
            'plan_id' => $pro->id,
            'stripe_price_id' => 'price_pro',
            'status' => 'active',
        ]);

        // ...and a second offer is now allowed under the Pro cap.
        $this->createOffer($headers, 'Second')->assertCreated();
    }

    public function test_change_plan_works_while_subscription_is_trialing(): void
    {
        // During the free trial the pivot status is 'trialing', not 'active'.
        // Upgrading/downgrading must still find the subscription.
        $user = User::factory()->create();
        $creator = $this->plan('creator', ['max_offers' => 5], 'price_creator');
        $pro = $this->plan('pro', ['max_offers' => 10], 'price_pro');

        $user->plans()->attach($creator->id, [
            'stripe_subscription_id' => 'sub_trialing',
            'stripe_price_id' => 'price_creator',
            'status' => 'trialing',
            'starts_at' => now(),
            'expires_at' => now()->addMonth(),
        ]);
        $headers = $this->authHeaders($user);

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('changeSubscriptionPrice')
                ->once()
                ->with('sub_trialing', 'price_pro', null)
                ->andReturn(['status' => 'trialing']);
        });

        $this->withHeaders($headers)->postJson('/api/user-plans/change-plan', [
            'price_id' => 'price_pro',
        ])->assertOk();

        $this->assertDatabaseHas('user_plans', [
            'user_id' => $user->id,
            'plan_id' => $pro->id,
            'stripe_price_id' => 'price_pro',
            'status' => 'trialing',
        ]);
    }

    public function test_paid_subscriptions_allocate_the_uniform_credit_amount(): void
    {
        // Credits aren't per-tier yet — every paid plan gets the same amount,
        // and the trial gets its own flat amount.
        $credits = app(\App\Services\CreditService::class);
        $plan = $this->plan('pro', [], 'price_pro');

        $this->assertSame(1000, $credits->getSubscriptionCredits($plan));      // uniform paid
        $this->assertSame(250, $credits->getSubscriptionCredits($plan, true)); // trial
    }

    // --- New subscription honors the chosen tier --------------------------

    public function test_subscribe_uses_the_selected_tier_price_not_the_trial_price(): void
    {
        // The user clicked "Agency" — the subscription must be created on the
        // Agency price and recorded against the Agency plan, NOT the fallback
        // trial price / default plan.
        config(['services.stripe.trial_price_id' => 'price_trial_fallback']);

        $user = User::factory()->create();
        $this->plan('starter', ['max_offers' => 1], 'price_starter');
        $agency = $this->plan('agency', ['max_offers' => null], 'price_agency');
        $headers = $this->authHeaders($user);

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('attachPaymentMethod')->once();
            $mock->shouldReceive('createSubscription')
                ->once()
                ->with(\Mockery::any(), 'price_agency', \Mockery::any(), \Mockery::any(), 1)
                ->andReturn([
                    'id' => 'sub_agency_test',
                    'status' => 'trialing',
                    'current_period_end' => now()->addMonth()->timestamp,
                ]);
        });

        $response = $this->withHeaders($headers)->postJson('/api/billing/stripe/subscribe', [
            'payment_method_id' => 'pm_test',
            'price_id' => 'price_agency',
        ]);

        $response->assertOk()->assertJsonPath('data.plan_id', 'price_agency');

        $this->assertDatabaseHas('user_plans', [
            'user_id' => $user->id,
            'plan_id' => $agency->id,
            'stripe_price_id' => 'price_agency',
        ]);
    }

    // --- Per-channel pricing: subscribe, checkout, change-plan ----------------

    /** A per-channel plan as the migration leaves it: tiered monthly + yearly ids, the old flat id grandfathered. */
    private function perChannelPlan(string $name, array $extra = []): Plan
    {
        return $this->plan($name, array_merge([
            'price' => \App\Support\ChannelPricing::tiers($name)[0]['unit_amount'] / 100,
            'stripe_price_id_yearly' => "price_{$name}_y",
            'legacy_prices' => ["price_{$name}_flat" => 39],
        ], $extra), "price_{$name}_m");
    }

    private function connectChannels(User $user, int $count): void
    {
        for ($i = 1; $i <= $count; $i++) {
            \App\Models\SocialAccount::create(['user_id' => $user->id, 'platform' => 'facebook', 'platform_account_id' => "p$i", 'name' => "Page $i", 'access_token' => 'tok', 'status' => 'connected']);
        }
    }

    public function test_subscribing_bills_the_channels_connected_so_far(): void
    {
        $user = User::factory()->create();
        $this->connectChannels($user, 3);
        $creator = $this->perChannelPlan('creator');

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('attachPaymentMethod')->once();
            $mock->shouldReceive('createSubscription')->once()
                ->with(\Mockery::any(), 'price_creator_y', \Mockery::any(), \Mockery::any(), 3)
                ->andReturn(['id' => 'sub_y', 'status' => 'trialing', 'current_period_end' => now()->addYear()->timestamp]);
        });

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/billing/stripe/subscribe', ['payment_method_id' => 'pm_test', 'price_id' => 'price_creator_y'])
            ->assertOk()
            ->assertJsonPath('data.plan_id', 'price_creator_y')
            ->assertJsonPath('data.quantity', 3)
            ->assertJsonPath('data.interval', 'year');

        $this->assertDatabaseHas('user_plans', ['user_id' => $user->id, 'plan_id' => $creator->id, 'stripe_price_id' => 'price_creator_y', 'quantity' => 3]);
    }

    public function test_a_legacy_flat_price_cannot_be_bought_and_falls_back_to_the_trial_price(): void
    {
        config(['services.stripe.trial_price_id' => 'price_starter_m']);
        $user = User::factory()->create();
        $starter = $this->perChannelPlan('starter');
        $this->perChannelPlan('creator');

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('attachPaymentMethod')->once();
            $mock->shouldReceive('createSubscription')->once()
                ->with(\Mockery::any(), 'price_starter_m', \Mockery::any(), \Mockery::any(), 1)
                ->andReturn(['id' => 'sub_s', 'status' => 'trialing', 'current_period_end' => now()->addMonth()->timestamp]);
        });

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/billing/stripe/subscribe', ['payment_method_id' => 'pm_test', 'price_id' => 'price_creator_flat'])
            ->assertOk()
            ->assertJsonPath('data.plan_id', 'price_starter_m');

        $this->assertDatabaseHas('user_plans', ['user_id' => $user->id, 'plan_id' => $starter->id, 'stripe_price_id' => 'price_starter_m']);
    }

    public function test_a_trial_price_that_is_itself_a_legacy_id_refuses_to_sell(): void
    {
        // STRIPE_TRIAL_PRICE_ID still names the old flat Starter price after the move.
        config(['services.stripe.trial_price_id' => 'price_starter_flat']);
        $user = User::factory()->create();
        $this->perChannelPlan('starter');
        $this->mock(StripeService::class, fn ($mock) => $mock->shouldNotReceive('createSubscription'));

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/billing/stripe/subscribe', ['payment_method_id' => 'pm_test'])
            ->assertStatus(500)
            ->assertJsonPath('message', 'Billing is not configured.');
    }

    public function test_the_current_plan_describes_what_it_bills(): void
    {
        $user = User::factory()->create();
        $creator = $this->perChannelPlan('creator');
        // The four channels it bills, connected before the plan (no sync at setup).
        foreach (range(1, 4) as $i) {
            \App\Models\SocialAccount::create(['user_id' => $user->id, 'platform' => 'facebook', 'platform_account_id' => "p$i", 'name' => "Page $i", 'access_token' => 'tok', 'status' => 'connected']);
        }
        $user->plans()->attach($creator->id, ['stripe_subscription_id' => 'sub_1', 'stripe_price_id' => 'price_creator_m', 'quantity' => 4, 'status' => 'active', 'starts_at' => now(), 'expires_at' => now()->addMonth()]);

        $this->withHeaders($this->authHeaders($user))->getJson('/api/user-plans/current')
            ->assertOk()
            ->assertJsonPath('data.pivot.quantity', 4)
            ->assertJsonPath('data.billing.per_channel', true)
            ->assertJsonPath('data.billing.interval', 'month')
            ->assertJsonPath('data.billing.amount_cents', 1450) // 700 + 3 x 250
            ->assertJsonPath('data.billing.next_channel_delta_cents', 250)
            ->assertJsonPath('data.plan.channel_tiers.month.0.unit_amount', 700);

        $this->withHeaders($this->authHeaders($user))->getJson('/api/billing/status')
            ->assertOk()
            ->assertJsonPath('data.quantity', 4)
            ->assertJsonPath('data.interval', 'month')
            ->assertJsonPath('data.per_channel', true);
    }

    public function test_the_current_plan_reports_the_channels_a_change_would_bill(): void
    {
        // Two connected, one posted to this period and disconnected: a plan
        // change bills three, and Billing lists the held one with its release date.
        $user = User::factory()->create();
        $creator = $this->perChannelPlan('creator');
        foreach (['p1', 'p2', 'p3'] as $id) {
            \App\Models\SocialAccount::create(['user_id' => $user->id, 'platform' => 'facebook', 'platform_account_id' => $id, 'name' => "Page $id", 'access_token' => 'tok', 'status' => 'connected']);
        }
        $user->plans()->attach($creator->id, ['stripe_subscription_id' => 'sub_1', 'stripe_price_id' => 'price_creator_m', 'quantity' => 3, 'status' => 'active', 'starts_at' => now(), 'expires_at' => now()->addMonth()]);
        \App\Services\Billing\ChannelUsage::recordPublication(\App\Models\SocialAccount::where('platform_account_id', 'p3')->value('id'));
        \Illuminate\Support\Facades\Queue::fake();
        \App\Models\SocialAccount::where('platform_account_id', 'p3')->first()->delete();

        $this->withHeaders($this->authHeaders($user))->getJson('/api/user-plans/current')
            ->assertOk()
            ->assertJsonPath('data.channels.connected', 2)
            ->assertJsonPath('data.channels.billable', 3)
            ->assertJsonPath('data.channels.limit', null)
            ->assertJsonPath('data.channels.held.0.name', 'Page p3')
            ->assertJsonPath('data.channels.held.0.platform', 'facebook');
    }

    public function test_the_first_channel_is_included_so_connecting_it_adds_nothing(): void
    {
        // Every plan bills at least one channel: with none connected, the first
        // connect fills that place. The Connections notice must not say "Adds $2.50".
        $user = User::factory()->create();
        $creator = $this->perChannelPlan('creator');
        $user->plans()->attach($creator->id, ['stripe_subscription_id' => 'sub_1', 'stripe_price_id' => 'price_creator_m', 'quantity' => 1, 'status' => 'active', 'starts_at' => now(), 'expires_at' => now()->addMonth()]);

        $this->withHeaders($this->authHeaders($user))->getJson('/api/user-plans/current')
            ->assertOk()
            ->assertJsonPath('data.billing.amount_cents', 700)
            ->assertJsonPath('data.billing.next_channel_delta_cents', 0);

        \Illuminate\Support\Facades\Queue::fake();
        \App\Models\SocialAccount::create(['user_id' => $user->id, 'platform' => 'instagram', 'platform_account_id' => 'ig-1', 'name' => 'IG', 'access_token' => 'tok', 'status' => 'connected']);

        $this->withHeaders($this->authHeaders($user))->getJson('/api/user-plans/current')
            ->assertOk()
            ->assertJsonPath('data.billing.next_channel_delta_cents', 250);
    }

    public function test_a_grandfathered_subscriber_sees_their_flat_price_and_can_move_to_per_channel(): void
    {
        $user = User::factory()->create();
        $this->connectChannels($user, 2);
        $creator = $this->perChannelPlan('creator');
        $user->plans()->attach($creator->id, ['stripe_subscription_id' => 'sub_flat', 'stripe_price_id' => 'price_creator_flat', 'status' => 'active', 'starts_at' => now(), 'expires_at' => now()->addMonth()]);
        $headers = $this->authHeaders($user);

        // Billing shows the plan they hold at the price they pay, and that it is not per channel.
        $this->withHeaders($headers)->getJson('/api/user-plans/current')
            ->assertOk()
            ->assertJsonPath('data.plan.name', 'creator')
            ->assertJsonPath('data.billing.per_channel', false)
            ->assertJsonPath('data.billing.legacy_amount', 39)
            ->assertJsonPath('data.billing.amount_cents', 3900);

        // Moving to per-channel pricing swaps the price and bills their two channels.
        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('changeSubscriptionPrice')->once()->with('sub_flat', 'price_creator_y', 2)->andReturn(['status' => 'active']);
        });

        $this->withHeaders($headers)
            ->postJson('/api/user-plans/change-plan', ['price_id' => 'price_creator_y'])
            ->assertOk()
            ->assertJsonPath('data.quantity', 2)
            ->assertJsonPath('data.interval', 'year');

        $this->assertDatabaseHas('user_plans', ['user_id' => $user->id, 'stripe_subscription_id' => 'sub_flat', 'plan_id' => $creator->id, 'stripe_price_id' => 'price_creator_y', 'quantity' => 2]);
    }

    public function test_changing_to_a_legacy_flat_price_is_refused(): void
    {
        $user = User::factory()->create();
        $starter = $this->perChannelPlan('starter');
        $this->perChannelPlan('creator');
        $this->subscribe($user, $starter);
        $this->mock(StripeService::class, fn ($mock) => $mock->shouldNotReceive('changeSubscriptionPrice'));

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/user-plans/change-plan', ['price_id' => 'price_creator_flat'])
            ->assertStatus(422)
            ->assertJsonPath('message', 'That price is no longer available.');
    }

    public function test_a_plan_change_keeps_the_interval_that_was_chosen(): void
    {
        // Monthly Starter → yearly Creator: the pivot records the yearly id, not the plan's monthly one.
        $user = User::factory()->create();
        $this->connectChannels($user, 1);
        $starter = $this->perChannelPlan('starter');
        $creator = $this->perChannelPlan('creator');
        $this->subscribe($user, $starter);
        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('changeSubscriptionPrice')->once()->with('sub_starter', 'price_creator_y', 1)->andReturn(['status' => 'active']);
        });

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/user-plans/change-plan', ['price_id' => 'price_creator_y'])
            ->assertOk();

        $this->assertDatabaseHas('user_plans', ['user_id' => $user->id, 'plan_id' => $creator->id, 'stripe_price_id' => 'price_creator_y', 'quantity' => 1]);
    }

    public function test_checkout_refuses_a_legacy_price_and_carries_the_channel_count(): void
    {
        $user = User::factory()->create();
        $this->connectChannels($user, 5);
        $this->perChannelPlan('creator');
        $headers = $this->authHeaders($user);

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('createCheckoutSession')->once()
                ->with(\Mockery::any(), 'price_creator_m', null, null, null, 5)
                ->andReturn(\Stripe\Checkout\Session::constructFrom(['id' => 'cs_1', 'url' => 'https://checkout.stripe.com/c/cs_1']));
        });

        $this->withHeaders($headers)->postJson('/api/user-plans/checkout', ['price_id' => 'price_creator_flat'])
            ->assertStatus(422)
            ->assertJsonPath('message', 'That price is no longer available.');

        $this->withHeaders($headers)->postJson('/api/user-plans/checkout', ['price_id' => 'price_creator_m'])
            ->assertOk()
            ->assertJsonPath('data.session_id', 'cs_1');
    }

    // --- Offer URL alias (landing_page_url <-> offer_url) ------------------

    public function test_offer_creation_accepts_legacy_landing_page_url_alias(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user, $this->plan('agency', ['max_offers' => null]));
        $headers = $this->authHeaders($user);

        // The SPA still posts `landing_page_url`; the column is now `offer_url`.
        $response = $this->withHeaders($headers)->postJson('/api/tracking-events', [
            'name' => 'Legacy field offer',
            'landing_page_url' => 'https://example.com/legacy',
        ]);

        $response->assertCreated();
        // Response carries both names so the SPA can keep reading the old one.
        $response->assertJsonPath('offer_url', 'https://example.com/legacy');
        $response->assertJsonPath('landing_page_url', 'https://example.com/legacy');

        $this->assertDatabaseHas('tracking_events', [
            'offer_url' => 'https://example.com/legacy',
        ]);
    }
}
