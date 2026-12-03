<?php

namespace App\Services\Billing;

use App\Models\Plan;
use App\Models\User;

/**
 * The offer made in the cancel dialog to a paying customer who is about to
 * leave: a percentage off their next few invoices if they stay. The rules
 * live here; the Stripe side is RetentionCoupon.
 *
 * Who gets it: a reason the discount can answer (price, usage, a competitor,
 * "something else"), on a paid `active` subscription that is not already
 * cancelled, once per user ever (users.retention_offer_accepted_at). Product
 * complaints (missing features, too complex, quality) get no offer: a
 * discount does not fix them and teaches people to cancel for coupons. Trials
 * and past-due rows have paid for nothing yet, so there is nothing to discount.
 */
final class RetentionOffer
{
    public const PERCENT_OFF = 35;

    public const MONTHS = 3;

    /**
     * The Stripe coupon behind the offer when STRIPE_RETENTION_COUPON_ID is not
     * set: created on first use with the terms above. Stripe coupons are
     * immutable, so a change to the terms needs a NEW id (the old coupon stays
     * on the subscriptions that already took it).
     */
    public const COUPON_ID = 'retention-35-off-3-months';

    /**
     * The coupon id to apply: STRIPE_RETENTION_COUPON_ID (a coupon made in the
     * dashboard, used as it is), else COUPON_ID. The terms shown to the customer
     * (PERCENT_OFF, MONTHS) are not read from Stripe, so a dashboard coupon must
     * match them.
     */
    public static function couponId(): string
    {
        return (string) (config('services.stripe.retention_coupon_id') ?: self::COUPON_ID);
    }

    /** Cancellation feedback values (StripeService::CANCELLATION_FEEDBACK) the offer is shown for. */
    public const ELIGIBLE_FEEDBACK = ['too_expensive', 'unused', 'switched_service', 'other'];

    public const REASON_NOT_ELIGIBLE = 'reason_not_eligible';

    public const ALREADY_USED = 'already_used';

    public const NO_PAID_SUBSCRIPTION = 'no_paid_subscription';

    public const ALREADY_CANCELLED = 'already_cancelled';

    /**
     * Why $user gets no offer for this cancellation, or null when they do.
     *
     * @param  Plan|null  $userPlan  the user's plan row with its user_plans pivot loaded
     */
    public static function refusal(User $user, ?Plan $userPlan, ?string $feedback): ?string
    {
        if (! in_array($feedback, self::ELIGIBLE_FEEDBACK, true)) {
            return self::REASON_NOT_ELIGIBLE;
        }
        if ($user->retention_offer_accepted_at) {
            return self::ALREADY_USED;
        }
        if (! $userPlan || $userPlan->pivot->status !== 'active') {
            return self::NO_PAID_SUBSCRIPTION;
        }
        if ($userPlan->pivot->cancelled_at) {
            return self::ALREADY_CANCELLED;
        }

        return null;
    }

    /**
     * The offer as the SPA shows it: terms plus the price before and after.
     * With the user's plan row (carrying its pivot) the price is what that
     * subscription bills: per channel at its quantity and interval, or the
     * flat amount a grandfathered subscriber keeps (ChannelBilling::describe).
     */
    public static function describe(Plan $plan): array
    {
        $billing = isset($plan->pivot) ? ChannelBilling::describe($plan, $plan->pivot) : null;
        $price = $billing ? $billing['amount_cents'] / 100 : (float) $plan->price;

        return [
            'type' => 'discount',
            'percent_off' => self::PERCENT_OFF,
            'months' => self::MONTHS,
            'price' => round($price, 2),
            'discounted_price' => round($price * (100 - self::PERCENT_OFF) / 100, 2),
            'currency' => $plan->currency ?: 'USD',
            'interval' => $billing['interval'] ?? 'month',
            'quantity' => $billing['quantity'] ?? 1,
        ];
    }
}
