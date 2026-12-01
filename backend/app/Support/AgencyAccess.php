<?php

namespace App\Support;

use App\Models\AgencyMember;
use App\Models\Brand;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\Log;

/**
 * The one answer to "is this an agency, and who is who in it?".
 *
 * The workspace is the owner's user: the customer whose live plan (active or
 * trialing) is `agency`. Everything the agency works on stays keyed to that
 * user, and members act as the owner on data routes
 * (App\Http\Middleware\AgencyActor). Two facts, kept apart:
 *
 *  - live     read from the owner's plan every time, so a lapsed agency locks
 *             its members out the moment the plan ends (a cancel runs to the
 *             end of the paid period, like every other entitlement)
 *  - role     the owner is always an agency admin; a member's role is
 *             agency_members.role (agency_admin | agency_staff | client)
 *
 * The owner also holds the `agency_admin` row in user_roles while the plan is
 * live, so roles in the API payload and `role:` middleware can see it. The
 * user_plans pivot fires no model events, so every path that writes it calls
 * sync() (pinned by AgencyAccessSyncTest), and subscriptions:process-expired
 * reconciles once a day in case one was missed.
 */
final class AgencyAccess
{
    public const ROLE = 'agency_admin';

    public const PLAN = 'agency';

    /** Is this user's agency plan live (active or trialing)? */
    public static function isLive(User $owner): bool
    {
        return $owner->plans()
            ->wherePivotIn('status', User::ACTIVE_SUBSCRIPTION_STATUSES)
            ->where('plans.name', self::PLAN)
            ->exists();
    }

    /**
     * Give the owner the agency_admin role while their agency plan is live and
     * take it away when it isn't. Safe to call from any plan write: a no-op
     * when the role already matches the plan.
     */
    public static function sync(User $user): void
    {
        $live = self::isLive($user);
        $has = $user->roles()->where('name', self::ROLE)->exists();

        if ($live === $has) {
            return;
        }

        $role = Role::firstOrCreate(['name' => self::ROLE], ['display_name' => 'Agency admin']);

        if ($live) {
            $user->roles()->syncWithoutDetaching([$role->id]);
        } else {
            $user->roles()->detach($role->id);
        }

        Log::channel('agency')->info($live ? 'Agency admin role granted' : 'Agency admin role removed', [
            'user_id' => $user->id,
            'plan' => $user->activePlan()?->name,
        ]);
    }

    /**
     * Put every role holder right in one pass: a sync() a plan write missed is
     * caught within a day. Returns how many users changed.
     */
    public static function reconcile(): int
    {
        $changed = 0;

        $candidates = User::query()
            ->where(fn ($q) => $q
                ->whereHas('roles', fn ($r) => $r->where('name', self::ROLE))
                ->orWhereHas('plans', fn ($p) => $p->where('plans.name', self::PLAN)
                    ->whereIn('user_plans.status', User::ACTIVE_SUBSCRIPTION_STATUSES)))
            ->get();

        foreach ($candidates as $user) {
            $before = $user->roles()->where('name', self::ROLE)->exists();
            self::sync($user);
            $changed += (int) ($before !== $user->roles()->where('name', self::ROLE)->exists());
        }

        return $changed;
    }

    /**
     * The accepted membership through which this user works in a live agency,
     * or null (not a member, invite not accepted, or the agency has lapsed).
     */
    public static function membership(User $user): ?AgencyMember
    {
        $membership = $user->agencyMembership;

        if (! $membership || ! $membership->isAccepted() || ! $membership->owner) {
            return null;
        }

        return $membership;
    }

    /**
     * This user's role in an agency: the owner of a live agency is an admin, an
     * accepted member of a live agency has their membership role, anyone else
     * has none.
     */
    public static function roleOf(User $user): ?string
    {
        if ($membership = self::membership($user)) {
            return self::isLive($membership->owner) ? $membership->role : null;
        }

        return self::isLive($user) ? AgencyMember::ROLE_ADMIN : null;
    }

    /** What the agency is called in emails, reports and on the review page. */
    public static function displayName(User $owner): string
    {
        return $owner->agencyBranding?->agency_name ?: ($owner->name ?: 'Your agency');
    }

    /** The workspace this user works in: their agency's owner, or themselves. */
    public static function workspaceOf(User $user): User
    {
        return self::membership($user)?->owner ?? $user;
    }

    /**
     * The `agency` object in User::apiPayload(): null outside an agency, else
     * who they are in it and which brands they may switch between (every brand
     * for an admin, the assigned ones for staff and clients).
     */
    public static function payload(User $user): ?array
    {
        $role = self::roleOf($user);

        if ($role === null) {
            return null;
        }

        $membership = self::membership($user);
        $owner = $membership?->owner ?? $user;

        $brands = $role === AgencyMember::ROLE_ADMIN
            ? Brand::where('user_id', $owner->id)->orderBy('name')->get(['id', 'name'])
            : $membership->brands()->orderBy('name')->get(['brands.id', 'brands.name']);

        return [
            'role' => $role,
            'owner_id' => $owner->id,
            'owner_name' => self::displayName($owner),
            'is_owner' => $membership === null,
            'brands' => $brands->map(fn (Brand $b) => ['id' => $b->id, 'name' => $b->name])->values()->all(),
        ];
    }
}
