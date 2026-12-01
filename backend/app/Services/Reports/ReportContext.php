<?php

namespace App\Services\Reports;

use App\Models\User;
use App\Support\BrandScope;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Runs an analytics page's own endpoint for a report, so a report shows
 * exactly what the page shows: the code is the page's, not a copy. Inside the
 * callback the signed-in user is the agency owner and the request carries the
 * report's brand scope and query (from/to); both are restored afterwards, so
 * this is safe from a queued job and from an HTTP request alike.
 */
final class ReportContext
{
    /**
     * @template T
     *
     * @param  callable(Request): T  $fn
     * @return T
     */
    public static function run(User $owner, ?int $brandId, array $query, callable $fn): mixed
    {
        $previousRequest = app('request');
        $previousUser = Auth::hasUser() ? Auth::user() : null;

        $request = Request::create('/reports', 'GET', $query);
        $request->setUserResolver(fn () => $owner);
        BrandScope::bind($request, BrandScope::forBrand($owner, $brandId));

        app()->instance('request', $request);
        Auth::setUser($owner);

        try {
            return $fn($request);
        } finally {
            app()->instance('request', $previousRequest);
            $previousUser ? Auth::setUser($previousUser) : Auth::forgetUser();
        }
    }

    /** The `data` of a page endpoint's JSON response. */
    public static function data(mixed $response): array
    {
        $payload = $response instanceof \Illuminate\Http\JsonResponse ? $response->getData(true) : (array) $response;

        return (array) ($payload['data'] ?? []);
    }
}
