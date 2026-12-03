<?php

use App\Support\ChannelPricing;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Move the three plans on sale to per-channel pricing (config/pricing.php).
 * Each row's flat Stripe price id and amount go into `legacy_prices`, so the
 * subscribers on it keep their plan at that price (renewals, late payments
 * and the Billing page resolve the plan by the old id) while nobody can buy
 * it again; the row then points at the configured tiered monthly and yearly
 * prices, its `price` is the first channel's rate, and the channel cap goes
 * (channels are paid for, not capped). Retired flat plans (pro, creator_*)
 * are not touched. A migration because deploys run migrate, not the seeder.
 *
 * Safe to run before STRIPE_PRICE_*_MONTHLY/YEARLY are set: the row then has
 * no sellable price at all until plans:sync-stripe-prices links the ids, which
 * beats selling a flat id at quantity x amount.
 */
return new class extends Migration
{
    public function up(): void
    {
        foreach (array_keys(config('pricing.tiers')) as $name) {
            $row = DB::table('plans')->where('name', $name)->first();
            if (! $row) {
                continue;
            }

            $monthly = config("services.stripe.prices.$name.month") ?: null;
            $yearly = config("services.stripe.prices.$name.year") ?: null;

            $legacy = $row->legacy_prices ? json_decode($row->legacy_prices, true) : [];
            if ($row->stripe_price_id && $row->stripe_price_id !== $monthly && $row->stripe_price_id !== $yearly) {
                $legacy[$row->stripe_price_id] = (float) $row->price;
            }

            $tiers = ChannelPricing::tiers($name);
            $posts = $row->max_posts_per_month === null ? 'Unlimited posts/mo' : $row->max_posts_per_month.' posts/mo';

            DB::table('plans')->where('id', $row->id)->update([
                'stripe_price_id' => $monthly,
                'stripe_price_id_yearly' => $yearly,
                'legacy_prices' => $legacy ? json_encode($legacy) : null,
                'price' => $tiers[0]['unit_amount'] / 100,
                'billing_cycle' => 'monthly',
                'max_channels' => null,
                'features' => json_encode(['Pay per channel', $posts]),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        foreach (array_keys(config('pricing.tiers')) as $name) {
            $row = DB::table('plans')->where('name', $name)->first();
            if (! $row || ! $row->legacy_prices) {
                continue;
            }

            $legacy = json_decode($row->legacy_prices, true);
            $priceId = array_key_last($legacy);

            DB::table('plans')->where('id', $row->id)->update([
                'stripe_price_id' => $priceId,
                'stripe_price_id_yearly' => null,
                'legacy_prices' => null,
                'price' => $legacy[$priceId],
                'updated_at' => now(),
            ]);
        }
    }
};
