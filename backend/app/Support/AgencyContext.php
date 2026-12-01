<?php

namespace App\Support;

use App\Models\AgencyMember;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Who is really making this request, when an agency member's data request
 * runs as the agency owner (App\Http\Middleware\AgencyActor swaps
 * Auth::user() to the owner so every owner-scoped query works unchanged).
 * Use actor() wherever the person matters — comment authors, assignments,
 * permissions — and Auth::user() for whose data it is.
 */
final class AgencyContext
{
    public const ACTOR = 'agency_actor';

    public const ROLE = 'agency_role';

    /** The person signed in: the member when acting as their agency, else the user. */
    public static function actor(?Request $request = null): ?User
    {
        $request ??= request();

        return $request->attributes->get(self::ACTOR) ?? Auth::user();
    }

    /**
     * The actor's agency role: set by the middleware for a member, worked out
     * from the plan for an owner (agency_admin while it is live), null outside
     * an agency.
     */
    public static function role(?Request $request = null): ?string
    {
        $request ??= request();

        if ($request->attributes->has(self::ROLE)) {
            return $request->attributes->get(self::ROLE);
        }

        $actor = self::actor($request);

        return $actor ? AgencyAccess::roleOf($actor) : null;
    }

    /** Is the request made by a member acting as their agency (not the owner)? */
    public static function isMember(?Request $request = null): bool
    {
        return ($request ?? request())->attributes->has(self::ACTOR);
    }

    /**
     * May the actor do admin things? True for an agency admin, and for anyone
     * outside an agency (a solo customer administers their own account).
     */
    public static function isAdmin(?Request $request = null): bool
    {
        $role = self::role($request);

        return $role === null || $role === AgencyMember::ROLE_ADMIN;
    }
}
