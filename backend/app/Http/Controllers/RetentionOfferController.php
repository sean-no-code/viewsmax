<?php

namespace App\Http\Controllers;

use App\Models\Plan;
use App\Models\User;
use App\Models\UserEvent;
use App\Services\Billing\RetentionCoupon;
use App\Services\Billing\RetentionOffer;
use App\Services\StripeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Throwable;

/**
 * The stay-instead-of-cancelling offer (App\Services\Billing\RetentionOffer).
 * The cancel dialog asks `show` once the reason is picked and, when there is
 * an offer, puts it between the reason and the final cancel; `accept` applies
 * it. A cancel after a shown offer needs nothing extra: the cancel endpoint
 * runs as before. Logs to storage/logs/retention.log.
 */
class RetentionOfferController extends Controller
{
    /** GET /subscriptions/{id}/retention-offer?feedback=… → data.offer, or null with data.reason. */
    public function show(Request $request, string $subscriptionId): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'feedback' => ['nullable', Rule::in(StripeService::CANCELLATION_FEEDBACK)],
        ]);
        if ($validator->fails()) {
            return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $validator->errors()], 422);
        }

        $user = $request->user();
        $feedback = $request->input('feedback');
        $userPlan = $this->subscription($user, $subscriptionId);
        if (! $userPlan) {
            return response()->json(['success' => false, 'message' => 'Subscription not found'], 404);
        }

        $refusal = RetentionOffer::refusal($user, $userPlan, $feedback);
        $offer = $refusal ? null : RetentionOffer::describe($userPlan);

        Log::channel('retention')->info($offer ? 'Retention offer shown' : 'Retention offer not made', [
            'user_id' => $user->id,
            'subscription_id' => $subscriptionId,
            'plan' => $userPlan->name,
            'feedback' => $feedback,
            'reason' => $refusal,
        ]);

        if ($offer) {
            UserEvent::record($user, UserEvent::RETENTION_OFFER_SHOWN, [
                'feedback' => $feedback,
                'plan' => $userPlan->name,
                'stripe_subscription_id' => $subscriptionId,
            ]);
        }

        return response()->json(['success' => true, 'data' => ['offer' => $offer, 'reason' => $refusal]]);
    }

    /** POST /subscriptions/{id}/retention-offer/accept {feedback} → the discount is on the subscription. */
    public function accept(Request $request, RetentionCoupon $coupon, string $subscriptionId): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'feedback' => ['nullable', Rule::in(StripeService::CANCELLATION_FEEDBACK)],
        ]);
        if ($validator->fails()) {
            return response()->json(['success' => false, 'message' => 'Validation failed', 'errors' => $validator->errors()], 422);
        }

        $user = $request->user();
        $feedback = $request->input('feedback');
        $userPlan = $this->subscription($user, $subscriptionId);
        if (! $userPlan) {
            return response()->json(['success' => false, 'message' => 'Subscription not found'], 404);
        }

        if ($refusal = RetentionOffer::refusal($user, $userPlan, $feedback)) {
            Log::channel('retention')->warning('Retention offer accept refused', [
                'user_id' => $user->id,
                'subscription_id' => $subscriptionId,
                'feedback' => $feedback,
                'reason' => $refusal,
            ]);

            return response()->json(['success' => false, 'message' => 'This offer is not available', 'reason' => $refusal], 422);
        }

        try {
            $applied = $coupon->apply($subscriptionId);
        } catch (Throwable $e) {
            report($e);
            Log::channel('retention')->error('Retention offer failed to apply', [
                'user_id' => $user->id,
                'subscription_id' => $subscriptionId,
                'error' => $e->getMessage(),
            ]);

            return response()->json(['success' => false, 'message' => 'Could not apply the discount. Please try again.'], 500);
        }

        $user->retention_offer_accepted_at = now();
        $user->save();

        $offer = RetentionOffer::describe($userPlan);
        $endsAt = $applied['ends_at']?->toIso8601String();

        UserEvent::record($user, UserEvent::RETENTION_OFFER_ACCEPTED, [
            'feedback' => $feedback,
            'plan' => $userPlan->name,
            'stripe_subscription_id' => $subscriptionId,
            'percent_off' => $offer['percent_off'],
            'months' => $offer['months'],
            'ends_at' => $endsAt,
        ]);

        Log::channel('retention')->info('Retention offer accepted', [
            'user_id' => $user->id,
            'subscription_id' => $subscriptionId,
            'plan' => $userPlan->name,
            'feedback' => $feedback,
            'ends_at' => $endsAt,
        ]);

        return response()->json([
            'success' => true,
            'message' => sprintf('%d%% off applied to your next %d invoices', $offer['percent_off'], $offer['months']),
            'data' => ['offer' => $offer, 'ends_at' => $endsAt],
        ]);
    }

    /** The user's live or past-due plan row for this subscription, pivot loaded; null when it is not theirs. */
    private function subscription(User $user, string $subscriptionId): ?Plan
    {
        return $user->plans()
            ->wherePivot('stripe_subscription_id', $subscriptionId)
            ->wherePivotIn('status', [...User::ACTIVE_SUBSCRIPTION_STATUSES, 'past_due'])
            ->first();
    }
}
