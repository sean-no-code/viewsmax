<?php

namespace Tests\Feature;

use App\Models\Plan;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * GET /api/public/plans: the plans on sale, without signing in. The frontend
 * build reads it to write the prices into pricing.md, llms.txt and the
 * landing page, so those always show what the plans table (synced from
 * Stripe) charges instead of numbers typed into each file.
 */
class PublicPlansTest extends TestCase
{
    use RefreshDatabase;

    private function plan(string $name, float $price, array $attributes = []): Plan
    {
        return Plan::create(array_merge([
            'name' => $name,
            'display_name' => ucfirst($name),
            'description' => "The {$name} plan",
            'price' => $price,
            'currency' => 'USD',
            'billing_cycle' => 'monthly',
            'is_active' => true,
            'max_channels' => 5,
            'max_offers' => 1,
            'max_posts_per_month' => 400,
            'stripe_price_id' => 'price_'.$name,
        ], $attributes));
    }

    public function test_lists_plans_on_sale_without_signing_in_cheapest_first(): void
    {
        $this->plan('agency', 109, ['max_channels' => null, 'max_offers' => null, 'max_posts_per_month' => null]);
        $this->plan('starter', 29);
        $this->plan('free', 0, ['billing_cycle' => null, 'stripe_price_id' => null]);

        $response = $this->getJson('/api/public/plans')->assertOk();

        $this->assertSame(['free', 'starter', 'agency'], array_column($response->json('data'), 'name'));
        $response->assertJsonPath('data.1', [
            'name' => 'starter',
            'display_name' => 'Starter',
            'description' => 'The starter plan',
            'price' => 29,
            'currency' => 'USD',
            'billing_cycle' => 'monthly',
            'max_channels' => 5,
            'max_offers' => 1,
            'max_posts_per_month' => 400,
        ]);
        // NULL limit = unlimited, as everywhere else.
        $response->assertJsonPath('data.2.max_posts_per_month', null);
    }

    public function test_retired_plans_are_left_out(): void
    {
        $this->plan('creator', 39);
        $this->plan('pro', 59, ['is_active' => false]);

        $this->getJson('/api/public/plans')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'creator');
    }

    public function test_prices_keep_their_cents(): void
    {
        $this->plan('starter', 19.5);

        $this->getJson('/api/public/plans')->assertJsonPath('data.0.price', 19.5);
    }
}
