<?php

namespace App\Http\Middleware;

use App\Models\AgencyMember;
use App\Support\AgencyAccess;
use App\Support\AgencyContext;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

/**
 * Agency members work in their agency owner's workspace. On the data routes
 * below this re-authenticates the request as the owner (Auth::setUser, as
 * McpAuth does), so every existing `Auth::user()->posts()` scope, delegate and
 * limit works unchanged; the member is kept as the request's actor
 * (App\Support\AgencyContext). Brand limits are a separate layer
 * (App\Support\BrandScope).
 *
 *  - a user who is not an accepted member     untouched
 *  - the agency's plan has lapsed              403 agency_inactive
 *  - SELF_PATTERNS                             runs as the member (their own
 *                                              profile, session and settings)
 *  - MEMBER_PATTERNS                           runs as the owner
 *  - ADMIN_ONLY (connect / disconnect accounts, change brands)  agency admins
 *    only, as the owner
 *  - anything else (billing, plans, API keys, data deletion, outliers and the
 *    AI tools that spend the owner's credits)  403
 *
 * Sits right after api.auth, before access.active, so the access check sees
 * the owner on data routes (UserAccess::denial delegates on self routes).
 */
class AgencyActor
{
    public const SELF_PATTERNS = [
        'api/profile',
        'api/logout',
        'api/refresh',
        'api/user',
        'api/user/settings',
        'api/agency', 'api/agency/*',
    ];

    public const MEMBER_PATTERNS = [
        'api/posts', 'api/posts/*',
        'api/media', 'api/media/*',
        'api/social/platforms',
        'api/social/accounts', 'api/social/accounts/*',
        'api/social/posts', 'api/social/posts/*',
        'api/social/x/posts', 'api/social/x/users/search',
        'api/connections', 'api/connections/*',
        'api/channels', 'api/channels/*',
        'api/analytics/*',
        'api/tracking-events', 'api/tracking-events/*',
        'api/tracking-links', 'api/tracking-links/*',
        'api/goal-types',
        'api/brands', 'api/brands/*',
        'api/boosts/*',
        'api/contents', 'api/contents/*',
        // Connecting accounts (ADMIN_ONLY below narrows these to admins).
        'api/social/*/auth-url', 'api/social/*/connect', 'api/social/*/exchange',
        'api/social/telegram/connect-code',
        'api/auth/youtube/*', 'api/auth/*/exchange',
    ];

    /**
     * [methods (null = any), pattern] a staff member or client may not call:
     * connecting and disconnecting the agency's accounts, and changing brands.
     */
    public const ADMIN_ONLY = [
        [null, 'api/social/*/auth-url'],
        [null, 'api/social/*/connect'],
        [null, 'api/social/*/exchange'],
        [null, 'api/social/telegram/connect-code'],
        [null, 'api/auth/youtube/*'],
        [null, 'api/auth/*/exchange'],
        [['DELETE'], 'api/social/accounts/*'],
        [['DELETE'], 'api/connections/*'],
        [['DELETE'], 'api/channels/*'],
        [['POST', 'PUT', 'PATCH', 'DELETE'], 'api/brands'],
        [['POST', 'PUT', 'PATCH', 'DELETE'], 'api/brands/*'],
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $member = $request->user();
        $membership = $member ? AgencyAccess::membership($member) : null;

        if (! $membership) {
            return $next($request);
        }

        $owner = $membership->owner;

        if (! AgencyAccess::isLive($owner)) {
            return $this->refuse($request, 'agency_inactive', 'Your agency’s ViewsMax plan has ended. Ask your agency to reactivate it.');
        }

        if ($request->is(...self::SELF_PATTERNS)) {
            return $next($request);
        }

        if (! $request->is(...self::MEMBER_PATTERNS)) {
            return $this->refuse($request, 'agency_forbidden', 'This part of ViewsMax is managed by your agency’s owner.');
        }

        if (! $membership->isAdmin() && $this->adminOnly($request)) {
            return $this->refuse($request, 'agency_admin_only', 'Only an agency admin can do this.');
        }

        $request->attributes->set(AgencyContext::ACTOR, $member);
        $request->attributes->set(AgencyContext::ROLE, $membership->role);
        Auth::setUser($owner);
        $request->setUserResolver(fn () => $owner);

        return $next($request);
    }

    private function adminOnly(Request $request): bool
    {
        foreach (self::ADMIN_ONLY as [$methods, $pattern]) {
            if ($request->is($pattern) && ($methods === null || in_array($request->getMethod(), $methods, true))) {
                return true;
            }
        }

        return false;
    }

    private function refuse(Request $request, string $code, string $message): Response
    {
        Log::channel('agency')->info('Member request refused', [
            'code' => $code,
            'user_id' => $request->user()?->id,
            'method' => $request->getMethod(),
            'path' => $request->path(),
        ]);

        return response()->json(['success' => false, 'code' => $code, 'message' => $message], 403);
    }
}
