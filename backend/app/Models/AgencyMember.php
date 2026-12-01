<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * A user who works inside someone else's agency workspace. The workspace is
 * the owner's user (owner_user_id); the member (user_id) acts as the owner on
 * data routes (App\Http\Middleware\AgencyActor), limited to their brands
 * unless they are an agency admin (App\Support\BrandScope).
 */
class AgencyMember extends Model
{
    public const ROLE_ADMIN = 'agency_admin';

    public const ROLE_STAFF = 'agency_staff';

    public const ROLE_CLIENT = 'client';

    public const ROLES = [self::ROLE_ADMIN, self::ROLE_STAFF, self::ROLE_CLIENT];

    protected $fillable = ['owner_user_id', 'user_id', 'role', 'invited_at', 'accepted_at'];

    protected function casts(): array
    {
        return [
            'invited_at' => 'datetime',
            'accepted_at' => 'datetime',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_user_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function brands(): BelongsToMany
    {
        return $this->belongsToMany(Brand::class, 'agency_member_brands')->withTimestamps();
    }

    public function scopeAccepted(Builder $query): Builder
    {
        return $query->whereNotNull('accepted_at');
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isAccepted(): bool
    {
        return $this->accepted_at !== null;
    }
}
