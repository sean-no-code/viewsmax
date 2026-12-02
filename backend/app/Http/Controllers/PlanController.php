<?php

namespace App\Http\Controllers;

use App\Models\Plan;

/**
 * @group Plans
 */
class PlanController extends Controller
{
    /**
     * Display a listing of plans.
     */
    public function index()
    {
        try {
            $plans = Plan::active()->get();

            return response()->json([
                'success' => true,
                'data' => $plans
            ]);
        } catch (\Exception $e) {
            // A 5xx is our bug, not the caller's: report it so it reaches Sentry.
            report($e);
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch plans',
                'error' => \App\Support\UserSafeError::detail($e)
            ], 500);
        }
    }

    /**
     * The plans on sale, for anyone (no sign-in). The frontend build bakes
     * these prices into pricing.md, llms.txt and the landing page, so they
     * follow the plans table (kept in step with Stripe by
     * plans:sync-stripe-prices). Only what a visitor may see: no Stripe ids.
     * NULL limit = unlimited.
     */
    public function publicIndex()
    {
        $plans = Plan::active()->orderBy('price')->orderBy('id')->get()->map(fn (Plan $plan) => [
            'name' => $plan->name,
            'display_name' => $plan->display_name,
            'description' => $plan->description,
            // 29, not "29.00": whole prices stay whole, cents are kept.
            'price' => fmod((float) $plan->price, 1.0) === 0.0 ? (int) $plan->price : (float) $plan->price,
            'currency' => $plan->currency,
            'billing_cycle' => $plan->billing_cycle,
            'max_channels' => $plan->max_channels,
            'max_offers' => $plan->max_offers,
            'max_posts_per_month' => $plan->max_posts_per_month,
        ]);

        return response()->json(['success' => true, 'data' => $plans]);
    }

    /**
     * Display the specified plan.
     */
    public function show($id)
    {
        try {
            $plan = Plan::findOrFail($id);

            return response()->json([
                'success' => true,
                'data' => $plan
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Plan not found',
                'error' => \App\Support\UserSafeError::detail($e)
            ], 404);
        }
    }
}
