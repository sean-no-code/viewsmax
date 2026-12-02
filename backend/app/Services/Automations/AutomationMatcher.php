<?php

namespace App\Services\Automations;

use App\Models\Automation;
use App\Models\AutomationRun;
use App\Models\AutomationTrigger;
use App\Models\SocialAccount;
use App\Services\Automations\Data\InboundEvent;
use App\Services\Automations\Data\MatchResult;
use Illuminate\Support\Collection;

/**
 * Find THE trigger an inbound event fires. The live set for the account +
 * event type is small, so filtering happens in PHP (JSON columns aren't
 * queryable on the SQLite test DB anyway). Exactly one trigger wins per
 * event — specific post > any post, keywords > any word, then the oldest
 * automation, then the oldest trigger — so a person never receives two DMs
 * for one comment.
 */
class AutomationMatcher
{
    public function match(InboundEvent $event): MatchResult
    {
        $accountIds = SocialAccount::query()
            ->where('platform', $event->platform)
            ->where('platform_account_id', $event->accountPlatformId)
            ->where('status', SocialAccount::STATUS_CONNECTED)
            ->pluck('id');

        if ($accountIds->isEmpty()) {
            return MatchResult::ignored(MatchResult::NO_ACCOUNT);
        }

        /** @var Collection<int, AutomationTrigger> $candidates */
        $candidates = AutomationTrigger::query()
            ->where('trigger_type', $event->type)
            ->enabled()
            ->whereHas('automation', fn ($q) => $q->live()->whereIn('social_account_id', $accountIds))
            ->with('automation')
            ->orderBy('id')
            ->get();

        if ($candidates->isEmpty()) {
            return MatchResult::ignored(MatchResult::NO_LIVE_AUTOMATIONS);
        }

        // Track the most specific reason so the ledger explains a near miss.
        $reason = MatchResult::NO_LIVE_AUTOMATIONS;
        $matches = [];

        foreach ($candidates as $trigger) {
            if ($event->isThreadReply() && ! $trigger->include_replies) {
                $reason = MatchResult::THREAD_REPLY;

                continue;
            }

            if (! $trigger->matchesMedia($event->mediaId)) {
                $reason = MatchResult::MEDIA_MISMATCH;

                continue;
            }

            $keyword = $trigger->matchKeyword($event->text);
            if ($keyword === null) {
                $reason = MatchResult::KEYWORD_MISMATCH;

                continue;
            }

            if ($this->inCooldown($trigger->automation, $event)) {
                $reason = MatchResult::COOLDOWN;

                continue;
            }

            $matches[] = [$trigger, $keyword];
        }

        if ($matches === []) {
            return MatchResult::ignored($reason);
        }

        usort($matches, fn ($a, $b) => [$b[0]->specificity(), $a[0]->automation_id, $a[0]->id]
            <=> [$a[0]->specificity(), $b[0]->automation_id, $b[0]->id]);

        [$winner, $keyword] = $matches[0];

        return MatchResult::matched($winner, $keyword === KeywordMatcher::ANY ? KeywordMatcher::ANY : $keyword);
    }

    /**
     * Has this sender already fired this automation (through any of its
     * triggers) inside the cooldown window? One DM per person per window.
     */
    protected function inCooldown(Automation $automation, InboundEvent $event): bool
    {
        if ((int) $automation->cooldown_hours <= 0) {
            return false;
        }

        return AutomationRun::query()
            ->where('automation_id', $automation->id)
            ->where('sender_id', $event->senderId)
            ->where('event_id', '!=', $event->eventId)
            ->where('created_at', '>=', now()->subHours((int) $automation->cooldown_hours))
            ->exists();
    }
}
