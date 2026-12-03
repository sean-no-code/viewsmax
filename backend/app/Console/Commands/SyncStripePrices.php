<?php

namespace App\Console\Commands;

use App\Models\Plan;
use App\Services\StripeService;
use App\Support\ChannelPricing;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Stripe is the source of truth for what a plan costs. For each paid tier the
 * configured price ids (config services.stripe.prices, from STRIPE_PRICE_*:
 * a monthly and a yearly one) are written to plans.stripe_price_id /
 * stripe_price_id_yearly. A flat price's amount and currency are then copied
 * onto the row that /api/plans, Billing and the trial checkout display. A
 * per-channel (tiered) price is verified instead: its bands must equal
 * config/pricing.php for that plan and interval, or the run fails and logs an
 * error — the app computes every amount from that table, so a mismatch would
 * show one price and charge another. plans.price is the first channel's rate.
 * Runs on deploy and daily, so pointing STRIPE_PRICE_* at a new price in the
 * dashboard is all a price change takes.
 */
class SyncStripePrices extends Command
{
    protected $signature = 'plans:sync-stripe-prices {--dry-run : Show what would change without writing}';

    protected $description = 'Link each plan to its configured Stripe prices, verify tiered ones against config/pricing.php and copy flat amounts';

    public function handle(StripeService $stripe): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $configured = (array) config('services.stripe.prices', []);
        $failed = 0;
        $rows = [];

        $plans = Plan::whereNotNull('stripe_price_id')
            ->orWhereNotNull('stripe_price_id_yearly')
            ->orWhereIn('name', array_keys(array_filter($configured)))
            ->orderBy('price')
            ->get();

        foreach ($plans as $plan) {
            $conf = $configured[$plan->name] ?? [];
            if (is_string($conf)) {
                $conf = ['month' => $conf]; // a flat tier configured with a single id
            }

            // The configured id wins over the stored one: .env moved to a new
            // Stripe price but nobody re-ran the seeder.
            $targets = [
                ChannelPricing::MONTH => ['column' => 'stripe_price_id', 'id' => ($conf['month'] ?? null) ?: $plan->stripe_price_id],
                ChannelPricing::YEAR => ['column' => 'stripe_price_id_yearly', 'id' => ($conf['year'] ?? null) ?: $plan->stripe_price_id_yearly],
            ];
            $updates = [];

            foreach ($targets as $interval => $target) {
                $priceId = $target['id'];
                if (! $priceId) {
                    continue;
                }
                $label = "{$plan->name} {$interval}";
                $relinked = $priceId !== $plan->{$target['column']};

                try {
                    $price = $stripe->retrievePrice($priceId);
                } catch (Throwable $e) {
                    $failed++;
                    $this->error("{$label} ({$priceId}): {$e->getMessage()}");
                    Log::error('Stripe price sync failed', ['plan' => $plan->name, 'interval' => $interval, 'price_id' => $priceId, 'error' => $e->getMessage()]);

                    continue;
                }

                $tiered = ($price['billing_scheme'] ?? null) === 'tiered' || ! empty($price['tiers']);
                if ($tiered) {
                    $expected = ChannelPricing::tiers($plan->name, $interval);
                    $matches = $expected !== null
                        && ($price['tiers'] ?? null) === $expected
                        && ($price['tiers_mode'] ?? 'graduated') === 'graduated';

                    if (! $matches) {
                        $failed++;
                        $this->error("{$label} ({$priceId}): TIERS MISMATCH — the Stripe price's tiers differ from config/pricing.php");
                        Log::error('Stripe price sync: tiers mismatch', ['plan' => $plan->name, 'interval' => $interval, 'price_id' => $priceId, 'stripe' => $price['tiers'] ?? null, 'expected' => $expected]);
                        $rows[] = [$label, $priceId, number_format((float) $plan->price, 2).' '.$plan->currency, 'tiered', 'TIERS MISMATCH'];

                        continue;
                    }

                    $amount = $expected[0]['unit_amount'] / 100; // the first channel's rate
                    $unchangedLabel = 'tiers ok';
                } else {
                    $amount = (float) $price['amount'];
                    $unchangedLabel = 'unchanged';
                }

                // plans.price and currency follow the monthly price only.
                $amountChanged = $interval === ChannelPricing::MONTH
                    && (round((float) $plan->price, 2) !== round((float) $amount, 2) || $plan->currency !== $price['currency']);
                $changed = $relinked || $amountChanged;

                $rows[] = [
                    $label,
                    $relinked ? "{$plan->{$target['column']}} → {$priceId}" : $priceId,
                    number_format((float) $plan->price, 2).' '.$plan->currency,
                    number_format((float) $amount, 2).' '.$price['currency'].($tiered ? ' (first channel)' : ''),
                    $changed ? ($dryRun ? 'would update' : 'updated') : $unchangedLabel,
                ];

                if ($changed) {
                    $updates[$target['column']] = $priceId;
                    if ($interval === ChannelPricing::MONTH) {
                        $updates['price'] = $amount;
                        $updates['currency'] = $price['currency'];
                    }
                }
            }

            if ($updates && ! $dryRun) {
                $plan->forceFill($updates)->save();
            }
        }

        $this->table(['plan', 'stripe price', 'was', 'stripe', 'result'], $rows);

        return $failed ? self::FAILURE : self::SUCCESS;
    }
}
