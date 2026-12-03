<?php

namespace App\Jobs;

use App\Models\User;
use App\Services\Billing\ChannelBilling;
use App\Services\Billing\ChannelBillingException;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\Jobs\SyncJob;

/**
 * Moves a user's Stripe subscription quantity to their connected-channel
 * count (ChannelBilling::sync). Queued by the SocialAccount observer on every
 * connect and disconnect. Unique per user and dispatched with a short delay,
 * so one OAuth that yields several Facebook Pages becomes one Stripe update
 * made after every row has landed. A Stripe failure never reaches the user
 * (their channel is connected regardless): it is reported and the job is
 * retried with backoff. Fixtures in tests connect channels before the
 * subscription exists, so no sync runs against an unmocked Stripe.
 */
class SyncChannelQuantityJob implements ShouldQueue, ShouldBeUnique
{
    use Dispatchable, InteractsWithQueue, Queueable;

    /** Seconds to wait so sibling rows from the same connect are counted together. */
    public const SETTLE_SECONDS = 10;

    public int $tries = 4;

    /** @var list<int> */
    public array $backoff = [30, 120, 600];

    public int $uniqueFor = 60;

    public function __construct(public int $userId) {}

    public function uniqueId(): string
    {
        return (string) $this->userId;
    }

    public function handle(ChannelBilling $billing): void
    {
        $user = User::find($this->userId);
        if (! $user) {
            return;
        }

        try {
            $billing->sync($user, 'channels changed');
        } catch (ChannelBillingException $e) {
            // Logged by the service; reported so Sentry sees it. On a real queue
            // the rethrow gets the standard retries ($tries / $backoff; the
            // unique lock holds meanwhile, so a channel change during the wait
            // is folded into the retry, which re-reads the count). On the sync
            // queue a rethrow would fail the connect request itself, and the
            // channel is already connected: swallow it there.
            report($e);

            if (! $this->job instanceof SyncJob) {
                throw $e;
            }
        }
    }
}
