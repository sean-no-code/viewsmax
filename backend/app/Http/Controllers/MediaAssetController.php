<?php

namespace App\Http\Controllers;

use App\Models\MediaAsset;
use App\Services\MediaLibrary;
use App\Support\BrandScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * The media library page and the composer's "From library" picker: uploads
 * of the workspace, narrowed to the brand scope. Media filed under no brand
 * shows under "All brands" only.
 */
class MediaAssetController extends Controller
{
    /** GET /api/media?type=image|video&page=&per_page= (newest first). */
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['nullable', Rule::in(['image', 'video'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = $this->assets()
            ->when($data['type'] ?? null, fn ($q, $type) => $q->where('type', $type))
            ->latest('id')
            ->paginate($data['per_page'] ?? 48);

        return response()->json([
            'success' => true,
            'data' => collect($page->items())->map->toApiArray()->values(),
            'meta' => ['total' => $page->total(), 'page' => $page->currentPage(), 'last_page' => $page->lastPage()],
        ]);
    }

    /** PATCH /api/media/{id} {brand_id} — file it under another brand (null = none). */
    public function update(Request $request, int $id): JsonResponse
    {
        $asset = $this->assets()->findOrFail($id);
        $data = $request->validate([
            'brand_id' => ['present', 'nullable', 'integer', Rule::exists('brands', 'id')->where('user_id', Auth::id())],
        ]);

        $scope = BrandScope::for($request);
        if ($scope->restricted() && ! in_array($data['brand_id'], $scope->brandIds(), true)) {
            throw ValidationException::withMessages(['brand_id' => 'Pick one of the brands you work on.']);
        }

        $asset->update(['brand_id' => $data['brand_id']]);

        return response()->json(['success' => true, 'data' => $asset->toApiArray()]);
    }

    public function destroy(int $id): JsonResponse
    {
        $asset = $this->assets()->findOrFail($id);

        if (MediaLibrary::inUse($asset)) {
            return response()->json([
                'success' => false,
                'message' => 'A post that hasn’t gone out yet uses this file. Remove it from the post first.',
            ], 422);
        }

        MediaLibrary::delete($asset);

        return response()->json(['success' => true, 'message' => 'Deleted']);
    }

    private function assets(): Builder
    {
        $scope = BrandScope::for();

        return MediaAsset::where('user_id', Auth::id())
            ->when($scope->restricted(), fn ($q) => $q->whereIn('brand_id', $scope->brandIds()));
    }
}
