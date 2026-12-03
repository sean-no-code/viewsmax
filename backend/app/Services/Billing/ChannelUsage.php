<?php

namespace App\Services\Billing;

use App\Models\SocialAccount;
use App\Models\User;
use App\Support\SubscriptionTerms;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * The channels a user has in use this billing period: every connected social
 * account, plus each account they published to during the period and then
 * disconnected ("held"). A held channel keeps its place until the period
 * renews, so posting to one channel, disconnecting it and connecting another
 * cannot dodge paying for the second (ChannelBilling counts these), and
 * reconnecting the same account takes its old place back.
 *
 * Holds stop counting RELEASE_WINDOW_HOURS before the period ends, so the
 * renewal invoice bills only what is connected; channels:release-held runs
 * hourly to bring Stripe in step at that point.
 */
final class ChannelUsage
{
    public const RELEASE_WINDOW_HOURS = 3;

    /**
     * Note that a post went out on this account. Called from the publish hooks
     * (PostTarget, SocialPostTarget); never throws, publishing must not fail
     * over billing bookkeeping.
     */
    public static function recordPublication(?int $socialAccountId, mixed $publishedAt = null): void
    {
        if (! $socialAccountId) {
            return;
        }

        try {
            $account = SocialAccount::find($socialAccountId);
            if (! $account) {
                return;
            }

            $now = now();
            DB::table('channel_publications')->upsert([[
                'user_id' => $account->user_id,
                'platform' => $account->platform,
                'platform_account_id' => (string) $account->platform_account_id,
                'name' => $account->name ?: $account->username,
                'last_published_at' => $publishedAt ?? $now,
                'created_at' => $now,
                'updated_at' => $now,
            ]], ['user_id', 'platform', 'platform_account_id'], ['name', 'last_published_at', 'updated_at']);
        } catch (Throwable $e) {
            report($e);
        }
    }

    /**
     * Every channel in use this period, as "platform:account id" keys.
     *
     * @return list<string>
     */
    public static function inUse(User $user): array
    {
        $connected = self::connectedKeys($user);

        return array_values(array_unique([...$connected, ...array_column(self::held($user, $connected), 'key')]));
    }

    /**
     * Channels posted to this period and since disconnected, with the date
     * they come off the bill. Empty without a live subscription, or once the
     * period is within RELEASE_WINDOW_HOURS of renewing.
     *
     * @param  list<string>|null  $connected  the connected keys, when the caller has them
     * @return list<array{key: string, platform: string, platform_account_id: string, name: ?string, released_at: string}>
     */
    public static function held(User $user, ?array $connected = null): array
    {
        $terms = SubscriptionTerms::for($user);
        if (! $terms || $terms->periodEnd->lessThanOrEqualTo(now()->addHours(self::RELEASE_WINDOW_HOURS))) {
            return [];
        }

        $connected = array_flip($connected ?? self::connectedKeys($user));

        return DB::table('channel_publications')
            ->where('user_id', $user->id)
            ->where('last_published_at', '>=', $terms->periodStart)
            ->orderBy('last_published_at')
            ->get()
            ->map(fn ($row) => [
                'key' => self::key($row->platform, $row->platform_account_id),
                'platform' => $row->platform,
                'platform_account_id' => $row->platform_account_id,
                'name' => $row->name,
                'released_at' => $terms->periodEnd->toIso8601String(),
            ])
            ->reject(fn (array $held) => isset($connected[$held['key']]))
            ->values()
            ->all();
    }

    public static function key(string $platform, string|int $platformAccountId): string
    {
        return $platform.':'.$platformAccountId;
    }

    /** @return list<string> */
    private static function connectedKeys(User $user): array
    {
        return $user->socialAccounts()
            ->get(['platform', 'platform_account_id'])
            ->map(fn (SocialAccount $a) => self::key($a->platform, $a->platform_account_id))
            ->all();
    }
}
