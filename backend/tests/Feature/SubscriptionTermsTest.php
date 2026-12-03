<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\User;
use App\Support\SubscriptionTerms;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * What a user's live subscription entitles them to (channel and post limits)
 * and the billing period those limits are counted in.
 */
class SubscriptionTermsTest extends TestCase
{
    use RefreshDatabase;

    private function starter(): Plan
    {
        $plan = $this->planNamed('starter');
        $plan->forceFill([
            'stripe_price_id' => 'price_starter_m',
            'stripe_price_id_yearly' => 'price_starter_y',
            'legacy_prices' => ['price_starter_flat' => 29],
            'max_posts_per_month' => 400,
            'max_channels' => null,
        ])->save();

        return $plan;
    }

    private function subscribe(Plan $plan, ?string $priceId, array $pivot = []): User
    {
        $user = User::factory()->create();
        $user->plans()->attach($plan->id, $pivot + [
            'status' => 'active',
            'stripe_subscription_id' => 'sub_1',
            'stripe_price_id' => $priceId,
            'expires_at' => now()->addDays(10)->startOfSecond(),
        ]);

        return $user;
    }

    public function test_a_per_channel_plan_caps_posts_by_its_row_and_channels_not_at_all(): void
    {
        $user = $this->subscribe($this->starter(), 'price_starter_m');

        $terms = SubscriptionTerms::for($user);

        $this->assertSame(SubscriptionTerms::PER_CHANNEL, $terms->kind);
        $this->assertNull($terms->channels);
        $this->assertSame(400, $terms->posts);
        $this->assertTrue($terms->periodEnd->equalTo(now()->addDays(10)->startOfSecond()));
        $this->assertTrue($terms->periodStart->equalTo(now()->addDays(10)->startOfSecond()->subMonthNoOverflow()));
    }

    public function test_a_yearly_price_has_a_yearly_period(): void
    {
        $user = $this->subscribe($this->starter(), 'price_starter_y');

        $terms = SubscriptionTerms::for($user);

        $this->assertTrue($terms->periodStart->equalTo(now()->addDays(10)->startOfSecond()->subYearNoOverflow()));
    }

    public function test_a_legacy_flat_price_keeps_the_limits_it_was_sold_with(): void
    {
        $user = $this->subscribe($this->starter(), 'price_starter_flat');

        $terms = SubscriptionTerms::for($user);

        $this->assertSame(SubscriptionTerms::LEGACY, $terms->kind);
        $this->assertSame(5, $terms->channels);
        $this->assertSame(400, $terms->posts);
        $this->assertTrue($terms->periodStart->equalTo(now()->addDays(10)->startOfSecond()->subMonthNoOverflow()));
    }

    public function test_legacy_creator_has_thirty_channels_and_unlimited_posts(): void
    {
        $creator = $this->planNamed('creator');
        $creator->forceFill(['legacy_prices' => ['price_creator_flat' => 59]])->save();

        $terms = SubscriptionTerms::for($this->subscribe($creator, 'price_creator_flat'));

        $this->assertSame(30, $terms->channels);
        $this->assertNull($terms->posts);
    }

    public function test_a_retired_plan_uses_its_own_row(): void
    {
        $pro = $this->planNamed('pro');
        $pro->forceFill(['is_active' => false, 'max_channels' => 50, 'max_posts_per_month' => null])->save();

        $terms = SubscriptionTerms::for($this->subscribe($pro, 'price_pro'));

        $this->assertSame(SubscriptionTerms::RETIRED, $terms->kind);
        $this->assertSame(50, $terms->channels);
        $this->assertNull($terms->posts);
    }

    public function test_a_row_without_a_price_on_a_per_channel_plan_is_not_mistaken_for_legacy(): void
    {
        // Seeded and test rows often carry no price id.
        $terms = SubscriptionTerms::for($this->subscribe($this->starter(), null));

        $this->assertSame(SubscriptionTerms::PER_CHANNEL, $terms->kind);
        $this->assertNull($terms->channels);
    }

    public function test_without_a_renewal_date_the_period_is_the_calendar_month(): void
    {
        $user = $this->subscribe($this->starter(), 'price_starter_m', ['expires_at' => null]);

        $terms = SubscriptionTerms::for($user);

        $this->assertTrue($terms->periodStart->equalTo(now()->startOfMonth()));
        $this->assertTrue($terms->periodEnd->equalTo(now()->startOfMonth()->addMonthNoOverflow()));
    }

    public function test_no_plan_the_free_plan_and_an_ended_plan_have_no_terms(): void
    {
        $this->assertNull(SubscriptionTerms::for(User::factory()->create()));

        $free = Plan::firstOrCreate(['name' => Plan::FREE_PLAN], ['display_name' => 'Free', 'price' => 0, 'currency' => 'USD', 'is_active' => true]);
        $this->assertNull(SubscriptionTerms::for($this->subscribe($free, null)));

        $this->assertNull(SubscriptionTerms::for($this->subscribe($this->starter(), 'price_starter_m', ['status' => 'expired'])));
    }

    public function test_statuses_can_be_narrowed_to_paid_only(): void
    {
        $user = $this->subscribe($this->starter(), 'price_starter_m', ['status' => 'trialing']);

        $this->assertNotNull(SubscriptionTerms::for($user));
        $this->assertNull(SubscriptionTerms::for($user, ['active']));
    }
}
