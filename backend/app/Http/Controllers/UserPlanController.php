<?php

namespace App\Http\Controllers;

use App\Models\Plan;
use App\Models\User;
use App\Models\UserEvent;
use App\Services\Billing\BillingEmails;
use App\Services\Billing\ChannelBilling;
use App\Services\Billing\UnpaidTrial;
use App\Support\AnalyticsAccess;
use App\Services\CreditService;
use App\Services\StripeService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class UserPlanController extends Controller
{
    public function getCurrentPlan(Request $request)
    {
        try {
            $user = $request->user();
            $planRow = $user->plans()
                ->wherePivotIn('status', User::ACTIVE_SUBSCRIPTION_STATUSES)
                ->first();

            if (! $planRow) {
                return response()->json([
                    'success' => false,
                    'message' => 'No active plan found',
                ], 404);
            }

            $pivot = $planRow->pivot;

            // Expose Stripe-friendly aliases alongside the legacy fields so the SPA
            // can read either paypal_subscription_id/expires_at or
            // stripe_subscription_id/current_period_end.
            $pivotData = array_merge($pivot->toArray(), [
                'plan_id' => $pivot->stripe_price_id,
                'current_period_end' => $pivot->expires_at
                    ? Carbon::parse($pivot->expires_at)->toIso8601String()
                    : null,
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'plan' => $planRow,
                    'pivot' => $pivotData,
                    // What this subscription costs: per channel at the billed
                    // quantity, or the flat amount a grandfathered subscriber keeps.
                    'billing' => ChannelBilling::describe($planRow, $pivot, count(\App\Services\Billing\ChannelUsage::inUse($user))),
                    // The channels behind it: what a plan change would bill
                    // (connected + posted to this period and since disconnected),
                    // the ones held until renewal, and a legacy plan's cap.
                    'channels' => [
                        'connected' => $user->socialAccounts()->count(),
                        'billable' => ChannelBilling::quantityFor($user),
                        'limit' => \App\Support\ChannelAllowance::limit($user),
                        'held' => array_map(
                            fn (array $held) => \Illuminate\Support\Arr::only($held, ['platform', 'name', 'released_at']),
                            \App\Services\Billing\ChannelUsage::held($user),
                        ),
                    ],
                ],
            ]);
        } catch (\Exception $e) {
            // A 5xx is our bug, not the caller's: report it so it reaches Sentry.
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch current plan',
                'error' => \App\Support\UserSafeError::detail($e),
            ], 500);
        }
    }

    /**
     * Start a new subscription via a Stripe Checkout Session.
     * Frontend redirects the user to the returned URL.
     */
    public function createCheckoutSession(Request $request, StripeService $stripeService)
    {
        $validator = Validator::make($request->all(), [
            'price_id' => 'required|string',
            'success_url' => 'nullable|url',
            'cancel_url' => 'nullable|url',
            // Rewardful affiliate referral UUID, captured client-side.
            'referral' => 'nullable|string|max:64',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        // Only a price a plan on sale sells today: a retired plan's price or a
        // legacy flat id is refused, by any route.
        $targetPlan = Plan::findByStripePriceId($request->input('price_id'));
        if ($targetPlan && ! $targetPlan->sellsPrice($request->input('price_id'))) {
            return response()->json([
                'success' => false,
                'message' => $targetPlan->is_active
                    ? 'That price is no longer available.'
                    : "The {$targetPlan->display_name} plan is no longer available.",
            ], 422);
        }

        try {
            $user = $request->user();
            $session = $stripeService->createCheckoutSession(
                $user,
                $request->input('price_id'),
                $request->input('success_url'),
                $request->input('cancel_url'),
                $request->input('referral'),
                ChannelBilling::quantityFor($user), // the channels connected so far (min 1)
            );

            return response()->json([
                'success' => true,
                'data' => [
                    'session_id' => $session->id,
                    'url' => $session->url,
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Stripe checkout session creation error', [
                'user_id' => $request->user()->id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to create checkout session',
                'error' => \App\Support\UserSafeError::detail($e),
            ], 500);
        }
    }

    /**
     * Confirm a subscription on the backend after Stripe Checkout completes.
     * This is idempotent and complements webhook delivery.
     */
    public function subscribe(Request $request, StripeService $stripeService, CreditService $creditService)
    {
        $validator = Validator::make($request->all(), [
            'stripe_subscription_id' => 'required|string',
            'stripe_price_id' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        Log::info('Subscribe request', ['user_id' => $request->user()?->id, 'stripe_subscription_id' => $request->input('stripe_subscription_id')]);

        try {
            $user = $request->user();
            $subscriptionId = $request->stripe_subscription_id;

            $existing = $user->plans()
                ->wherePivot('stripe_subscription_id', $subscriptionId)
                ->first();

            if ($existing) {
                return response()->json([
                    'success' => true,
                    'message' => 'Subscription already active',
                    'data' => [
                        'plan' => $existing,
                        'user' => $user->load('plans'),
                        'credits_allocated' => $creditService->getSubscriptionCredits($existing),
                    ],
                ]);
            }

            $subDetails = $stripeService->getSubscription($subscriptionId);

            // Only the subscription's own Stripe customer may activate it, and
            // only once across all accounts — otherwise one payment unlocks
            // any number of accounts, and attaching someone else's id would
            // let you cancel their subscription.
            $customerId = $subDetails['customer'] ?? null;
            $customerId = is_array($customerId) ? ($customerId['id'] ?? null) : $customerId;
            $claimedElsewhere = \Illuminate\Support\Facades\DB::table('user_plans')
                ->where('stripe_subscription_id', $subscriptionId)
                ->where('user_id', '!=', $user->id)
                ->exists();
            if (! $customerId || $customerId !== $user->stripe_customer_id || $claimedElsewhere) {
                Log::warning('Subscribe refused: subscription belongs to another customer', [
                    'user_id' => $user->id,
                    'stripe_subscription_id' => $subscriptionId,
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'This subscription does not belong to your account.',
                ], 403);
            }

            $status = $subDetails['status'] ?? null;

            if (! in_array($status, ['active', 'trialing'])) {
                return response()->json([
                    'success' => false,
                    'message' => "Subscription not active (status: {$status})",
                ], 422);
            }

            $hasTrial = $stripeService->subscriptionHasTrial($subDetails);
            $latestInvoiceId = $subDetails['latest_invoice']['id'] ?? null;
            $amountPaid = (float) ($subDetails['latest_invoice']['amount_paid'] ?? 0);

            if ($hasTrial && $amountPaid === 0.0) {
                $uniqueId = 'ACTIVATION_'.$subscriptionId;
                $actionType = 'trial_start';
            } elseif ($latestInvoiceId && $amountPaid > 0) {
                $uniqueId = $latestInvoiceId;
                $actionType = 'subscription_credit';
            } else {
                return response()->json([
                    'success' => true,
                    'message' => 'Payment is being processed. Please check back in 1 minute.',
                    'processing' => true,
                ], 202);
            }

            $priceId = $request->stripe_price_id ?? ($subDetails['items']['data'][0]['price']['id'] ?? null);
            $quantity = (int) ($subDetails['items']['data'][0]['quantity'] ?? 1);
            // The plan is the one the price belongs to (a yearly or legacy id
            // included); the default plan only when the price is unknown here.
            $plan = Plan::findByStripePriceId($priceId) ?? Plan::where('name', Plan::getDefaultPlan())->first();

            DB::transaction(function () use ($user, $plan, $subscriptionId, $priceId, $quantity, $subDetails, $status) {
                $activeIds = $user->plans()
                    ->wherePivotIn('status', User::ACTIVE_SUBSCRIPTION_STATUSES)
                    ->pluck('plans.id')->toArray();
                if (! empty($activeIds)) {
                    $user->plans()->updateExistingPivot($activeIds, ['status' => 'inactive', 'cancelled_at' => now()]);
                }

                $nextBilling = $subDetails['current_period_end']
                    ?? $subDetails['items']['data'][0]['current_period_end']
                    ?? $subDetails['trial_end']
                    ?? null;

                $expiresAt = $nextBilling
                    ? Carbon::createFromTimestamp($nextBilling)
                    : ($plan->billing_cycle === 'yearly' ? now()->addYear() : now()->addMonth());

                $user->plans()->attach($plan->id, [
                    'stripe_subscription_id' => $subscriptionId,
                    'stripe_price_id' => $priceId,
                    'quantity' => max(1, $quantity),
                    // Honour the real Stripe status so a trial stays 'trialing'.
                    'status' => in_array($status, ['active', 'trialing'], true) ? $status : 'active',
                    'starts_at' => now(),
                    'expires_at' => $expiresAt,
                ]);
            });

            // A plan that includes analytics backfills the imports the user
            // missed on a lower tier (the pivot fires no model events).
            AnalyticsAccess::backfill($user);

            $credits = $creditService->getSubscriptionCredits($plan, $hasTrial);
            $creditService->allocateOrResetCredits($user, $credits, $uniqueId, $subscriptionId, $actionType);

            return response()->json([
                'success' => true,
                'message' => 'Successfully subscribed to plan',
                'data' => [
                    'plan' => $plan,
                    'plan_id' => $plan->id,
                    'user' => $user->load('plans'),
                    'credits_allocated' => $credits,
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Subscription error', [
                'user_id' => $request->user()->id,
                'stripe_subscription_id' => $request->stripe_subscription_id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to subscribe to plan',
                'error' => \App\Support\UserSafeError::detail($e),
            ], 500);
        }
    }

    /**
     * Upgrade or downgrade the user's current subscription to a new price.
     * Stripe handles proration; webhook customer.subscription.updated syncs the pivot.
     */
    public function changePlan(Request $request, StripeService $stripeService)
    {
        $validator = Validator::make($request->all(), [
            'price_id' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $user = $request->user();
            // A subscription on its free trial has status 'trialing', not
            // 'active' — accept both so up/downgrades work during the trial.
            $activePlan = $user->plans()
                ->wherePivotIn('status', User::ACTIVE_SUBSCRIPTION_STATUSES)
                ->first();
            $subscriptionId = $activePlan?->pivot?->stripe_subscription_id;

            if (! $subscriptionId) {
                return response()->json([
                    'success' => false,
                    'message' => 'No active Stripe subscription to update',
                ], 404);
            }

            // Block a downgrade that would leave the user over the target plan's
            // offer cap. They must delete offers down to the new limit first.
            $targetPlan = Plan::findByStripePriceId($request->price_id);

            // A retired plan (Pro, the legacy creator_* tiers) keeps its
            // subscribers but takes no new ones, by any route; nor is a plan's
            // old flat price sold again (a grandfathered subscriber moving to
            // per-channel pricing picks the monthly or yearly tiered price).
            if ($targetPlan && ! $targetPlan->sellsPrice($request->price_id)) {
                return response()->json([
                    'success' => false,
                    'message' => $targetPlan->is_active
                        ? 'That price is no longer available.'
                        : "The {$targetPlan->display_name} plan is no longer available.",
                ], 422);
            }

            if ($targetPlan && $targetPlan->max_offers !== null) {
                $activeOffers = $user->offers()->count();
                if ($activeOffers > $targetPlan->max_offers) {
                    return response()->json([
                        'success' => false,
                        'message' => "The {$targetPlan->display_name} plan allows {$targetPlan->max_offers} offer(s), "
                            . "but you have {$activeOffers}. Please delete offers down to {$targetPlan->max_offers} "
                            . 'before downgrading.',
                    ], 422);
                }
            }

            // A per-channel price bills the channels connected right now; this
            // is also how a grandfathered flat subscriber moves onto it.
            $quantity = $targetPlan?->isPerChannel() ? ChannelBilling::quantityFor($user) : null;

            $result = $stripeService->changeSubscriptionPrice($subscriptionId, $request->price_id, $quantity);

            // Reflect the change locally right away so plan limits (e.g. the offer
            // cap) apply immediately — don't make the user wait on the webhook.
            // Repoint the active subscription row at the target plan and the
            // price actually chosen (monthly or yearly).
            if ($targetPlan) {
                DB::table('user_plans')
                    ->where('user_id', $user->id)
                    ->where('stripe_subscription_id', $subscriptionId)
                    ->whereIn('status', User::ACTIVE_SUBSCRIPTION_STATUSES)
                    ->update(array_filter([
                        'plan_id' => $targetPlan->id,
                        'stripe_price_id' => $request->price_id,
                        'quantity' => $quantity,
                        'updated_at' => now(),
                    ], fn ($v) => $v !== null));

            // A plan that includes analytics backfills the imports the user
            // missed on a lower tier (the pivot fires no model events).
            AnalyticsAccess::backfill($user);
            }

            return response()->json([
                'success' => true,
                'message' => 'Plan change requested. Stripe will finalize via webhook.',
                'data' => [
                    'subscription_id' => $subscriptionId,
                    'new_price_id' => $request->price_id,
                    'status' => $result['status'] ?? null,
                    'quantity' => $quantity,
                    'interval' => $targetPlan?->intervalOf($request->price_id),
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Plan change error', [
                'user_id' => $request->user()->id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to change plan',
                'error' => \App\Support\UserSafeError::detail($e),
            ], 500);
        }
    }

    /**
     * Cancel a subscription with Stripe (graceful: cancel at period end by
     * default; a past_due one, or `immediately`, ends now and has its open
     * invoices voided). Emails a confirmation with Stripe's access end date.
     */
    public function cancelSubscriptionViaStripe(Request $request, BillingEmails $billingEmails, string $subscriptionId)
    {
        Log::info('Cancel subscription via Stripe request', ['user_id' => $request->user()?->id, 'subscription_id' => $request->route('subscriptionId')]);

        $validator = Validator::make($request->all(), [
            // Both optional here: the SPA requires a reason, but a bundle cached from
            // before the reason step sends none, and cancelling must never be blocked.
            'feedback' => ['nullable', Rule::in(StripeService::CANCELLATION_FEEDBACK)],
            'reason' => 'nullable|string|max:1000',
            'immediately' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            $user = $request->user();
            $reason = $request->input('reason');
            $feedback = $request->input('feedback');
            $immediately = (bool) $request->input('immediately', false);

            // past_due too: otherwise a customer whose card failed cannot stop
            // Stripe retrying it from the app.
            $userPlan = $user->plans()
                ->wherePivot('stripe_subscription_id', $subscriptionId)
                ->wherePivotIn('status', [...User::ACTIVE_SUBSCRIPTION_STATUSES, 'past_due'])
                ->first();

            if (! $userPlan) {
                return response()->json([
                    'success' => false,
                    'message' => 'Subscription not found or already cancelled',
                ], 404);
            }

            $isPastDue = $userPlan->pivot->status === 'past_due';
            // Nothing has been charged yet (the row turns `active` on its first
            // paid invoice): see UnpaidTrial.
            $isUnpaidTrial = $userPlan->pivot->status === 'trialing';

            if ($userPlan->pivot->cancelled_at && ! $isPastDue) {
                return response()->json([
                    'success' => false,
                    'message' => 'Subscription is already cancelled',
                ], 422);
            }

            // A past-due subscription has no paid period left to run out, and an
            // unpaid trial never had one, so both end now rather than at period end.
            $immediately = $immediately || $isPastDue || $isUnpaidTrial;

            $stripeService = app(StripeService::class);
            $cancelled = $stripeService->cancelSubscription($subscriptionId, $reason, $immediately, $feedback);

            // Ended now: its open invoices are for a period we will not serve.
            // Never throws (the customer.subscription.deleted webhook also voids).
            if ($immediately) {
                $stripeService->voidOpenInvoices($subscriptionId);
            }

            if ($isUnpaidTrial) {
                // Closes the row and the free window the trial ran on: access ends here.
                UnpaidTrial::close($user, $subscriptionId);
            } else {
                $user->plans()->updateExistingPivot($userPlan->id, array_filter([
                    'cancelled_at' => now(),
                    'status' => $isPastDue ? 'expired' : null,
                ]));
            }

            UserEvent::record($user, UserEvent::SUBSCRIPTION_CANCELLED, [
                'feedback' => $feedback,
                'comment' => $reason,
                'plan' => $userPlan->name,
                'stripe_subscription_id' => $subscriptionId,
            ]);

            // Confirmation with Stripe's access end date. Never throws.
            $billingEmails->subscriptionCancelled(
                $user,
                $userPlan->display_name ?: $userPlan->name,
                $subscriptionId,
                $cancelled,
                $userPlan->pivot->expires_at ? Carbon::parse($userPlan->pivot->expires_at) : null,
            );

            return response()->json([
                'success' => true,
                'message' => 'Subscription cancelled successfully',
            ]);

        } catch (\Exception $e) {
            // A 5xx is our bug, not the caller's: report it so it reaches Sentry.
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to cancel subscription',
                'error' => \App\Support\UserSafeError::detail($e),
            ], 500);
        }
    }

    public function getHistory(Request $request)
    {
        try {
            $user = $request->user();
            $plans = $user->plans()->withPivot(['status', 'starts_at', 'expires_at', 'cancelled_at'])->get();

            return response()->json([
                'success' => true,
                'data' => $plans,
            ]);
        } catch (\Exception $e) {
            // A 5xx is our bug, not the caller's: report it so it reaches Sentry.
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch plan history',
                'error' => \App\Support\UserSafeError::detail($e),
            ], 500);
        }
    }
}
