<?php

namespace App\Console\Commands;

use App\Jobs\SyncChannelQuantityJob;
use App\Models\User;
use App\Services\Billing\BillingLog;
use App\Services\Billing\ChannelUsage;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * A channel posted to during the billing period and then disconnected stays
 * billed until the period renews (ChannelUsage). Within RELEASE_WINDOW_HOURS
 * of renewal those holds stop counting; this re-syncs every subscription in
 * that window that has any, so the renewal invoice bills only the channels
 * still connected. Scheduled hourly. Never writes to Stripe itself: the
 * per-user SyncChannelQuantityJob does (and retries).
 */
class ReleaseHeldChannels extends Command
{
    protected $signature = 'channels:release-held';

    protected $description = 'Take disconnected channels that were posted to off the bill just before the subscription renews';

    public function handle(): int
    {
        $userIds = DB::table('user_plans')
            ->whereIn('status', User::ACTIVE_SUBSCRIPTION_STATUSES)
            ->whereNotNull('stripe_subscription_id')
            ->whereBetween('expires_at', [now(), now()->addHours(ChannelUsage::RELEASE_WINDOW_HOURS)])
            ->whereExists(fn ($q) => $q->selectRaw('1')
                ->from('channel_publications')
                ->whereColumn('channel_publications.user_id', 'user_plans.user_id'))
            ->distinct()
            ->pluck('user_id');

        foreach ($userIds as $userId) {
            SyncChannelQuantityJob::dispatch((int) $userId);
        }

        if ($userIds->isNotEmpty()) {
            BillingLog::info('Channel billing: holds released before renewal', ['users' => $userIds->count()]);
        }
        $this->info("Re-synced {$userIds->count()} subscription(s) about to renew.");

        return self::SUCCESS;
    }
}
