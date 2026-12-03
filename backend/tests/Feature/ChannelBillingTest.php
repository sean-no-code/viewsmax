<?php

namespace Tests\Feature;

use App\Jobs\SyncChannelQuantityJob;
use App\Models\Plan;
use App\Models\SocialAccount;
use App\Models\User;
use App\Services\Billing\ChannelBilling;
use App\Services\Billing\ChannelBillingException;
use App\Services\StripeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

/**
 * Per-channel pricing: a subscription bills as many channels as the user has
 * connected (min 1). Every connect path ends in a social_accounts row and
 * every disconnect deletes one, so the model's observer is the single hook
 * that keeps the Stripe item quantity in step (ChannelBilling::sync).
 */
class ChannelBillingTest extends TestCase
{
    use RefreshDatabase;

    private function perChannelPlan(string $name = 'creator', bool $active = true): Plan
    {
        return Plan::create([
            'name' => $name,
            'display_name' => ucfirst($name),
            'price' => 7.00,
            'currency' => 'USD',
            'billing_cycle' => 'monthly',
            'is_active' => $active,
            'stripe_price_id' => "price_{$name}_m",
            'stripe_price_id_yearly' => "price_{$name}_y",
            'legacy_prices' => ["price_{$name}_flat" => 39],
        ]);
    }

    private function subscribe(User $user, Plan $plan, ?string $priceId = null, string $status = 'active', int $quantity = 1): void
    {
        $user->plans()->attach($plan->id, [
            'stripe_subscription_id' => 'sub_1',
            'stripe_price_id' => $priceId ?? $plan->stripe_price_id,
            'quantity' => $quantity,
            'status' => $status,
            'starts_at' => now(),
            'expires_at' => now()->addMonth(),
        ]);
    }

    private function account(User $user, string $id, string $status = SocialAccount::STATUS_CONNECTED): SocialAccount
    {
        return SocialAccount::create([
            'user_id' => $user->id,
            'platform' => 'facebook',
            'platform_account_id' => $id,
            'name' => "Page $id",
            'access_token' => 'tok',
            'status' => $status,
        ]);
    }

    private function expectQuantity(?int $quantity): void
    {
        $this->mock(StripeService::class, function ($mock) use ($quantity) {
            if ($quantity === null) {
                $mock->shouldNotReceive('updateSubscriptionQuantity');
            } else {
                $mock->shouldReceive('updateSubscriptionQuantity')->once()->with('sub_1', $quantity)->andReturn(['id' => 'sub_1']);
            }
        });
    }

    private function pivotQuantity(User $user): int
    {
        return (int) $user->plans()->first()->pivot->quantity;
    }

    public function test_connecting_a_second_channel_raises_the_quantity(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user, $this->perChannelPlan());
        $this->account($user, 'p1');

        $this->expectQuantity(2);
        $this->account($user, 'p2');

        $this->assertSame(2, $this->pivotQuantity($user));
    }

    public function test_disconnecting_a_channel_lowers_the_quantity(): void
    {
        // Channels first, then the subscription at their count: no sync at setup.
        $user = User::factory()->create();
        $this->account($user, 'p1');
        $second = $this->account($user, 'p2');
        $this->subscribe($user, $this->perChannelPlan(), quantity: 2);

        $this->expectQuantity(1);
        $second->delete();

        $this->assertSame(1, $this->pivotQuantity($user));
    }

    public function test_the_disconnect_endpoint_lowers_the_quantity(): void
    {
        $user = User::factory()->create();
        $this->account($user, 'p1');
        $second = $this->account($user, 'p2');
        $this->subscribe($user, $this->perChannelPlan(), quantity: 2);

        $this->expectQuantity(1);
        $token = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->json('data.token');
        $this->withHeader('Authorization', 'Bearer '.$token)->deleteJson("/api/social/accounts/{$second->id}")->assertOk();

        $this->assertSame(1, $this->pivotQuantity($user));
    }

    public function test_removing_the_last_channel_still_bills_one(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user, $this->perChannelPlan());
        $only = $this->account($user, 'p1');

        $this->expectQuantity(null);
        $only->delete();

        $this->assertSame(1, $this->pivotQuantity($user));
    }

    public function test_every_account_row_counts_whatever_its_status(): void
    {
        // A token that needs re-auth is still a connected channel: billing does
        // not churn with token expiry, only with connect and disconnect.
        $user = User::factory()->create();
        $this->subscribe($user, $this->perChannelPlan());
        $this->account($user, 'p1', SocialAccount::STATUS_NEEDS_REAUTH);

        $this->expectQuantity(2);
        $this->account($user, 'p2', SocialAccount::STATUS_ERROR);

        $this->assertSame(2, ChannelBilling::billableChannels($user->fresh()));
    }

    public function test_a_grandfathered_flat_price_is_left_alone(): void
    {
        $user = User::factory()->create();
        $plan = $this->perChannelPlan();
        $this->subscribe($user, $plan, 'price_creator_flat');
        $this->account($user, 'p1');

        $this->expectQuantity(null);
        $this->account($user, 'p2');

        $this->assertSame(1, $this->pivotQuantity($user));
    }

    public function test_a_retired_flat_plan_is_left_alone(): void
    {
        $user = User::factory()->create();
        $pro = Plan::create(['name' => 'pro', 'display_name' => 'Pro', 'price' => 59, 'currency' => 'USD', 'is_active' => false, 'stripe_price_id' => 'price_pro']);
        $this->subscribe($user, $pro);
        $this->account($user, 'p1');

        $this->expectQuantity(null);
        $this->account($user, 'p2');
    }

    public function test_a_trialing_subscription_is_synced(): void
    {
        // Stripe prorates nothing during a trial, but the first invoice must bill every channel.
        $user = User::factory()->create();
        $this->subscribe($user, $this->perChannelPlan(), status: 'trialing');
        $this->account($user, 'p1');

        $this->expectQuantity(2);
        $this->account($user, 'p2');
    }

    public function test_a_yearly_subscription_is_synced(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user, $this->perChannelPlan(), 'price_creator_y');

        $this->expectQuantity(2);
        $this->account($user, 'p1');
        $this->account($user, 'p2');
    }

    public function test_a_past_due_subscription_is_not_touched(): void
    {
        $user = User::factory()->create();
        $this->subscribe($user, $this->perChannelPlan(), status: 'past_due');

        $this->expectQuantity(null);
        $this->account($user, 'p1');
        $this->account($user, 'p2');
    }

    public function test_a_user_without_a_subscription_makes_no_stripe_call(): void
    {
        $user = User::factory()->create(); // open free window, no plan

        $this->expectQuantity(null);
        $this->account($user, 'p1');
        $this->account($user, 'p2');
    }

    public function test_a_stripe_failure_keeps_the_channel_and_is_reported(): void
    {
        Exceptions::fake();
        $user = User::factory()->create();
        $this->account($user, 'p1');
        $this->subscribe($user, $this->perChannelPlan());
        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('updateSubscriptionQuantity')->once()->andThrow(new \Exception('Stripe is down'));
        });

        $second = $this->account($user, 'p2'); // the sync queue swallows the failure; a real queue retries it

        $this->assertDatabaseHas('social_accounts', ['id' => $second->id]);
        $this->assertSame(1, $this->pivotQuantity($user), 'the local quantity only follows a successful Stripe update');
        Exceptions::assertReported(fn (ChannelBillingException $e) => str_contains($e->getMessage(), 'Stripe is down'));
    }

    public function test_one_connect_that_yields_several_pages_queues_one_sync(): void
    {
        Queue::fake();
        $user = User::factory()->create();
        $this->subscribe($user, $this->perChannelPlan());

        $this->account($user, 'p1');
        $this->account($user, 'p2');
        $this->account($user, 'p3');

        Queue::assertPushed(SyncChannelQuantityJob::class, 1);
    }

    public function test_describe_a_per_channel_subscription(): void
    {
        $user = User::factory()->create();
        $plan = $this->perChannelPlan();
        $this->subscribe($user, $plan, quantity: 3);

        $billing = ChannelBilling::describe($plan, $user->plans()->first()->pivot);

        $this->assertSame([
            'per_channel' => true,
            'interval' => 'month',
            'quantity' => 3,
            'amount_cents' => 1200, // 700 + 2 x 250
            'currency' => 'USD',
            'next_channel_delta_cents' => 250,
            'legacy_amount' => null,
        ], $billing);
    }

    public function test_describe_a_yearly_subscription(): void
    {
        $user = User::factory()->create();
        $plan = $this->perChannelPlan();
        $this->subscribe($user, $plan, 'price_creator_y', quantity: 10);

        $billing = ChannelBilling::describe($plan, $user->plans()->first()->pivot);

        $this->assertSame('year', $billing['interval']);
        $this->assertSame(29500, $billing['amount_cents']);
        $this->assertSame(1750, $billing['next_channel_delta_cents']);
    }

    public function test_describe_a_grandfathered_flat_subscription(): void
    {
        $user = User::factory()->create();
        $plan = $this->perChannelPlan();
        $this->subscribe($user, $plan, 'price_creator_flat');

        $billing = ChannelBilling::describe($plan, $user->plans()->first()->pivot);

        $this->assertSame([
            'per_channel' => false,
            'interval' => 'month',
            'quantity' => 1,
            'amount_cents' => 3900,
            'currency' => 'USD',
            'next_channel_delta_cents' => 0,
            'legacy_amount' => 39.0,
        ], $billing);
    }

    public function test_describe_a_retired_flat_plan_uses_its_price(): void
    {
        $user = User::factory()->create();
        $pro = Plan::create(['name' => 'pro', 'display_name' => 'Pro', 'price' => 59, 'currency' => 'USD', 'is_active' => false, 'stripe_price_id' => 'price_pro']);
        $this->subscribe($user, $pro);

        $billing = ChannelBilling::describe($pro, $user->plans()->first()->pivot);

        $this->assertFalse($billing['per_channel']);
        $this->assertSame(5900, $billing['amount_cents']);
        $this->assertSame(59.0, $billing['legacy_amount']);
    }
}
