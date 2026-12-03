<?php

namespace App\Support;

/**
 * The per-channel price table (config/pricing.php) and the graduated sum
 * over it. Pure functions: no model, no Stripe. Amounts are cents.
 */
final class ChannelPricing
{
    public const MONTH = 'month';

    public const YEAR = 'year';

    public const INTERVALS = [self::MONTH, self::YEAR];

    /** Whether a plan (by name) is sold per channel. */
    public static function isPerChannel(?string $plan): bool
    {
        return $plan !== null && isset(config('pricing.tiers')[$plan]);
    }

    /**
     * The tier bands for a plan and interval, or null when the plan is not
     * sold per channel.
     *
     * @return list<array{up_to: ?int, unit_amount: int}>|null
     */
    public static function tiers(?string $plan, string $interval = self::MONTH): ?array
    {
        return config('pricing.tiers')[$plan][$interval] ?? null;
    }

    /** The Stripe item quantity for a number of connected channels: never below the minimum. */
    public static function quantity(int $channels): int
    {
        return max((int) config('pricing.min_quantity', 1), $channels);
    }

    /**
     * Graduated total for a quantity: each band prices only the units that
     * fall inside it (Stripe's tiers_mode = graduated).
     *
     * @param  list<array{up_to: ?int, unit_amount: int}>  $tiers
     */
    public static function amount(array $tiers, int $quantity): int
    {
        $total = 0;
        $from = 0;

        foreach ($tiers as $band) {
            $to = $band['up_to'] ?? PHP_INT_MAX;
            $units = max(0, min($quantity, $to) - $from);
            $total += $units * (int) $band['unit_amount'];
            $from = $to;

            if ($quantity <= $to) {
                break;
            }
        }

        return $total;
    }

    /**
     * What one more channel adds to the bill at the current quantity.
     *
     * @param  list<array{up_to: ?int, unit_amount: int}>  $tiers
     */
    public static function nextChannelDelta(array $tiers, int $quantity): int
    {
        return self::amount($tiers, $quantity + 1) - self::amount($tiers, $quantity);
    }

    /** `month` or `year`, or null for anything else. */
    public static function interval(?string $value): ?string
    {
        return in_array($value, self::INTERVALS, true) ? $value : null;
    }
}
