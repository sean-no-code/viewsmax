<?php

namespace Tests\Unit;

use App\Support\ChannelPricing;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ChannelPricingTest extends TestCase
{
    /** @return array<string, array{string, string, int, int}> */
    public static function amounts(): array
    {
        return [
            // The price points Sean set: 1 channel $4/$7/$10; Creator 10 → ~$30, 50 → ~$100, 100 → ~$120; Agency 60/150/175.
            'starter 1 month' => ['starter', 'month', 1, 400],
            'starter 2 month' => ['starter', 'month', 2, 550],
            'starter 10 month' => ['starter', 'month', 10, 1750],
            'starter 11 month' => ['starter', 'month', 11, 1850],
            'starter 50 month' => ['starter', 'month', 50, 5750],
            'starter 51 month' => ['starter', 'month', 51, 5775],
            'starter 100 month' => ['starter', 'month', 100, 7000],
            'creator 1 month' => ['creator', 'month', 1, 700],
            'creator 10 month' => ['creator', 'month', 10, 2950],
            'creator 50 month' => ['creator', 'month', 50, 9950],
            'creator 100 month' => ['creator', 'month', 100, 11950],
            'agency 1 month' => ['agency', 'month', 1, 1000],
            'agency 10 month' => ['agency', 'month', 10, 5950],
            'agency 50 month' => ['agency', 'month', 50, 14950],
            'agency 100 month' => ['agency', 'month', 100, 17450],
            // Yearly: twelve months for the price of ten.
            'creator 1 year' => ['creator', 'year', 1, 7000],
            'creator 10 year' => ['creator', 'year', 10, 29500],
            'agency 50 year' => ['agency', 'year', 50, 149500],
        ];
    }

    #[DataProvider('amounts')]
    public function test_graduated_amounts(string $plan, string $interval, int $quantity, int $cents): void
    {
        $this->assertSame($cents, ChannelPricing::amount(ChannelPricing::tiers($plan, $interval), $quantity));
    }

    public function test_the_next_channel_costs_its_band_rate(): void
    {
        $tiers = ChannelPricing::tiers('creator');

        $this->assertSame(250, ChannelPricing::nextChannelDelta($tiers, 1));
        $this->assertSame(250, ChannelPricing::nextChannelDelta($tiers, 9));
        $this->assertSame(175, ChannelPricing::nextChannelDelta($tiers, 10));
        $this->assertSame(40, ChannelPricing::nextChannelDelta($tiers, 50));
        // Quantity 0 never happens on Stripe (min 1), but the math stays sane.
        $this->assertSame(700, ChannelPricing::nextChannelDelta($tiers, 0));
    }

    public function test_zero_channels_still_bill_one(): void
    {
        $this->assertSame(1, ChannelPricing::quantity(0));
        $this->assertSame(1, ChannelPricing::quantity(1));
        $this->assertSame(7, ChannelPricing::quantity(7));
    }

    public function test_only_the_three_paid_tiers_are_per_channel(): void
    {
        $this->assertTrue(ChannelPricing::isPerChannel('starter'));
        $this->assertTrue(ChannelPricing::isPerChannel('creator'));
        $this->assertTrue(ChannelPricing::isPerChannel('agency'));
        $this->assertFalse(ChannelPricing::isPerChannel('pro'));
        $this->assertFalse(ChannelPricing::isPerChannel('free'));
        $this->assertFalse(ChannelPricing::isPerChannel(null));
        $this->assertNull(ChannelPricing::tiers('pro'));
        $this->assertNull(ChannelPricing::tiers('creator', 'week'));
    }

    public function test_interval_names_are_stripes(): void
    {
        $this->assertSame('month', ChannelPricing::interval('month'));
        $this->assertSame('year', ChannelPricing::interval('year'));
        $this->assertNull(ChannelPricing::interval('monthly'));
        $this->assertNull(ChannelPricing::interval(null));
    }

    /**
     * The SPA renders the public /pricing page from its own copy of the
     * table (it is prerendered, so it cannot ask the API). The two must agree.
     */
    public function test_the_frontend_copy_of_the_table_matches(): void
    {
        $path = base_path('../frontend/src/lib/pricing-tiers.json');
        if (! is_file($path)) {
            $this->markTestSkipped('frontend checkout not present');
        }

        $frontend = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);

        $this->assertSame(config('pricing.tiers'), $frontend);
    }
}
