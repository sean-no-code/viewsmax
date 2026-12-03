<?php

namespace App\Support;

use App\Models\User;
use App\Services\Billing\BillingLog;
use App\Services\Billing\ChannelUsage;
use App\Services\Social\ChannelLimitException;

/**
 * How many channels a subscription may hold. Plans sold per channel have no
 * cap: each channel connected is billed. A grandfathered subscriber on a
 * plan's old flat price keeps the limit that plan was sold with
 * (config pricing.legacy_limits), and a retired plan its own row's
 * max_channels; past it they switch to per-channel pricing. Admins and
 * promotional customers are exempt, as everywhere else.
 *
 * Channels in use are counted as billing counts them (ChannelUsage): the
 * connected ones plus any posted to this period and since disconnected, so
 * disconnecting a channel that was posted to frees its place only at
 * renewal. A reconnect of an account in use never needs a place.
 *
 * Every connect path asks ensure() before it stores anything;
 * SocialAccountObserver::creating asks again as a backstop.
 */
final class ChannelAllowance
{
    /** The channel cap, or null for none. */
    public static function limit(User $user): ?int
    {
        if ($user->isExemptFromAccessRules()) {
            return null;
        }

        $terms = SubscriptionTerms::for($user);
        if (! $terms || $terms->kind === SubscriptionTerms::PER_CHANNEL) {
            return null;
        }

        return $terms->channels;
    }

    /**
     * Why connecting these accounts is refused, or null when it is allowed.
     *
     * @param  list<string|int|null>  $platformAccountIds  the accounts about to be stored
     */
    public static function refusal(User $user, string $platform, array $platformAccountIds): ?string
    {
        $limit = self::limit($user);
        if ($limit === null) {
            return null;
        }

        $inUse = array_flip(ChannelUsage::inUse($user));
        $adding = collect($platformAccountIds)
            ->filter(fn ($id) => $id !== null && $id !== '')
            ->map(fn ($id) => ChannelUsage::key($platform, $id))
            ->unique()
            ->reject(fn (string $key) => isset($inUse[$key]))
            ->count();

        if ($adding === 0 || count($inUse) + $adding <= $limit) {
            return null;
        }

        $terms = SubscriptionTerms::for($user);
        $plan = $terms->kind === SubscriptionTerms::LEGACY
            ? "legacy {$terms->plan->display_name}"
            : $terms->plan->display_name;

        BillingLog::info('Channel limit: connect refused', BillingLog::context($user) + [
            'plan' => $terms->plan->name,
            'kind' => $terms->kind,
            'limit' => $limit,
            'in_use' => count($inUse),
            'adding' => $adding,
            'platform' => $platform,
        ]);

        return "Your {$plan} plan includes {$limit} channels. Switch to per-channel pricing in Billing to add more.";
    }

    /**
     * @param  list<string|int|null>  $platformAccountIds
     *
     * @throws ChannelLimitException
     */
    public static function ensure(User $user, string $platform, array $platformAccountIds): void
    {
        if ($message = self::refusal($user, $platform, $platformAccountIds)) {
            throw new ChannelLimitException($message);
        }
    }
}
