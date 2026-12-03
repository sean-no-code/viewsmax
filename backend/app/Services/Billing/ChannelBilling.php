<?php

namespace App\Services\Billing;

use App\Models\Plan;
use App\Models\User;
use App\Services\StripeService;
use App\Support\ChannelPricing;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Per-channel pricing: a subscription on a tiered price bills as many
 * channels as the user has in use this period (never fewer than one): the
 * connected ones, plus any posted to this period and since disconnected. This is the one
 * place that counts them and moves the Stripe item quantity. The
 * SocialAccount observer calls sync() after every connect and disconnect, so
 * a new connect path needs nothing but its social_accounts row.
 */
class ChannelBilling
{
    public function __construct(protected StripeService $stripe) {}

    /**
     * The channels a user is billed for: every connected social account,
     * whatever its status, plus any channel posted to this billing period and
     * since disconnected, which stays billed until renewal (ChannelUsage). A
     * token that needs re-auth is still a connected channel; only a disconnect
     * removes one, so billing does not churn with token expiry.
     */
    public static function billableChannels(User $user): int
    {
        return count(ChannelUsage::inUse($user));
    }

    /** The Stripe item quantity for the user right now. */
    public static function quantityFor(User $user): int
    {
        return ChannelPricing::quantity(self::billableChannels($user));
    }

    /**
     * Bring the user's live subscription quantity in step with their channels.
     * Returns the quantity on Stripe afterwards, or null when there was nothing
     * to sync: no live subscription, a flat plan, or a grandfathered flat
     * price (those bill one amount whatever the channel count).
     *
     * @throws ChannelBillingException when Stripe refuses the update (the caller
     *                                 decides whether to retry; the channel is
     *                                 already connected either way)
     */
    public function sync(User $user, string $trigger): ?int
    {
        $plan = $user->plans()
            ->wherePivotIn('status', User::ACTIVE_SUBSCRIPTION_STATUSES)
            ->wherePivotNotNull('stripe_subscription_id')
            ->first();

        if (! $plan) {
            return null;
        }

        $pivot = $plan->pivot;
        if (! $plan->isPerChannel() || $plan->intervalOf($pivot->stripe_price_id) === null) {
            return null; // flat plan, or a grandfathered flat price on a per-channel plan
        }

        $quantity = self::quantityFor($user);
        $context = BillingLog::context($user, $pivot->stripe_subscription_id) + [
            'plan' => $plan->name,
            'from' => (int) $pivot->quantity,
            'to' => $quantity,
            'trigger' => $trigger,
        ];

        if ((int) $pivot->quantity === $quantity) {
            return $quantity;
        }

        try {
            $this->stripe->updateSubscriptionQuantity($pivot->stripe_subscription_id, $quantity);
        } catch (Throwable $e) {
            BillingLog::error('Channel billing: quantity update failed', $context + ['error' => $e->getMessage()]);

            throw new ChannelBillingException("Could not update the subscription quantity: {$e->getMessage()}", 0, $e);
        }

        // By subscription id, never updateExistingPivot: a user can hold
        // several rows of one plan (see StripeWebhookController).
        DB::table('user_plans')
            ->where('stripe_subscription_id', $pivot->stripe_subscription_id)
            ->update(['quantity' => $quantity, 'updated_at' => now()]);

        BillingLog::info('Channel billing: quantity updated', $context);

        return $quantity;
    }

    /**
     * What a subscription costs, for the Billing page and the pre-connect
     * notice: per-channel at the billed quantity, or the flat amount a
     * grandfathered (or retired-plan) subscriber keeps paying.
     *
     * @param  object  $pivot  the user_plans row (an Eloquent pivot or UserPlan)
     * @param  int|null  $inUse  channels in use now (ChannelUsage): what one more adds is worked out from
     *                           these, so the first connect into the one channel every plan bills adds nothing
     * @return array{per_channel: bool, interval: string, quantity: int, amount_cents: int, currency: string, next_channel_delta_cents: int, legacy_amount: ?float}
     */
    public static function describe(Plan $plan, object $pivot, ?int $inUse = null): array
    {
        $interval = $plan->intervalOf($pivot->stripe_price_id);
        $currency = (string) ($plan->currency ?: 'USD');

        if ($plan->isPerChannel() && $interval !== null) {
            $tiers = ChannelPricing::tiers($plan->name, $interval);
            $quantity = ChannelPricing::quantity((int) $pivot->quantity);

            return [
                'per_channel' => true,
                'interval' => $interval,
                'quantity' => $quantity,
                'amount_cents' => ChannelPricing::amount($tiers, $quantity),
                'currency' => $currency,
                'next_channel_delta_cents' => $inUse === null
                    ? ChannelPricing::nextChannelDelta($tiers, $quantity)
                    : ChannelPricing::amount($tiers, ChannelPricing::quantity($inUse + 1)) - ChannelPricing::amount($tiers, ChannelPricing::quantity($inUse)),
                'legacy_amount' => null,
            ];
        }

        // Flat: the price this subscriber was sold, or the plan's own price
        // for a retired flat plan (pro, creator_*). Those were all monthly.
        $amount = $plan->legacyAmountFor($pivot->stripe_price_id) ?? (float) $plan->price;

        return [
            'per_channel' => false,
            'interval' => ChannelPricing::MONTH,
            'quantity' => 1,
            'amount_cents' => (int) round($amount * 100),
            'currency' => $currency,
            'next_channel_delta_cents' => 0,
            'legacy_amount' => $amount,
        ];
    }
}
