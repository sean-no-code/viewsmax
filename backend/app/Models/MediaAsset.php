<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One uploaded image or video in the media library (see the create migration). */
class MediaAsset extends Model
{
    protected $fillable = ['user_id', 'brand_id', 'type', 'disk', 'path', 'url', 'bytes'];

    protected function casts(): array
    {
        return ['bytes' => 'integer'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'url' => $this->url,
            'path' => $this->path,
            'bytes' => $this->bytes,
            'brand_id' => $this->brand_id,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
