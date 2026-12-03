<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SocialPostTarget extends Model
{
    public const STATUS_PENDING = 'pending';
    public const STATUS_PUBLISHING = 'publishing';
    public const STATUS_PUBLISHED = 'published';
    public const STATUS_FAILED = 'failed';
    public const STATUS_SKIPPED = 'skipped';

    protected $fillable = [
        'social_post_id',
        'social_account_id',
        'platform',
        'status',
        'remote_post_id',
        'remote_post_url',
        'error',
        'response',
        'published_at',
    ];

    protected $casts = [
        'response' => 'array',
        'published_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        // The legacy store's publish transition: a channel posted to stays
        // billed until renewal (App\Services\Billing\ChannelUsage).
        static::updated(function (SocialPostTarget $target) {
            if ($target->status === self::STATUS_PUBLISHED && $target->wasChanged('status')) {
                \App\Services\Billing\ChannelUsage::recordPublication($target->social_account_id, $target->published_at);
            }
        });
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(SocialPost::class, 'social_post_id');
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(SocialAccount::class, 'social_account_id');
    }
}
