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
                    $problems = $this->tierProblems($price, $expected);

                    if ($problems) {
                        $failed++;
                        $this->error("{$label} ({$priceId}): TIERS MISMATCH — ".implode('; ', $problems));
                        Log::error('Stripe price sync: tiers mismatch', ['plan' => $plan->name, 'interval' => $interval, 'price_id' => $priceId, 'problems' => $problems, 'stripe' => $price['tiers'] ?? null, 'tiers_mode' => $price['tiers_mode'] ?? null, 'expected' => $expected]);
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

    /**
     * Why a tiered Stripe price can't be used for a plan: an empty list when
     * it bills exactly what config/pricing.php says. A Stripe price is
     * immutable, so every problem here means creating a new price.
     *
     * @param  array<int, array{up_to: int|null, unit_amount: int}>|null  $expected
     * @return list<string>
     */
    private function tierProblems(array $price, ?array $expected): array
    {
        if ($expected === null) {
            return ['config/pricing.php has no tiers for this plan'];
        }

        $problems = [];

        // Volume pricing charges every channel at the rate of the band the total
        // falls in; the app adds the bands up (graduated).
        $mode = $price['tiers_mode'] ?? 'graduated';
        if ($mode !== 'graduated') {
            $problems[] = "the Stripe price uses {$mode} pricing; it must be graduated";
        }

        if (($price['tiers'] ?? null) !== $expected) {
            $problems[] = 'Stripe has '.$this->describeTiers($price['tiers'] ?? []).' but config/pricing.php has '.$this->describeTiers($expected);
        }

        return $problems;
    }

    /** "1: $7.00, 2-10: $2.50, 11-50: $1.75, 51+: $0.40" */
    private function describeTiers(array $tiers): string
    {
        $from = 1;
        $parts = [];
        foreach ($tiers as $tier) {
            $to = $tier['up_to'] ?? null;
            $range = $to === null ? "{$from}+" : ($to === $from ? (string) $from : "{$from}-{$to}");
            $parts[] = $range.': $'.number_format(($tier['unit_amount'] ?? 0) / 100, 2);
            $from = ($to ?? $from) + 1;
        }

        return $parts ? implode(', ', $parts) : 'no tiers';
    }
}
