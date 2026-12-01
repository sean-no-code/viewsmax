<?php

namespace App\Services;

use App\Models\MediaAsset;
use App\Models\Post;
use App\Models\User;
use App\Support\BrandScope;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

/**
 * The media library. Every upload path records what it stored (record()),
 * filed under the brand being worked in; nothing here changes where files
 * live or how posts reference them.
 */
class MediaLibrary
{
    /** Called by every upload path once the file is stored. Never throws. */
    public static function record(User $owner, string $type, string $disk, string $path, string $url, int $bytes): ?MediaAsset
    {
        try {
            return MediaAsset::create([
                'user_id' => $owner->id,
                'brand_id' => BrandScope::for()->currentBrandId(),
                'type' => $type,
                'disk' => $disk,
                'path' => $path,
                'url' => $url,
                'bytes' => $bytes,
            ]);
        } catch (\Throwable $e) {
            // The upload itself worked; a missing library row must not fail it.
            report($e);

            return null;
        }
    }

    /**
     * Is this file still part of a post that hasn't gone out (draft, in review,
     * approved or scheduled)? Deleting it would break that post.
     */
    public static function inUse(MediaAsset $asset): bool
    {
        // Compared in PHP: posts.media is JSON (escaped slashes, and Postgres
        // can't LIKE a json column), and a user has few unsent posts.
        return Post::where('user_id', $asset->user_id)
            ->where('status', '!=', Post::STATUS_POSTED)
            ->whereNotNull('media')
            ->lazyById(200, 'id')
            ->contains(fn (Post $post) => collect($post->media ?? [])->contains(fn ($m) => ($m['path'] ?? null) === $asset->path));
    }

    public static function delete(MediaAsset $asset): void
    {
        Storage::disk($asset->disk)->delete($asset->path);
        $asset->delete();

        Log::channel('agency')->info('Media deleted', ['user_id' => $asset->user_id, 'media_id' => $asset->id]);
    }
}
