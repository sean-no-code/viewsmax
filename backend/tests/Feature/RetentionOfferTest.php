<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\User;
use App\Models\UserEvent;
use App\Services\Billing\RetentionCoupon;
use App\Services\Billing\RetentionOffer;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Tests\TestCase;

/**
 * The stay-instead-of-cancelling discount: who is offered it, that accepting
 * puts the coupon on the subscription exactly once per user, and the events
 * that measure it. Stripe (RetentionCoupon) is mocked.
 */
class RetentionOfferTest extends TestCase
{
    use RefreshDatabase;

    private function authHeaders(User $user): array
    {
        $token = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->json('data.token');

        return ['Authorization' => 'Bearer '.$token, 'Accept' => 'application/json'];
    }

    private function plan(): Plan
    {
        // Creator after the per-channel move: tiered monthly + yearly prices, the
        // old $39 flat id grandfathered. The default subscriber below is on that
        // flat id, so the offer is on the $39 they still pay.
        return Plan::firstOrCreate(['name' => 'creator'], [
            'display_name' => 'Creator', 'price' => 7.00, 'currency' => 'USD',
            'billing_cycle' => 'monthly', 'is_active' => true, 'stripe_price_id' => 'price_creator_m',
            'stripe_price_id_yearly' => 'price_creator_y', 'legacy_prices' => ['price_creator' => 39],
        ]);
    }

    private function subscriber(string $status = 'active', ?Carbon $cancelledAt = null): User
    {
        $user = User::factory()->create();
        $user->plans()->attach($this->plan()->id, [
            'stripe_subscription_id' => 'sub_1', 'stripe_price_id' => 'price_creator', 'status' => $status,
            'starts_at' => now(), 'expires_at' => now()->addMonth(), 'cancelled_at' => $cancelledAt,
        ]);

        return $user;
    }

    // --- show ----------------------------------------------------------------

    public function test_paying_customer_leaving_over_price_is_offered_the_discount(): void
    {
        $user = $this->subscriber();

        $response = $this->withHeaders($this->authHeaders($user))
            ->getJson('/api/subscriptions/sub_1/retention-offer?feedback=too_expensive')
            ->assertOk();

        $response->assertJsonPath('data.offer.type', 'discount')
            ->assertJsonPath('data.offer.percent_off', 35)
            ->assertJsonPath('data.offer.months', 3)
            ->assertJsonPath('data.offer.price', 39) // the grandfathered flat price, not the per-channel rate
            ->assertJsonPath('data.offer.discounted_price', 25.35)
            ->assertJsonPath('data.offer.interval', 'month')
            ->assertJsonPath('data.reason', null);

        $event = UserEvent::where('user_id', $user->id)->where('event_name', UserEvent::RETENTION_OFFER_SHOWN)->first();
        $this->assertNotNull($event);
        $this->assertSame('too_expensive', $event->metadata['feedback']);
        $this->assertSame('sub_1', $event->metadata['stripe_subscription_id']);
    }

    public function test_the_offer_is_on_what_a_per_channel_subscription_bills(): void
    {
        // Creator, yearly, 3 channels: 7000 + 2 x 2500 = $120/yr; 35% off that.
        $plan = $this->plan();
        $user = User::factory()->create();
        $user->plans()->attach($plan->id, [
            'stripe_subscription_id' => 'sub_1', 'stripe_price_id' => 'price_creator_y', 'quantity' => 3, 'status' => 'active',
            'starts_at' => now(), 'expires_at' => now()->addYear(),
        ]);

        $this->withHeaders($this->authHeaders($user))
            ->getJson('/api/subscriptions/sub_1/retention-offer?feedback=too_expensive')
            ->assertOk()
            ->assertJsonPath('data.offer.price', 120)
            ->assertJsonPath('data.offer.discounted_price', 78)
            ->assertJsonPath('data.offer.interval', 'year')
            ->assertJsonPath('data.offer.quantity', 3);
    }

    public function test_every_eligible_reason_gets_the_offer_and_product_complaints_do_not(): void
    {
        $user = $this->subscriber();
        $headers = $this->authHeaders($user);

        foreach (RetentionOffer::ELIGIBLE_FEEDBACK as $feedback) {
            $this->withHeaders($headers)->getJson("/api/subscriptions/sub_1/retention-offer?feedback={$feedback}")
                ->assertOk()->assertJsonPath('data.offer.type', 'discount');
        }
        foreach (['missing_features', 'too_complex', 'low_quality', 'customer_service'] as $feedback) {
            $this->withHeaders($headers)->getJson("/api/subscriptions/sub_1/retention-offer?feedback={$feedback}")
                ->assertOk()->assertJsonPath('data.offer', null)->assertJsonPath('data.reason', 'reason_not_eligible');
        }
    }

    public function test_no_offer_without_a_reason_or_with_an_unknown_one(): void
    {
        $user = $this->subscriber();
        $headers = $this->authHeaders($user);

        $this->withHeaders($headers)->getJson('/api/subscriptions/sub_1/retention-offer')
            ->assertOk()->assertJsonPath('data.offer', null);
        $this->withHeaders($headers)->getJson('/api/subscriptions/sub_1/retention-offer?feedback=bored')
            ->assertStatus(422);
        $this->assertSame(0, UserEvent::where('event_name', UserEvent::RETENTION_OFFER_SHOWN)->count());
    }

    public function test_offer_is_made_once_per_user(): void
    {
        $user = $this->subscriber();
        $user->forceFill(['retention_offer_accepted_at' => now()->subYear()])->save();

        $this->withHeaders($this->authHeaders($user))
            ->getJson('/api/subscriptions/sub_1/retention-offer?feedback=too_expensive')
            ->assertOk()->assertJsonPath('data.offer', null)->assertJsonPath('data.reason', 'already_used');
    }

    public function test_trials_past_due_and_already_cancelled_subscriptions_get_no_offer(): void
    {
        foreach ([['trialing', null, 'no_paid_subscription'], ['past_due', null, 'no_paid_subscription'], ['active', now(), 'already_cancelled']] as [$status, $cancelledAt, $reason]) {
            $user = $this->subscriber($status, $cancelledAt);
            $this->withHeaders($this->authHeaders($user))
                ->getJson('/api/subscriptions/sub_1/retention-offer?feedback=too_expensive')
                ->assertOk()->assertJsonPath('data.offer', null)->assertJsonPath('data.reason', $reason);
        }
    }

    public function test_someone_elses_subscription_is_not_found(): void
    {
        $this->subscriber();
        $other = User::factory()->create();

        $this->withHeaders($this->authHeaders($other))
            ->getJson('/api/subscriptions/sub_1/retention-offer?feedback=too_expensive')
            ->assertNotFound();
    }

    // --- accept --------------------------------------------------------------

    public function test_accepting_puts_the_coupon_on_the_subscription_and_marks_the_user(): void
    {
        $user = $this->subscriber();
        $this->mock(RetentionCoupon::class, fn ($mock) => $mock->shouldReceive('apply')->once()->with('sub_1')
            ->andReturn(['ends_at' => Carbon::parse('2027-03-01T00:00:00Z')]));

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/subscriptions/sub_1/retention-offer/accept', ['feedback' => 'too_expensive'])
            ->assertOk()
            ->assertJsonPath('data.offer.percent_off', 35)
            ->assertJsonPath('data.ends_at', '2027-03-01T00:00:00+00:00');

        $this->assertNotNull($user->fresh()->retention_offer_accepted_at);
        $this->assertNull($user->plans()->first()->pivot->cancelled_at);

        $event = UserEvent::where('user_id', $user->id)->where('event_name', UserEvent::RETENTION_OFFER_ACCEPTED)->first();
        $this->assertNotNull($event);
        $this->assertSame(35, $event->metadata['percent_off']);
        $this->assertSame('creator', $event->metadata['plan']);
    }

    public function test_second_accept_is_refused_without_touching_stripe(): void
    {
        $user = $this->subscriber();
        $user->forceFill(['retention_offer_accepted_at' => now()])->save();
        $this->mock(RetentionCoupon::class, fn ($mock) => $mock->shouldNotReceive('apply'));

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/subscriptions/sub_1/retention-offer/accept', ['feedback' => 'too_expensive'])
            ->assertStatus(422)->assertJsonPath('reason', 'already_used');
    }

    public function test_accept_is_refused_for_a_reason_that_was_never_offered(): void
    {
        $user = $this->subscriber();
        $this->mock(RetentionCoupon::class, fn ($mock) => $mock->shouldNotReceive('apply'));

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/subscriptions/sub_1/retention-offer/accept', ['feedback' => 'missing_features'])
            ->assertStatus(422)->assertJsonPath('reason', 'reason_not_eligible');
        $this->assertNull($user->fresh()->retention_offer_accepted_at);
    }

    public function test_a_stripe_failure_leaves_the_offer_open(): void
    {
        $user = $this->subscriber();
        $this->mock(RetentionCoupon::class, fn ($mock) => $mock->shouldReceive('apply')->once()
            ->andThrow(new RuntimeException('Subscription already has a discount')));

        $this->withHeaders($this->authHeaders($user))
            ->postJson('/api/subscriptions/sub_1/retention-offer/accept', ['feedback' => 'too_expensive'])
            ->assertStatus(500);

        $this->assertNull($user->fresh()->retention_offer_accepted_at);
        $this->assertSame(0, UserEvent::where('event_name', UserEvent::RETENTION_OFFER_ACCEPTED)->count());
    }
}
