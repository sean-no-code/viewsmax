<?php

namespace App\Support;

use App\Models\Plan;
use App\Models\User;
use Carbon\CarbonImmutable;

/**
 * What a user's live subscription entitles them to, and the billing period
 * those entitlements are counted in. One place for the three kinds of
 * subscription:
 *
 *  - per_channel: a plan on sale billed per channel (or a row with no price,
 *    as seeded and test rows have). No channel cap (each one is billed); posts
 *    per period from plans.max_posts_per_month (Starter 400).
 *  - legacy: a plan's old flat price (plans.legacy_prices). The limits it was
 *    sold with, config('pricing.legacy_limits').
 *  - retired: a plan no longer sold per channel (pro, creator_*). Its own
 *    row's max_channels / max_posts_per_month.
 *
 * The free plan has no terms. Exemptions (admins, promotional customers) are
 * the caller's rule, not this one's: billing still needs the period.
 */
final class SubscriptionTerms
{
    public const PER_CHANNEL = 'per_channel';

    public const LEGACY = 'legacy';

    public const RETIRED = 'retired';

    public function __construct(
        /** The plan row, with ->pivot (the user_plans row). */
        public readonly Plan $plan,
        public readonly string $kind,
        /** Channels the subscription may hold; null = no cap. */
        public readonly ?int $channels,
        /** Posts per billing period; null = no cap. */
        public readonly ?int $posts,
        public readonly CarbonImmutable $periodStart,
        public readonly CarbonImmutable $periodEnd,
    ) {}

    /**
     * The terms of the user's newest live subscription, or null without one.
     *
     * @param  list<string>  $statuses  user_plans statuses that count as live
     */
    public static function for(User $user, array $statuses = User::ACTIVE_SUBSCRIPTION_STATUSES): ?self
    {
        $plan = $user->plans()
            ->wherePivotIn('status', $statuses)
            ->orderByPivot('id', 'desc')
            ->first();

        if (! $plan || $plan->name === Plan::FREE_PLAN) {
            return null;
        }

        $priceId = $plan->pivot->stripe_price_id;

        if ($plan->isPerChannel()) {
            $legacy = $priceId !== null && array_key_exists($priceId, $plan->legacy_prices ?? []);
            $limits = $legacy
                ? (array) config("pricing.legacy_limits.{$plan->name}", [])
                : ['channels' => null, 'posts' => $plan->max_posts_per_month];
            $kind = $legacy ? self::LEGACY : self::PER_CHANNEL;
        } else {
            $limits = ['channels' => $plan->max_channels, 'posts' => $plan->max_posts_per_month];
            $kind = self::RETIRED;
        }

        [$start, $end] = self::period($plan, $priceId);

        return new self(
            $plan,
            $kind,
            isset($limits['channels']) ? (int) $limits['channels'] : null,
            isset($limits['posts']) ? (int) $limits['posts'] : null,
            $start,
            $end,
        );
    }

    /**
     * The billing period the subscription is in: it ends at the renewal date
     * (user_plans.expires_at) and starts one interval before. Legacy and
     * retired flat prices were all monthly. Without a renewal date (a manual
     * grant), the calendar month.
     *
     * @return array{0: CarbonImmutable, 1: CarbonImmutable}
     */
    private static function period(Plan $plan, ?string $priceId): array
    {
        $expiresAt = $plan->pivot->expires_at;
        if (! $expiresAt) {
            $start = CarbonImmutable::now()->startOfMonth();

            return [$start, $start->addMonthNoOverflow()];
        }

        $end = CarbonImmutable::parse($expiresAt);
        $yearly = $plan->intervalOf($priceId) === ChannelPricing::YEAR
            || ($plan->intervalOf($priceId) === null && $plan->billing_cycle === 'yearly' && ! $plan->isPerChannel());

        return [$yearly ? $end->subYearNoOverflow() : $end->subMonthNoOverflow(), $end];
    }
}
