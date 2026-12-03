<?php

namespace App\Observers;

use App\Jobs\SyncChannelQuantityJob;
use App\Models\SocialAccount;

/**
 * Every connect path ends in a social_accounts row and every disconnect
 * deletes one, so this is where per-channel billing learns the channel
 * count changed (ChannelBilling). Model events only: a bulk
 * SocialAccount::query()->delete() bypasses it, so delete rows through the
 * model (as YouTubeDisconnector and SocialAccountController do).
 */
class SocialAccountObserver
{
    public function created(SocialAccount $account): void
    {
        $this->queueSync($account);
    }

    public function deleted(SocialAccount $account): void
    {
        $this->queueSync($account);
    }

    private function queueSync(SocialAccount $account): void
    {
        SyncChannelQuantityJob::dispatch($account->user_id)
            ->afterCommit()
            ->delay(now()->addSeconds(SyncChannelQuantityJob::SETTLE_SECONDS));
    }
}
