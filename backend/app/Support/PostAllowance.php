<?php

namespace App\Support;

use App\Models\Post;
use App\Models\SocialPost;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * The one answer to "may this user schedule or publish another post?".
 *
 * Two allowances, never both at once:
 *
 *  - Trial: an account that hasn't paid yet — in the card-free signup window,
 *    or on the $0 Stripe trial (`trialing`) — gets a fixed number of posts in
 *    total (config publishing.trial_posts). It lifts when the subscription
 *    turns `active`.
 *  - Billing period: a paying (`active`) subscription whose plan has a post
 *    allowance (SubscriptionTerms::posts — Starter's plans.max_posts_per_month,
 *    or a legacy flat price's config('pricing.legacy_limits')) may schedule or
 *    publish that many per billing period. It resets at renewal. Creator and
 *    Agency have none.
 *
 * Either way one composed post counts once, whatever its number of targets,
 * drafts are never counted, and a published post keeps its slot after it is
 * deleted (users.posts_published_count / post_publications outlive the post).
 *
 *  - REST / MCP  PostController::validatePayload, when a request moves a post
 *                into scheduled or posted (create_post / update_post delegate
 *                there)
 *  - Legacy      SocialPostController::store
 *  - Uploads     PostMediaController::store, PostMediaDirectUploadController::store
 *                and MCP upload_media: at the cap there is nothing left to post
 *                media to, and unattached uploads are never cleaned up. (A
 *                direct upload already started may still complete or abort.)
 *
 * Publishing itself is not gated: a post that is already scheduled goes out
 * (posts:publish-due, the publish jobs, retries), so the cap only ever refuses
 * new scheduling.
 *
 * Admins and promotional customers are exempt, matching UserAccess. Access
 * (UserAccess) is a separate question asked first by the middleware.
 */
final class PostAllowance
{
    /** Trial posts this user may schedule or publish in total; null = no trial cap (paid, exempt, or unset). */
    public static function cap(User $user): ?int
    {
        $cap = config('publishing.trial_posts');

        if ($cap === null || $cap === '') {
            return null;
        }

        if ($user->isExemptFromAccessRules() || self::paying($user)) {
            return null;
        }

        return (int) $cap;
    }

    /**
     * Posts counted against the trial cap: everything ever published (a
     * counter, so deleting a published post doesn't hand the slot back), what
     * is scheduled right now, and anything sent through the legacy social
     * posts endpoint.
     */
    public static function used(User $user): int
    {
        return (int) $user->posts_published_count
            + $user->posts()->where('status', Post::STATUS_SCHEDULED)->count()
            + $user->socialPosts()->where('status', '<>', SocialPost::STATUS_DRAFT)->count();
    }

    /**
     * Posts counted against a billing period's allowance: those published in
     * the period (post_publications, kept after the post is deleted), what is
     * scheduled right now, and legacy social posts created in the period.
     */
    public static function usedInPeriod(User $user, SubscriptionTerms $terms): int
    {
        return DB::table('post_publications')
            ->where('user_id', $user->id)
            ->where('published_at', '>=', $terms->periodStart)
            ->where('published_at', '<', $terms->periodEnd)
            ->count()
            + $user->posts()->where('status', Post::STATUS_SCHEDULED)->count()
            + $user->socialPosts()
                ->where('status', '<>', SocialPost::STATUS_DRAFT)
                ->where('created_at', '>=', $terms->periodStart)
                ->where('created_at', '<', $terms->periodEnd)
                ->count();
    }

    /**
     * Null when the user may schedule or publish one more post, otherwise the
     * refusal to return (422). $for ('post' | 'upload') only labels the log line.
     *
     * @return array{code: string, message: string, used: int, cap: int}|null
     */
    public static function refusal(User $user, string $for = 'post'): ?array
    {
        if ($user->isExemptFromAccessRules()) {
            return null;
        }

        return self::paying($user)
            ? self::periodRefusal($user, $for)
            : self::trialRefusal($user, $for);
    }

    /** Any `active` row lifts the trial cap, whatever its plan (the free plan included). */
    private static function paying(User $user): bool
    {
        return $user->plans()->wherePivot('status', 'active')->exists();
    }

    private static function trialRefusal(User $user, string $for): ?array
    {
        $cap = self::cap($user);

        if ($cap === null) {
            return null;
        }

        $used = self::used($user);

        if ($used < $cap) {
            return null;
        }

        Log::channel('post_limit')->info(ucfirst($for).' refused: trial post limit reached', [
            'user_id' => $user->id,
            'used' => $used,
            'cap' => $cap,
        ]);

        return [
            'code' => 'post_limit',
            // The last sentence is the one ViewsMaxTool::userFacingError strips
            // for AI clients, so the web app gets the nudge and MCP doesn't.
            'message' => "You've used all {$cap} posts included on your current plan. "
                .'Upgrade to access higher limits.',
            'used' => $used,
            'cap' => $cap,
        ];
    }

    private static function periodRefusal(User $user, string $for): ?array
    {
        $terms = SubscriptionTerms::for($user, ['active']);
        $cap = $terms?->posts;

        if ($cap === null) {
            return null;
        }

        $used = self::usedInPeriod($user, $terms);

        if ($used < $cap) {
            return null;
        }

        Log::channel('post_limit')->info(ucfirst($for).' refused: billing period post allowance reached', [
            'user_id' => $user->id,
            'plan' => $terms->plan->name,
            'kind' => $terms->kind,
            'used' => $used,
            'cap' => $cap,
            'period_start' => $terms->periodStart->toIso8601String(),
            'period_end' => $terms->periodEnd->toIso8601String(),
        ]);

        return [
            'code' => 'post_limit',
            // Same last sentence as the trial refusal: stripped for AI clients.
            'message' => "You've used all {$cap} posts included in {$terms->plan->display_name} this billing period. "
                ."They reset on {$terms->periodEnd->format('F j, Y')}. "
                .'Upgrade to access higher limits.',
            'used' => $used,
            'cap' => $cap,
        ];
    }
}
