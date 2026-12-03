<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\User;
use App\Support\UserAccess;
use Carbon\Carbon;
use Database\Seeders\LegacySubscriberSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Support\FakeStripeClient;
use Tests\TestCase;

/**
 * The manual-testing account on a grandfathered flat price: a real Stripe
 * test-mode subscription behind it (so cancel and the switch to per-channel
 * pricing work from Billing), reset to that state on every run. Stripe's HTTP
 * transport is FakeStripeClient, so these tests see exactly what is sent.
 */
class LegacySubscriberSeederTest extends TestCase
{
    use RefreshDatabase;

    private FakeStripeClient $stripe;

    private Plan $starter;

    private int $periodEnd;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.stripe.secret' => 'sk_test_fake']);
        $this->stripe = FakeStripeClient::install();
        $this->seed(RoleSeeder::class);

        $this->starter = $this->planNamed('starter');
        $this->starter->forceFill([
            'stripe_price_id' => 'price_starter_m',
            'stripe_price_id_yearly' => 'price_starter_y',
            'legacy_prices' => ['price_starter_flat' => 29],
        ])->save();

        $this->periodEnd = now()->addMonth()->startOfSecond()->timestamp;
    }

    protected function tearDown(): void
    {
        FakeStripeClient::uninstall();
        parent::tearDown();
    }

    private function customer(): array
    {
        return ['id' => 'cus_legacy', 'object' => 'customer'];
    }

    private function subscription(string $id, string $priceId, array $extra = []): array
    {
        return array_merge([
            'id' => $id,
            'object' => 'subscription',
            'status' => 'active',
            'cancel_at_period_end' => false,
            'customer' => 'cus_legacy',
            'start_date' => now()->subDay()->timestamp,
            'latest_invoice' => ['id' => 'in_first', 'object' => 'invoice'],
            'items' => ['object' => 'list', 'data' => [[
                'id' => 'si_1',
                'object' => 'subscription_item',
                'quantity' => 1,
                'current_period_end' => $this->periodEnd,
                'price' => ['id' => $priceId, 'object' => 'price'],
            ]]],
        ], $extra);
    }

    private function list(array $subscriptions): array
    {
        return ['object' => 'list', 'url' => '/v1/subscriptions', 'has_more' => false, 'data' => $subscriptions];
    }

    /** The calls that put a test card on the customer and start a subscription on the legacy price. */
    private function expectNewSubscription(string $id = 'sub_legacy', string $priceId = 'price_starter_flat'): void
    {
        $this->stripe
            ->on('POST', '/v1/payment_methods', ['id' => 'pm_test', 'object' => 'payment_method'])
            ->on('GET', '/v1/customers/cus_legacy', $this->customer())
            ->on('GET', '/v1/payment_methods/pm_test', ['id' => 'pm_test', 'object' => 'payment_method'])
            ->on('POST', '/v1/payment_methods/pm_test/attach', ['id' => 'pm_test', 'object' => 'payment_method', 'customer' => 'cus_legacy'])
            ->on('POST', '/v1/customers/cus_legacy', $this->customer())
            ->on('GET', '/v1/customers/cus_legacy', $this->customer())
            ->on('POST', '/v1/subscriptions', $this->subscription($id, $priceId));
    }

    private function seededUser(): ?User
    {
        return User::where('email', LegacySubscriberSeeder::EMAIL)->first();
    }

    private function subscriptionRows(User $user)
    {
        return DB::table('user_plans')->where('user_id', $user->id)->get();
    }

    public function test_first_run_creates_a_paying_customer_on_the_legacy_flat_price(): void
    {
        $this->stripe
            ->on('POST', '/v1/customers', $this->customer())
            ->on('GET', '/v1/subscriptions', $this->list([]));
        $this->expectNewSubscription();

        $this->seed(LegacySubscriberSeeder::class);

        $user = $this->seededUser();
        $this->assertNotNull($user);
        $this->assertSame('cus_legacy', $user->stripe_customer_id);
        $this->assertNotNull($user->email_verified_at);
        $this->assertNotNull($user->onboarding_completed_at);
        $this->assertTrue($user->hasRole('customer'));
        $this->assertNull(UserAccess::denial($user), 'the subscription is what gives access');

        // A test card, charged now: no trial on the subscription.
        $card = $this->stripe->requestsTo('POST', '/v1/payment_methods')[0]['params'];
        $this->assertSame('tok_visa', $card['card']['token']);
        $created = $this->stripe->requestsTo('POST', '/v1/subscriptions')[0]['params'];
        $this->assertSame('price_starter_flat', $created['items'][0]['price']);
        $this->assertSame(1, $created['items'][0]['quantity']);
        $this->assertArrayNotHasKey('trial_end', $created);

        $rows = $this->subscriptionRows($user);
        $this->assertCount(1, $rows);
        $this->assertSame($this->starter->id, $rows[0]->plan_id);
        $this->assertSame('active', $rows[0]->status);
        $this->assertSame('sub_legacy', $rows[0]->stripe_subscription_id);
        $this->assertSame('price_starter_flat', $rows[0]->stripe_price_id);
        $this->assertSame(1, (int) $rows[0]->quantity);
        $this->assertNull($rows[0]->cancelled_at);
        $this->assertSame($this->periodEnd, Carbon::parse($rows[0]->expires_at)->timestamp);

        // Credits as the first paid invoice grants them; the webhook for the same invoice adds nothing more.
        $this->assertSame((int) config('credits.subscription_credits.default'), $user->fresh()->balanceInt);
    }

    public function test_a_rerun_keeps_a_live_legacy_subscription_and_resets_the_local_rows_to_it(): void
    {
        $user = User::factory()->create(['email' => LegacySubscriberSeeder::EMAIL, 'stripe_customer_id' => 'cus_legacy']);
        // Left behind by manual testing: a second row pointing at another plan.
        $user->plans()->attach($this->planNamed('creator')->id, ['status' => 'active', 'stripe_subscription_id' => 'sub_legacy', 'stripe_price_id' => 'price_creator_m', 'quantity' => 3]);

        $this->stripe
            ->on('GET', '/v1/customers/cus_legacy', $this->customer())
            ->on('GET', '/v1/subscriptions', $this->list([$this->subscription('sub_legacy', 'price_starter_flat')]));

        $this->seed(LegacySubscriberSeeder::class);

        $this->assertSame([], $this->stripe->requestsTo('POST', '/v1/subscriptions'), 'no new subscription, no new charge');
        $this->assertSame([], $this->stripe->requestsTo('POST', '/v1/payment_methods'));
        $rows = $this->subscriptionRows($user);
        $this->assertCount(1, $rows);
        $this->assertSame($this->starter->id, $rows[0]->plan_id);
        $this->assertSame('price_starter_flat', $rows[0]->stripe_price_id);
        $this->assertSame(1, (int) $rows[0]->quantity);
    }

    public function test_a_rerun_after_switching_to_per_channel_ends_that_subscription_and_starts_a_legacy_one(): void
    {
        User::factory()->create(['email' => LegacySubscriberSeeder::EMAIL, 'stripe_customer_id' => 'cus_legacy']);

        $this->stripe
            ->on('GET', '/v1/customers/cus_legacy', $this->customer())
            ->on('GET', '/v1/subscriptions', $this->list([$this->subscription('sub_switched', 'price_starter_m')]))
            ->on('GET', '/v1/subscriptions/sub_switched', $this->subscription('sub_switched', 'price_starter_m'))
            ->on('DELETE', '/v1/subscriptions/sub_switched', $this->subscription('sub_switched', 'price_starter_m', ['status' => 'canceled']));
        $this->expectNewSubscription('sub_legacy_2');

        $this->seed(LegacySubscriberSeeder::class);

        $this->assertCount(1, $this->stripe->requestsTo('DELETE', '/v1/subscriptions/sub_switched'));
        $rows = $this->subscriptionRows($this->seededUser());
        $this->assertCount(1, $rows);
        $this->assertSame('sub_legacy_2', $rows[0]->stripe_subscription_id);
        $this->assertSame('price_starter_flat', $rows[0]->stripe_price_id);
    }

    public function test_a_legacy_subscription_set_to_cancel_is_replaced_too(): void
    {
        User::factory()->create(['email' => LegacySubscriberSeeder::EMAIL, 'stripe_customer_id' => 'cus_legacy']);
        $cancelling = $this->subscription('sub_cancelling', 'price_starter_flat', ['cancel_at_period_end' => true]);

        $this->stripe
            ->on('GET', '/v1/customers/cus_legacy', $this->customer())
            ->on('GET', '/v1/subscriptions', $this->list([$cancelling]))
            ->on('GET', '/v1/subscriptions/sub_cancelling', $cancelling)
            ->on('DELETE', '/v1/subscriptions/sub_cancelling', array_merge($cancelling, ['status' => 'canceled']));
        $this->expectNewSubscription('sub_legacy_3');

        $this->seed(LegacySubscriberSeeder::class);

        $rows = $this->subscriptionRows($this->seededUser());
        $this->assertSame('sub_legacy_3', $rows[0]->stripe_subscription_id);
        $this->assertNull($rows[0]->cancelled_at);
    }

    public function test_it_never_touches_a_live_stripe_account(): void
    {
        config(['services.stripe.secret' => 'sk_live_123']);

        $this->seed(LegacySubscriberSeeder::class);

        $this->assertSame([], $this->stripe->requests);
        $this->assertNull($this->seededUser());
    }

    public function test_after_migrate_fresh_it_makes_the_legacy_price_itself(): void
    {
        // A fresh database has no old flat price to grandfather, so the seeder
        // creates a $29/month one on the Starter product and records it.
        $this->starter->forceFill(['legacy_prices' => null])->save();
        $this->stripe
            ->on('GET', '/v1/prices', $this->list([]))
            ->on('GET', '/v1/prices/price_starter_m', ['id' => 'price_starter_m', 'object' => 'price', 'product' => 'prod_starter'])
            ->on('POST', '/v1/prices', ['id' => 'price_legacy_new', 'object' => 'price', 'product' => 'prod_starter', 'unit_amount' => 2900])
            ->on('POST', '/v1/customers', $this->customer())
            ->on('GET', '/v1/subscriptions', $this->list([]));
        $this->expectNewSubscription('sub_legacy', 'price_legacy_new');

        $this->seed(LegacySubscriberSeeder::class);

        $created = $this->stripe->requestsTo('POST', '/v1/prices')[0]['params'];
        $this->assertSame('prod_starter', $created['product']);
        $this->assertSame(2900, $created['unit_amount']);
        $this->assertSame('usd', $created['currency']);
        $this->assertSame('month', $created['recurring']['interval']);
        $this->assertSame(LegacySubscriberSeeder::LEGACY_LOOKUP_KEY, $created['lookup_key']);
        $this->assertSame(['price_legacy_new' => 29], $this->starter->fresh()->legacy_prices);
        $this->assertSame('price_legacy_new', $this->subscriptionRows($this->seededUser())[0]->stripe_price_id);
    }

    public function test_after_another_migrate_fresh_it_reuses_the_price_it_made_before(): void
    {
        $this->starter->forceFill(['legacy_prices' => null])->save();
        $this->stripe
            ->on('GET', '/v1/prices', $this->list([['id' => 'price_legacy_made', 'object' => 'price', 'unit_amount' => 2900, 'lookup_key' => LegacySubscriberSeeder::LEGACY_LOOKUP_KEY]]))
            ->on('POST', '/v1/customers', $this->customer())
            ->on('GET', '/v1/subscriptions', $this->list([]));
        $this->expectNewSubscription('sub_legacy', 'price_legacy_made');

        $this->seed(LegacySubscriberSeeder::class);

        $this->assertSame([], $this->stripe->requestsTo('POST', '/v1/prices'));
        $this->assertSame(['price_legacy_made' => 29], $this->starter->fresh()->legacy_prices);
    }

    public function test_it_does_nothing_when_the_plan_has_no_stripe_price_to_take_the_product_from(): void
    {
        $this->starter->forceFill(['legacy_prices' => null, 'stripe_price_id' => null])->save();

        $this->seed(LegacySubscriberSeeder::class);

        $this->assertSame([], $this->stripe->requests);
        $this->assertNull($this->seededUser());
    }
}
