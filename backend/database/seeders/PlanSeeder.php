<?php

namespace Database\Seeders;

use App\Models\Plan;
use App\Support\ChannelPricing;
use Illuminate\Database\Seeder;

class PlanSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Per-tier limits are read from env (with sensible defaults) and the Stripe
        // price ids from config services.stripe.prices — so a tier is tuned by setting
        // env vars and re-running this seeder. NULL means "unlimited" for a limit. Returns
        // null when an env var is unset *and* the default is null (= unlimited).
        $num = fn (string $key, ?int $default = null): ?int => ($v = env($key, $default)) === null ? null : (int) $v;

        // The three paid tiers on sale are priced per connected channel
        // (config/pricing.php): `price` is the first channel's monthly rate,
        // `stripe_price_id` / `stripe_price_id_yearly` the tiered Stripe prices,
        // and channels are not capped. `features` lists the tier's limits for
        // display; offers are deliberately absent — they are monetization, which is
        // the Agency tier's feature. Pro was retired 2026-11-23 (see below).
        $perChannel = fn (string $name, ?int $posts): array => [
            'price' => ChannelPricing::tiers($name)[0]['unit_amount'] / 100,
            'currency' => 'USD',
            'billing_cycle' => 'monthly',
            'features' => ['Pay per channel', $posts === null ? 'Unlimited posts/mo' : "$posts posts/mo"],
            'max_channels' => null,
            'max_posts_per_month' => $posts,
            'stripe_price_id' => config("services.stripe.prices.$name.month") ?: null,
            'stripe_price_id_yearly' => config("services.stripe.prices.$name.year") ?: null,
            'is_active' => true,
        ];

        $plans = [
            [
                'name' => 'free',
                'display_name' => 'Free Plan',
                'description' => 'Basic features with limited access',
                'price' => 0.00,
                'currency' => 'USD',
                'billing_cycle' => null,
                'features' => [
                    'Review And Optimise Content',
                    'Topic Finder',
                    'Monetization',
                ],
                'max_channels' => $num('LIMIT_FREE_CHANNELS', 0),
                'max_offers' => $num('LIMIT_FREE_OFFERS', 0),
                'max_posts_per_month' => $num('LIMIT_FREE_POSTS', 0),
                'stripe_price_id' => null,
                'is_active' => true,
            ],
            [
                'name' => 'starter',
                'display_name' => 'Starter',
                'description' => 'For creators just getting started',
                'max_offers' => $num('LIMIT_STARTER_OFFERS', 1),
                ...$perChannel('starter', $num('LIMIT_STARTER_POSTS', 400)),
            ],
            [
                'name' => 'creator',
                'display_name' => 'Creator',
                'description' => 'For growing creators running multiple offers',
                'max_offers' => $num('LIMIT_CREATOR_OFFERS', 5),
                ...$perChannel('creator', $num('LIMIT_CREATOR_POSTS')), // null = unlimited
            ],
            [
                'name' => 'agency',
                'display_name' => 'Agency',
                'description' => 'Unlimited everything for agencies',
                'max_offers' => $num('LIMIT_AGENCY_OFFERS'), // null = unlimited
                ...$perChannel('agency', $num('LIMIT_AGENCY_POSTS')), // null = unlimited
            ],
        ];

        foreach ($plans as $plan) {
            $existing = Plan::where('name', $plan['name'])->first();
            // A flat plan linked to a Stripe price keeps the price and currency
            // plans:sync-stripe-prices copied from Stripe. A per-channel plan's
            // `price` is its first channel's rate, which the table above owns.
            if ($existing?->stripe_price_id && ! ChannelPricing::isPerChannel($plan['name'])) {
                unset($plan['price'], $plan['currency']);
            }

            Plan::updateOrCreate(
                ['name' => $plan['name']],
                $plan
            );
        }

        // Retire plans that are no longer sold: keep the rows (existing subscribers,
        // their user_plans pivots and the Stripe price id their renewals resolve to
        // are untouched) but hide them from the pricing page by marking inactive.
        // No-op if a name isn't present. Pro went on 2026-11-23, when analytics
        // moved down to Creator; a fresh database never gets the row.
        Plan::whereIn('name', ['pro', 'creator_pro', 'creator_elite', 'creator_agency'])
            ->update(['is_active' => false]);
    }
}
