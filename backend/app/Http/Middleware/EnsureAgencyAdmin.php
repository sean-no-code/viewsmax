<?php

namespace App\Http\Middleware;

use App\Models\AgencyMember;
use App\Support\AgencyContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Agency management (members, branding, reports, review links): the owner of a
 * live agency or one of its agency admins. Everyone else, solo customers
 * included, gets a 403.
 */
class EnsureAgencyAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        if (AgencyContext::role($request) !== AgencyMember::ROLE_ADMIN) {
            return response()->json([
                'success' => false,
                'code' => 'agency_admin_only',
                'message' => 'Only an agency admin can do this.',
            ], 403);
        }

        return $next($request);
    }
}
