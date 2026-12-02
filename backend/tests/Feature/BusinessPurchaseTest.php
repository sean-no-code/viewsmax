<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\User;
use App\Services\StripeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * "I'm purchasing as a business" on the payment step. The business name is
 * kept on the account (users.business_name) and written to the Stripe
 * customer so Stripe's invoice PDF carries it. It is also what decides
 * whether the customer gets our invoice email (BillingEmails::invoicePaid):
 * a personal customer gets none.
 */
class BusinessPurchaseTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Plan::create([
            'name' => 'starter', 'display_name' => 'Starter', 'price' => 29, 'currency' => 'USD',
            'is_active' => true, 'stripe_price_id' => 'price_starter',
        ]);
    }

    private function authHeaders(User $user): array
    {
        $token = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
            ->assertOk()
            ->json('data.token');

        return ['Authorization' => 'Bearer '.$token, 'Accept' => 'application/json'];
    }

    /** Stripe is mocked; $businessName is what the customer must be named, null for no naming at all. */
    private function stripe(?string $businessName): void
    {
        $this->mock(StripeService::class, function ($mock) use ($businessName) {
            $mock->shouldReceive('attachPaymentMethod')->once();
            if ($businessName === null) {
                $mock->shouldNotReceive('nameCustomer');
            } else {
                $mock->shouldReceive('nameCustomer')->once()
                    ->withArgs(fn (User $user, string $name) => $name === $businessName);
            }
            $mock->shouldReceive('createSubscription')->once()->andReturn([
                'id' => 'sub_1', 'status' => 'trialing', 'current_period_end' => now()->addMonth()->getTimestamp(),
            ]);
        });
    }

    public function test_a_business_customer_leaves_its_name_on_the_account_and_the_stripe_customer(): void
    {
        $user = User::factory()->create();
        $this->stripe('Acme Ltd');

        $this->withHeaders($this->authHeaders($user))->postJson('/api/billing/stripe/subscribe', [
            'payment_method_id' => 'pm_card', 'price_id' => 'price_starter', 'business_name' => '  Acme Ltd ',
        ])->assertOk();

        $user = $user->fresh();
        $this->assertSame('Acme Ltd', $user->business_name);
        $this->assertTrue($user->isBusiness());
    }

    public function test_a_personal_customer_has_no_business_name(): void
    {
        $user = User::factory()->create();
        $this->stripe(null);

        $this->withHeaders($this->authHeaders($user))->postJson('/api/billing/stripe/subscribe', [
            'payment_method_id' => 'pm_card', 'price_id' => 'price_starter',
        ])->assertOk();

        $this->assertNull($user->fresh()->business_name);
        $this->assertFalse($user->fresh()->isBusiness());
    }

    public function test_a_blank_business_name_counts_as_personal(): void
    {
        $user = User::factory()->create();
        $this->stripe(null);

        $this->withHeaders($this->authHeaders($user))->postJson('/api/billing/stripe/subscribe', [
            'payment_method_id' => 'pm_card', 'price_id' => 'price_starter', 'business_name' => '   ',
        ])->assertOk();

        $this->assertNull($user->fresh()->business_name);
    }

    public function test_an_overlong_business_name_is_refused(): void
    {
        $user = User::factory()->create();
        $this->mock(StripeService::class, fn ($mock) => $mock->shouldNotReceive('attachPaymentMethod'));

        $this->withHeaders($this->authHeaders($user))->postJson('/api/billing/stripe/subscribe', [
            'payment_method_id' => 'pm_card', 'price_id' => 'price_starter', 'business_name' => str_repeat('A', 121),
        ])->assertStatus(422)->assertJsonValidationErrors('business_name');
    }

    public function test_the_agent_signup_card_step_takes_the_business_name_too(): void
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $this->stripe('Acme Ltd');

        $this->actingAs($user, 'web')
            ->post(route('register.billing'), ['payment_method_id' => 'pm_card', 'price_id' => 'price_starter', 'business_name' => 'Acme Ltd'])
            ->assertRedirect(route('register.continue'));

        $this->assertSame('Acme Ltd', $user->fresh()->business_name);
    }
}
