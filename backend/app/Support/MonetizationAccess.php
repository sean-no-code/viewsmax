<?php

namespace App\Support;

use App\Models\User;

/**
 * The one answer to "does this user's plan include Monetization?": offers,
 * tracked links and the click / conversion / revenue statistics on them.
 *
 * Monetization is the Agency tier's feature (decided 2026-10-25; PlanSeeder
 * lists it there). The MCP's offer tools ask this before they run
 * (App\Mcp\Tools\Concerns\RequiresMonetization). The REST API is not gated:
 * the web app decides what it shows.
 *
 * Admins and promotional customers are exempt, matching AnalyticsAccess and
 * UserAccess. Access (UserAccess) is a separate question: a lapsed Agency
 * user has the plan but not the access, and both must say yes.
 */
final class MonetizationAccess
{
    /** Tiers that include Monetization. */
    public const PLANS = ['agency'];

    public static function allows(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        if ($user->isAdmin() || $user->isPromotional()) {
            return true;
        }

        $plan = $user->activePlan();

        return $plan !== null && in_array(strtolower($plan->name), self::PLANS, true);
    }
}
