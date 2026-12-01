<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\BrandReviewLink;
use App\Support\AgencyAccess;
use App\Support\AgencyContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/** Agency admins: the brand's no-login client review link. */
class BrandReviewLinkController extends Controller
{
    public function show(Request $request, int $brand): JsonResponse
    {
        $link = BrandReviewLink::live($this->brand($request, $brand));

        return response()->json(['success' => true, 'data' => $link ? $this->present($link) : null]);
    }

    /** POST {password?} — a new link (the old one stops working). */
    public function store(Request $request, int $brand): JsonResponse
    {
        $brand = $this->brand($request, $brand);
        $data = $request->validate(['password' => ['nullable', 'string', 'min:4', 'max:100']]);

        $link = BrandReviewLink::issue($brand, $data['password'] ?? null);

        Log::channel('agency')->info('Review link created', ['owner_id' => $brand->user_id, 'brand_id' => $brand->id, 'password' => $link->hasPassword()]);

        return response()->json(['success' => true, 'data' => $this->present($link)], 201);
    }

    public function destroy(Request $request, int $brand): JsonResponse
    {
        $brand = $this->brand($request, $brand);
        BrandReviewLink::where('brand_id', $brand->id)->whereNull('revoked_at')->update(['revoked_at' => now()]);

        Log::channel('agency')->info('Review link revoked', ['owner_id' => $brand->user_id, 'brand_id' => $brand->id]);

        return response()->json(['success' => true, 'message' => 'Link turned off']);
    }

    private function brand(Request $request, int $id): Brand
    {
        $owner = AgencyAccess::workspaceOf(AgencyContext::actor($request));

        return Brand::where('user_id', $owner->id)->findOrFail($id);
    }

    private function present(BrandReviewLink $link): array
    {
        return [
            'url' => $link->url(),
            'has_password' => $link->hasPassword(),
            'created_at' => $link->created_at?->toIso8601String(),
            'last_viewed_at' => $link->last_viewed_at?->toIso8601String(),
        ];
    }
}
