<?php

namespace App\Services;

use App\Mail\AgencyInviteMail;
use App\Models\AgencyMember;
use App\Models\User;
use App\Support\AgencyAccess;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Adding people to an agency. An invite creates (or reuses) the person's user,
 * links it to the agency with one role and its brands, and emails a
 * set-password link: the password-reset token, good for INVITE_DAYS while the
 * invite is pending (User::verifyPasswordResetToken). Setting the password
 * accepts the invite (accept()), which also verifies the address and skips
 * onboarding: the agency owner pays and connects, not the member.
 */
class AgencyInvites
{
    public const INVITE_DAYS = 7;

    /**
     * @param  array{name: string, email: string, role: string, brand_ids?: list<int>}  $data
     */
    public function invite(User $owner, array $data): AgencyMember
    {
        $email = User::normalizeEmail($data['email']);
        $existing = User::withTrashed()->byEmail($email)->first();

        if ($existing && ! $this->invitable($existing)) {
            throw ValidationException::withMessages([
                'email' => 'This email already has its own ViewsMax account, so it can’t be added to an agency.',
            ]);
        }

        $membership = DB::transaction(function () use ($owner, $data, $email, $existing) {
            $user = $existing ?? User::create([
                'name' => $data['name'],
                'email' => $email,
                'password' => Str::random(40),
                'signup_source' => User::SIGNUP_SOURCE_ADMIN,
            ]);

            $membership = AgencyMember::create([
                'owner_user_id' => $owner->id,
                'user_id' => $user->id,
                'role' => $data['role'],
                'invited_at' => now(),
            ]);
            $membership->brands()->sync($data['brand_ids'] ?? []);

            return $membership;
        });

        $this->send($membership);

        Log::channel('agency')->info('Member invited', [
            'owner_id' => $owner->id,
            'member_id' => $membership->user_id,
            'role' => $membership->role,
        ]);

        return $membership;
    }

    /** A fresh link for an invite that hasn't been accepted. */
    public function resend(AgencyMember $membership): void
    {
        if ($membership->isAccepted()) {
            throw ValidationException::withMessages(['invite' => 'This person has already joined.']);
        }

        $membership->update(['invited_at' => now()]);
        $this->send($membership);
    }

    /** Called when an invitee sets their password from the emailed link. */
    public function accept(User $user): void
    {
        $membership = $user->agencyMembership;

        if (! $membership || $membership->isAccepted()) {
            return;
        }

        $membership->update(['accepted_at' => now()]);
        $user->forceFill([
            'email_verified_at' => $user->email_verified_at ?? now(),
            'onboarding_completed_at' => $user->onboarding_completed_at ?? now(),
        ])->save();

        Log::channel('agency')->info('Invite accepted', [
            'owner_id' => $membership->owner_user_id,
            'member_id' => $user->id,
        ]);
    }

    /** Unlink a member and sign them out everywhere. Their account stays, bare. */
    public function remove(AgencyMember $membership): void
    {
        $user = $membership->user;

        DB::transaction(function () use ($membership, $user) {
            $membership->delete();
            $user?->tokens()->delete();
            if ($user) {
                $user->deletePasswordResetToken();
            }
        });

        Log::channel('agency')->info('Member removed', [
            'owner_id' => $membership->owner_user_id,
            'member_id' => $membership->user_id,
        ]);
    }

    /**
     * Only a bare account can join an agency: not deleted, never paid, no
     * admin or promotional role, not in another agency. Anyone else has their own
     * workspace, which joining would hide.
     */
    private function invitable(User $user): bool
    {
        return ! $user->trashed()
            && ! $user->plans()->exists()
            && ! $user->agencyMembership()->exists()
            && ! $user->roles()->whereIn('name', [User::ADMIN_ROLE, User::PROMO_ROLE, 'agency_admin'])->exists();
    }

    private function send(AgencyMember $membership): void
    {
        $user = $membership->user;
        $token = $user->createPasswordResetToken();

        Mail::to($user->email)->send(new AgencyInviteMail($token, $user->email, AgencyAccess::displayName($membership->owner), $user->name ?: $user->email));
    }
}
