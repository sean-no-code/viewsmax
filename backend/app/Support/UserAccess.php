<?php

namespace App\Support;

use App\Models\User;

/**
 * The one answer to "may this user use ViewsMax right now?", shared by every
 * entry point so the rules and the wording can't drift apart:
 *
 *  - REST API   EnsureAccessActive   -> the denial as JSON: HTTP 402 when
 *               paying fixes it (subscription ended, trial over, no card),
 *               403 for an unverified email (AccessDenial::status)
 *  - MCP        SafeCallTool         -> every denial as a plain tool result
 *               on tools/call (HTTP 200, not isError): no HTTP error status
 *               on MCP, connector directories count it against the server
 *  - Web        EnsureWebAccess      -> redirect to the denial's url
 *  - Console    allowsBackgroundWork() per record in jobs; User::withAccess()
 *               when a command selects records in bulk (never act for a
 *               user who couldn't do it themselves)
 *
 * Checks run in order and the first failure wins: a disabled account
 * (users.disabled_at) is told so before anything else, and an unverified user
 * is told to verify before being told to pay. Admins and promotional
 * customers are exempt from everything after verification, never from being
 * disabled. Callers decide only how to deliver the answer; add a new rule
 * here and every entry point enforces it.
 */
final class UserAccess
{
    /**
     * Switched off by an admin (users.disabled_at). Nothing the user can do
     * fixes it, so there is no link: REST answers 403 on everything but
     * logout, login is refused, the web guard shows a 403 page.
     */
    public const ACCOUNT_DISABLED = 'account_disabled';

    public const EMAIL_UNVERIFIED = 'email_unverified';

    /** The free window closed and the user never subscribed. */
    public const ACCESS_EXPIRED = 'access_expired';

    /** Same lockout, for a user who has held a plan: their subscription ended. */
    public const SUBSCRIPTION_INACTIVE = 'subscription_inactive';

    /** Signed up, verified, but never added a card (User::canCompleteOnboarding). */
    public const PAYMENT_REQUIRED = 'payment_required';

    /** Why this user can't use ViewsMax right now, or null when they can. */
    public static function denial(User $user): ?AccessDenial
    {
        if ($user->isDisabled()) {
            return new AccessDenial(
                self::ACCOUNT_DISABLED,
                'Your ViewsMax account has been disabled. Please contact support.',
                '',
            );
        }

        if (is_null($user->email_verified_at)) {
            $url = self::verifyUrl($user);

            return new AccessDenial(
                self::EMAIL_UNVERIFIED,
                "Verify your email address to use ViewsMax. Open the link we emailed you, or sign in at {$url} to resend it.",
                $url,
            );
        }

        if ($user->isExemptFromAccessRules()) {
            return null;
        }

        // An agency member has no plan or window of their own: they may use
        // ViewsMax exactly while their agency may (App\Support\AgencyAccess).
        // Not mirrored in User::scopeWithAccess — background work runs on the
        // owner's records, never on a member's.
        if (($membership = AgencyAccess::membership($user)) !== null) {
            return self::denial($membership->owner);
        }

        if ($user->accessExpired()) {
            $url = self::billingUrl();

            // Any plan row, whatever its status now (cancelled, expired,
            // past_due, inactive): they subscribed once, so it's a
            // subscription that ended rather than a trial.
            if ($user->plans()->exists()) {
                return new AccessDenial(
                    self::SUBSCRIPTION_INACTIVE,
                    "Your ViewsMax subscription has ended. Reactivate it to continue using ViewsMax: {$url}",
                    $url,
                );
            }

            return new AccessDenial(
                self::ACCESS_EXPIRED,
                "Your ViewsMax free trial has ended. Please upgrade to a paid subscription to continue using ViewsMax: {$url}",
                $url,
            );
        }

        // The paywall: onboarding isn't finished and no card has been added.
        // Accounts that finished onboarding during the card-free weeks are
        // left alone; the end of their window handles them (above). Off when
        // SIGNUP_CARD_REQUIRED=false (a card-free trial).
        if (self::cardRequired() && is_null($user->onboarding_completed_at) && ! $user->canCompleteOnboarding()) {
            $url = self::cardUrl($user);

            return new AccessDenial(
                self::PAYMENT_REQUIRED,
                "Add a card to start your ViewsMax free trial: {$url}",
                $url,
            );
        }

        return null;
    }

    /** Whether a signup must add a card to get past onboarding (SIGNUP_CARD_REQUIRED). */
    public static function cardRequired(): bool
    {
        return (bool) config('free_trial.card_required', true);
    }

    /**
     * For queued jobs and commands handling one record at a time: may work be
     * done on this user's behalf right now? Scheduled posts, boosts, syncs and
     * reminders about their accounts all stop the moment they lose access.
     */
    public static function allowsBackgroundWork(User $user): bool
    {
        return self::denial($user) === null;
    }

    /**
     * Where the card gets added: agent signups on this host, mid OAuth flow
     * (WebBillingController); app signups in the SPA's onboarding wizard.
     */
    public static function cardUrl(User $user): string
    {
        return $user->signup_source === User::SIGNUP_SOURCE_AGENT
            ? route('register.billing')
            : self::frontendUrl('/onboarding');
    }

    /**
     * Where an unverified user can get a fresh link. Mirrors
     * Registration::verifyUrlFor: agent signups live on this host, app
     * signups in the SPA (its login offers "resend").
     */
    public static function verifyUrl(User $user): string
    {
        return $user->signup_source === User::SIGNUP_SOURCE_AGENT
            ? route('login')
            : self::frontendUrl('/auth');
    }

    public static function billingUrl(): string
    {
        return self::frontendUrl('/dashboard/billing');
    }

    private static function frontendUrl(string $path): string
    {
        return rtrim((string) config('app.frontend_url'), '/').$path;
    }
}
