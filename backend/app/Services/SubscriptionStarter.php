<?php

namespace App\Services;

use App\Models\Plan;
use App\Models\User;
use App\Services\Billing\ChannelBilling;
use App\Support\AnalyticsAccess;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Starts a Stripe subscription for a user who has just vaulted a card — the
 * one path behind both the SPA (`/api/billing/stripe/subscribe`) and the API
 * host's browser flow (`/register/billing`). Attaches the payment method,
 * creates the subscription on the user's trial terms, records the plan.
 */
class SubscriptionStarter
{
    public function __construct(protected StripeService $stripe) {}

    /**
     * @return array{subscription_id: string, status: string, expires_at: Carbon, price_id: string, plan: ?Plan, quantity: int, interval: ?string}
     *
     * @throws BillingNotConfiguredException when no price can be resolved
     * @throws \Exception from Stripe (e.g. a declined card)
     */
    public function start(User $user, string $paymentMethodId, ?string $priceId, ?string $referralId = null, ?string $businessName = null): array
    {
        // Subscribe to the tier the user actually selected. Only honour a
        // price a plan on sale sells today (its monthly or yearly tiered
        // price; a retired plan's or a legacy flat id never qualifies);
        // otherwise fall back to the configured trial price + default plan.
        $targetPlan = Plan::findByStripePriceId($priceId);
        if (! $targetPlan?->sellsPrice($priceId)) {
            $priceId = config('services.stripe.trial_price_id');
            $targetPlan = Plan::findByStripePriceId($priceId);
            if ($targetPlan && ! $targetPlan->sellsPrice($priceId)) {
                // STRIPE_TRIAL_PRICE_ID still names a flat price of a per-channel plan.
                throw new BillingNotConfiguredException('Billing is not configured.');
            }
        }
        if (! $priceId) {
            throw new BillingNotConfiguredException('Billing is not configured.');
        }

        $this->stripe->attachPaymentMethod($user, $paymentMethodId);

        // "I'm purchasing as a business": remembered on the account (it
        // decides who gets the invoice email) and put on the Stripe customer
        // before the first invoice exists, so the invoice PDF carries it.
        $businessName = trim((string) $businessName);
        if ($businessName !== '') {
            $user->forceFill(['business_name' => $businessName])->save();
            $this->stripe->nameCustomer($user, $businessName);
        }

        // Per-channel pricing: the subscription bills the channels connected so far (min 1).
        $quantity = ChannelBilling::quantityFor($user);

        $subscription = $this->stripe->createSubscription($user, $priceId, $user->subscriptionTrialTerms(), $referralId, $quantity);

        $subscriptionId = $subscription['id'];
        $status = $subscription['status'] ?? 'trialing';
        $currentPeriodEnd = $subscription['current_period_end']
            ?? ($subscription['items']['data'][0]['current_period_end'] ?? null)
            ?? ($subscription['trial_end'] ?? null);
        $expiresAt = $currentPeriodEnd ? Carbon::createFromTimestamp($currentPeriodEnd) : now()->addDays(3);

        $plan = $targetPlan ?? Plan::where('name', Plan::getDefaultPlan())->first();

        DB::transaction(function () use ($user, $plan, $subscriptionId, $priceId, $status, $expiresAt, $quantity) {
            // Deactivate any prior live plan rows.
            $activeIds = $user->plans()
                ->wherePivotIn('status', User::ACTIVE_SUBSCRIPTION_STATUSES)
                ->pluck('plans.id')->toArray();
            if (! empty($activeIds)) {
                $user->plans()->updateExistingPivot($activeIds, ['status' => 'inactive', 'cancelled_at' => now()]);
            }

            if ($plan) {
                $user->plans()->attach($plan->id, [
                    'stripe_subscription_id' => $subscriptionId,
                    'stripe_price_id' => $priceId,
                    'quantity' => $quantity,
                    'status' => $status,
                    'starts_at' => now(),
                    'expires_at' => $expiresAt,
                ]);
            }
        });

        // A plan that includes analytics backfills the imports the user missed
        // on a lower tier (the pivot fires no model events).
        AnalyticsAccess::backfill($user);

        return [
            'subscription_id' => $subscriptionId,
            'status' => $status,
            'expires_at' => $expiresAt,
            'price_id' => $priceId,
            'plan' => $plan,
            'quantity' => $quantity,
            'interval' => $plan?->intervalOf($priceId),
        ];
    }
}
