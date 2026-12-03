<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Services\StripeService;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Stripe is the source of truth for what a plan costs: plans:sync-stripe-prices
 * copies each linked price's amount and currency onto the plans table, which
 * is what /api/plans, Billing and the trial checkout display.
 */
class SyncStripePricesCommandTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Deterministic regardless of the local .env's STRIPE_PRICE_* values.
        config(['services.stripe.prices' => []]);
    }

    private function plan(string $name, float $price, ?string $priceId): Plan
    {
        return Plan::create([
            'name' => $name, 'display_name' => ucfirst($name), 'price' => $price, 'currency' => 'USD',
            'billing_cycle' => 'monthly', 'is_active' => true, 'stripe_price_id' => $priceId,
        ]);
    }

    public function test_copies_amount_and_currency_from_each_linked_stripe_price(): void
    {
        $starter = $this->plan('starter', 29.00, 'price_starter');
        $pro = $this->plan('pro', 69.00, 'price_pro');
        $free = $this->plan('free', 0.00, null);

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('retrievePrice')->with('price_starter')->once()->andReturn(['amount' => 19.00, 'currency' => 'USD']);
            $mock->shouldReceive('retrievePrice')->with('price_pro')->once()->andReturn(['amount' => 59.00, 'currency' => 'EUR']);
        });

        $this->artisan('plans:sync-stripe-prices')
            ->expectsOutputToContain('starter')
            ->assertExitCode(0);

        $this->assertSame('19.00', (string) $starter->fresh()->price);
        $this->assertSame('59.00', (string) $pro->fresh()->price);
        $this->assertSame('EUR', $pro->fresh()->currency);
        $this->assertSame('0.00', (string) $free->fresh()->price);
    }

    public function test_dry_run_reports_but_writes_nothing(): void
    {
        $starter = $this->plan('starter', 29.00, 'price_starter');

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('retrievePrice')->with('price_starter')->once()->andReturn(['amount' => 19.00, 'currency' => 'USD']);
        });

        $this->artisan('plans:sync-stripe-prices --dry-run')
            ->expectsOutputToContain('19.00')
            ->assertExitCode(0);

        $this->assertSame('29.00', (string) $starter->fresh()->price);
    }

    public function test_one_failing_price_does_not_stop_the_others_and_fails_the_run(): void
    {
        $starter = $this->plan('starter', 29.00, 'price_starter');
        $pro = $this->plan('pro', 69.00, 'price_pro');

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('retrievePrice')->with('price_starter')->once()->andThrow(new \RuntimeException('No such price'));
            $mock->shouldReceive('retrievePrice')->with('price_pro')->once()->andReturn(['amount' => 59.00, 'currency' => 'USD']);
        });

        $this->artisan('plans:sync-stripe-prices')
            ->expectsOutputToContain('No such price')
            ->assertExitCode(1);

        $this->assertSame('29.00', (string) $starter->fresh()->price);
        $this->assertSame('59.00', (string) $pro->fresh()->price);
    }

    public function test_reseeding_keeps_the_stripe_synced_price_of_a_flat_plan_only(): void
    {
        // A flat plan keeps what Stripe synced; a per-channel plan's price is its
        // first channel's rate, owned by config/pricing.php, so a stale flat
        // amount on the row is corrected.
        $this->plan('starter', 19.00, 'price_starter');
        config(['services.stripe.prices.starter' => ['month' => 'price_starter', 'year' => null]]);
        $pro = $this->plan('pro', 59.00, 'price_pro');

        $this->seed(PlanSeeder::class);

        $starter = Plan::where('name', 'starter')->first();
        $this->assertSame('4.00', (string) $starter->price, 'a per-channel plan is priced from the tier table');
        $this->assertNull($starter->max_channels, 'channels are paid for, not capped');
        $this->assertSame(1, $starter->max_offers, 'limits are still re-tuned by the seeder');
        $this->assertSame('59.00', (string) $pro->fresh()->price, 'a flat plan keeps the synced price');
        $this->assertSame('10.00', (string) Plan::where('name', 'agency')->first()->price, 'new plans get the seeder default');
    }

    public function test_a_new_price_id_in_config_replaces_the_stored_one(): void
    {
        // The .env changed to a new Stripe price but the seeder was never re-run:
        // the configured id wins, and the amount comes from the new price.
        $starter = $this->plan('starter', 29.00, 'price_old');
        config(['services.stripe.prices.starter' => 'price_new']);

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('retrievePrice')->with('price_new')->once()->andReturn(['amount' => 19.00, 'currency' => 'USD']);
            $mock->shouldNotReceive('retrievePrice')->with('price_old');
        });

        $this->artisan('plans:sync-stripe-prices')
            ->expectsOutputToContain('price_old → price_new')
            ->assertExitCode(0);

        $this->assertSame('price_new', $starter->fresh()->stripe_price_id);
        $this->assertSame('19.00', (string) $starter->fresh()->price);
    }

    public function test_a_plan_with_a_configured_price_but_no_stored_id_is_linked(): void
    {
        $pro = $this->plan('pro', 59.00, null);
        config(['services.stripe.prices.pro' => 'price_pro']);

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('retrievePrice')->with('price_pro')->once()->andReturn(['amount' => 59.00, 'currency' => 'USD']);
        });

        $this->artisan('plans:sync-stripe-prices')->assertExitCode(0);

        $this->assertSame('price_pro', $pro->fresh()->stripe_price_id);
    }

    // --- Per-channel (tiered) prices --------------------------------------------

    private function tiered(string $plan, string $interval, array $overrides = []): array
    {
        return array_merge([
            'amount' => config("pricing.tiers.$plan.$interval")[0]['unit_amount'] / 100,
            'currency' => 'USD',
            'interval' => $interval,
            'billing_scheme' => 'tiered',
            'tiers_mode' => 'graduated',
            'tiers' => config("pricing.tiers.$plan.$interval"),
        ], $overrides);
    }

    public function test_a_tiered_price_is_verified_against_the_tier_table_not_copied(): void
    {
        $creator = $this->plan('creator', 39.00, 'price_creator_flat'); // pre-migration state: a stale flat amount
        config(['services.stripe.prices.creator' => ['month' => 'price_creator_m', 'year' => 'price_creator_y']]);

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('retrievePrice')->with('price_creator_m')->once()->andReturn($this->tiered('creator', 'month'));
            $mock->shouldReceive('retrievePrice')->with('price_creator_y')->once()->andReturn($this->tiered('creator', 'year'));
        });

        $this->artisan('plans:sync-stripe-prices')
            ->expectsOutputToContain('price_creator_flat → price_creator_m')
            ->assertExitCode(0);

        $creator->refresh();
        $this->assertSame('price_creator_m', $creator->stripe_price_id);
        $this->assertSame('price_creator_y', $creator->stripe_price_id_yearly);
        $this->assertSame('7.00', (string) $creator->price, 'the first channel rate, never a tier copied as a flat amount');
    }

    public function test_a_tiers_mismatch_fails_the_run_and_links_nothing(): void
    {
        $creator = $this->plan('creator', 7.00, null);
        config(['services.stripe.prices.creator' => ['month' => 'price_creator_m', 'year' => null]]);

        $this->mock(StripeService::class, function ($mock) {
            $wrong = $this->tiered('creator', 'month');
            $wrong['tiers'][1]['unit_amount'] = 300; // someone typed $3.00 for channels 2-10 instead of $2.50
            $mock->shouldReceive('retrievePrice')->with('price_creator_m')->once()->andReturn($wrong);
        });

        $this->artisan('plans:sync-stripe-prices')
            ->expectsOutputToContain('TIERS MISMATCH')
            ->assertExitCode(1);

        $this->assertNull($creator->fresh()->stripe_price_id);
    }

    public function test_a_mismatch_says_which_rates_differ(): void
    {
        $this->plan('creator', 7.00, null);
        config(['services.stripe.prices.creator' => ['month' => 'price_creator_m', 'year' => null]]);

        $this->mock(StripeService::class, function ($mock) {
            $wrong = $this->tiered('creator', 'month');
            $wrong['tiers'][1]['unit_amount'] = 300;
            $mock->shouldReceive('retrievePrice')->with('price_creator_m')->once()->andReturn($wrong);
        });

        $this->artisan('plans:sync-stripe-prices')
            // One expectation per output line: the test harness matches a line to a single substring.
            ->expectsOutputToContain('Stripe has 1: $7.00, 2-10: $3.00, 11-50: $1.75, 51+: $0.40 but config/pricing.php has 1: $7.00, 2-10: $2.50, 11-50: $1.75, 51+: $0.40')
            ->assertExitCode(1);
    }

    public function test_a_volume_priced_tier_table_is_refused_and_named_as_such(): void
    {
        // Volume pricing charges every channel at the rate of the band the total
        // falls in (4 channels on Creator: 4 x $2.50 = $10, not $7 + 3 x $2.50 =
        // $14.50), so the right numbers in the wrong mode still bill wrongly.
        $creator = $this->plan('creator', 7.00, null);
        config(['services.stripe.prices.creator' => ['month' => 'price_creator_m', 'year' => null]]);

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('retrievePrice')->with('price_creator_m')->once()
                ->andReturn($this->tiered('creator', 'month', ['tiers_mode' => 'volume']));
        });

        $this->artisan('plans:sync-stripe-prices')
            ->expectsOutputToContain('TIERS MISMATCH — the Stripe price uses volume pricing; it must be graduated')
            ->doesntExpectOutputToContain('Stripe has')
            ->assertExitCode(1);

        $this->assertNull($creator->fresh()->stripe_price_id);
    }

    public function test_a_tiered_price_that_matches_is_reported_as_ok(): void
    {
        $this->plan('starter', 4.00, 'price_starter_m');
        config(['services.stripe.prices.starter' => ['month' => 'price_starter_m', 'year' => null]]);

        $this->mock(StripeService::class, function ($mock) {
            $mock->shouldReceive('retrievePrice')->with('price_starter_m')->once()->andReturn($this->tiered('starter', 'month'));
        });

        $this->artisan('plans:sync-stripe-prices')
            ->expectsOutputToContain('tiers ok')
            ->doesntExpectOutputToContain('updated')
            ->assertExitCode(0);
    }

    public function test_an_equal_amount_is_reported_unchanged_whatever_its_php_type(): void
    {
        $this->plan('starter', 29.00, 'price_starter');

        $this->mock(StripeService::class, function ($mock) {
            // unit_amount / 100 is an int in PHP when it divides evenly.
            $mock->shouldReceive('retrievePrice')->with('price_starter')->once()->andReturn(['amount' => 29, 'currency' => 'USD']);
        });

        $this->artisan('plans:sync-stripe-prices')
            ->expectsOutputToContain('unchanged')
            ->doesntExpectOutputToContain('updated')
            ->assertExitCode(0);
    }
}
