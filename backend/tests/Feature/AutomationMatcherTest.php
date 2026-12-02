<?php

namespace Tests\Feature;

use App\Jobs\ExecuteAutomationRunJob;
use App\Jobs\ProcessInstagramInboundEventJob;
use App\Models\Automation;
use App\Models\AutomationEvent;
use App\Models\AutomationRun;
use App\Models\AutomationTrigger;
use App\Models\SocialAccount;
use App\Models\User;
use App\Services\Automations\AutomationMatcher;
use App\Services\Automations\Data\InboundEvent;
use App\Services\Automations\Data\MatchResult;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

/**
 * Which automation an inbound event fires: post filter, keyword modes,
 * thread replies, per-sender cooldown, priority, and the ledger + run rows
 * the inbound job writes.
 */
class AutomationMatcherTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private SocialAccount $account;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
        $this->user = User::factory()->create();
        $this->account = $this->makeAccount($this->user, 'ig-1');
    }

    private function makeAccount(User $user, string $igId): SocialAccount
    {
        return SocialAccount::create([
            'user_id' => $user->id, 'platform' => 'instagram', 'platform_account_id' => $igId,
            'access_token' => 't', 'token_expires_at' => now()->addMonth(), 'status' => SocialAccount::STATUS_CONNECTED,
            'scopes' => Automation::REQUIRED_IG_SCOPES,
        ]);
    }

    /** An automation with ONE trigger built from $attrs (trigger fields + automation fields mixed, as before). */
    private function automation(array $attrs = [], ?SocialAccount $account = null): Automation
    {
        $account ??= $this->account;
        $triggerKeys = ['trigger_type', 'post_match', 'posts', 'include_replies', 'keyword_mode', 'keywords', 'reply_enabled', 'reply_texts', 'enabled'];
        $trigger = array_merge(['trigger_type' => 'comment', 'post_match' => 'any', 'keyword_mode' => 'any'], array_intersect_key($attrs, array_flip($triggerKeys)));

        $automation = Automation::create(array_merge([
            'user_id' => $account->user_id, 'social_account_id' => $account->id,
            'status' => Automation::STATUS_LIVE, 'dm_text' => 'hi',
        ], array_diff_key($attrs, array_flip($triggerKeys))));
        $automation->triggers()->create($trigger);

        return $automation;
    }

    private function trigger(Automation $automation, array $attrs): AutomationTrigger
    {
        return $automation->triggers()->create(array_merge(['trigger_type' => 'comment', 'post_match' => 'any', 'keyword_mode' => 'any', 'position' => $automation->triggers()->count()], $attrs));
    }

    private function comment(string $text = 'link please', string $media = 'media-1', string $id = 'c-1', string $sender = 'u-1', ?string $parent = null, string $ig = 'ig-1'): InboundEvent
    {
        return new InboundEvent('instagram', $ig, 'comment', $id, $sender, 'fan', $text, $media, $parent);
    }

    public function test_specific_post_with_keyword_beats_any_post_any_keyword(): void
    {
        $generic = $this->automation();
        $specific = $this->automation(['post_match' => 'specific', 'posts' => [['id' => 'media-1']], 'keyword_mode' => 'contains', 'keywords' => ['link']]);
        $anyPostKeyword = $this->automation(['keyword_mode' => 'contains', 'keywords' => ['link']]);

        $result = app(AutomationMatcher::class)->match($this->comment('LINK please'));

        $this->assertSame($specific->id, $result->automation->id);
        $this->assertSame($specific->triggers->first()->id, $result->trigger->id);
        $this->assertSame('link', $result->keyword);

        // Other media → the specific one is out; keyword beats any.
        $this->assertSame($anyPostKeyword->id, app(AutomationMatcher::class)->match($this->comment('link', 'media-2'))->automation->id);
        // No keyword → only the generic one fits.
        $this->assertSame($generic->id, app(AutomationMatcher::class)->match($this->comment('nice!', 'media-2'))->automation->id);
    }

    public function test_ignore_reasons_explain_near_misses(): void
    {
        $matcher = app(AutomationMatcher::class);

        $this->assertSame(MatchResult::NO_ACCOUNT, $matcher->match($this->comment(ig: 'ig-unknown'))->ignoreReason);
        $this->assertSame(MatchResult::NO_LIVE_AUTOMATIONS, $matcher->match($this->comment())->ignoreReason);

        $this->automation(['status' => Automation::STATUS_STOPPED]);
        $this->assertSame(MatchResult::NO_LIVE_AUTOMATIONS, $matcher->match($this->comment())->ignoreReason);

        $a = $this->automation(['post_match' => 'specific', 'posts' => [['id' => 'media-1']], 'keyword_mode' => 'exact', 'keywords' => ['link']]);
        $this->assertSame(MatchResult::MEDIA_MISMATCH, $matcher->match($this->comment('link', 'media-2'))->ignoreReason);
        $this->assertSame(MatchResult::KEYWORD_MISMATCH, $matcher->match($this->comment('the link please'))->ignoreReason);
        $this->assertSame(MatchResult::THREAD_REPLY, $matcher->match($this->comment('link', parent: 'c-0'))->ignoreReason);

        $a->triggers()->update(['include_replies' => true]);
        $this->assertTrue($matcher->match($this->comment('link', parent: 'c-0'))->isMatch());
    }

    public function test_sender_cooldown_skips_a_second_event_within_the_window(): void
    {
        $a = $this->automation(['cooldown_hours' => 24]);
        AutomationRun::create([
            'automation_id' => $a->id, 'user_id' => $this->user->id, 'trigger_type' => 'comment',
            'event_id' => 'c-old', 'sender_id' => 'u-1', 'status' => 'completed', 'created_at' => now()->subHours(2),
        ]);
        $matcher = app(AutomationMatcher::class);

        $this->assertSame(MatchResult::COOLDOWN, $matcher->match($this->comment(id: 'c-new'))->ignoreReason);
        // Another sender is fine.
        $this->assertTrue($matcher->match($this->comment(id: 'c-new', sender: 'u-2'))->isMatch());
        // Cooldown off → fires again.
        $a->update(['cooldown_hours' => 0]);
        $this->assertTrue($matcher->match($this->comment(id: 'c-new'))->isMatch());
    }

    public function test_events_for_another_account_never_match(): void
    {
        $other = $this->makeAccount(User::factory()->create(), 'ig-2');
        $this->automation([], $other);

        $this->assertFalse(app(AutomationMatcher::class)->match($this->comment())->isMatch());
    }

    public function test_same_ig_account_under_two_users_fires_exactly_one_automation(): void
    {
        $second = $this->makeAccount(User::factory()->create(), 'ig-1');
        $mine = $this->automation();
        $this->automation([], $second);

        $result = app(AutomationMatcher::class)->match($this->comment());

        $this->assertSame($mine->id, $result->automation->id, 'ties resolve to the lowest id');
    }

    public function test_two_triggers_on_one_automation_pick_the_most_specific_and_fire_once(): void
    {
        $a = $this->automation(['keyword_mode' => 'any']);
        $specific = $this->trigger($a, ['post_match' => 'specific', 'posts' => [['id' => 'media-1']], 'keyword_mode' => 'contains', 'keywords' => ['link']]);
        $this->trigger($a, ['trigger_type' => 'story_reply']);

        $hit = app(AutomationMatcher::class)->match($this->comment('link'));
        $this->assertSame($a->id, $hit->automation->id);
        $this->assertSame($specific->id, $hit->trigger->id);

        $generic = app(AutomationMatcher::class)->match($this->comment('hello', 'media-9'));
        $this->assertSame($a->triggers->first()->id, $generic->trigger->id);

        // A story reply matches the story trigger of the same automation.
        $story = app(AutomationMatcher::class)->match(new InboundEvent('instagram', 'ig-1', 'story_reply', 'mid-1', 'u-1', 'fan', 'hey', 'story-1', null));
        $this->assertSame('story_reply', $story->trigger->trigger_type);
    }

    public function test_a_switched_off_trigger_never_matches(): void
    {
        $a = $this->automation(['keyword_mode' => 'contains', 'keywords' => ['link'], 'enabled' => false]);
        $matcher = app(AutomationMatcher::class);

        $this->assertSame(MatchResult::NO_LIVE_AUTOMATIONS, $matcher->match($this->comment('link'))->ignoreReason);

        $a->triggers()->update(['enabled' => true]);
        $this->assertTrue($matcher->match($this->comment('link'))->isMatch());
    }

    public function test_cooldown_spans_every_trigger_of_the_automation(): void
    {
        $a = $this->automation(['cooldown_hours' => 24]);
        $other = $this->trigger($a, ['post_match' => 'specific', 'posts' => [['id' => 'media-2']]]);
        AutomationRun::create([
            'automation_id' => $a->id, 'automation_trigger_id' => $a->triggers->first()->id, 'user_id' => $this->user->id, 'trigger_type' => 'comment',
            'event_id' => 'c-old', 'sender_id' => 'u-1', 'status' => 'completed', 'created_at' => now()->subHours(2),
        ]);

        // Same person comments on the other trigger's post → still in cooldown (one DM per person per window).
        $this->assertSame(MatchResult::COOLDOWN, app(AutomationMatcher::class)->match($this->comment('hi', 'media-2', 'c-new'))->ignoreReason);
        $this->assertSame($other->id, app(AutomationMatcher::class)->match($this->comment('hi', 'media-2', 'c-new', 'u-2'))->trigger->id);
    }

    public function test_inbound_job_ignores_events_whose_owner_has_no_access(): void
    {
        $lapsed = User::factory()->expired()->create();
        $account = $this->makeAccount($lapsed, 'ig-lapsed');
        $this->automation([], $account);
        $event = AutomationEvent::create([
            'platform' => 'instagram', 'account_platform_id' => 'ig-lapsed', 'event_type' => 'comment', 'event_id' => 'c-1',
            'sender_id' => 'u-1', 'payload' => $this->comment(ig: 'ig-lapsed')->toArray(), 'status' => 'received', 'received_at' => now(),
        ]);

        (new ProcessInstagramInboundEventJob($event->id))->handle(app(AutomationMatcher::class));

        $this->assertSame(AutomationEvent::STATUS_IGNORED, $event->fresh()->status);
        $this->assertSame(MatchResult::OWNER_ACCESS, $event->fresh()->ignore_reason);
        $this->assertSame(0, AutomationRun::count());
        Queue::assertNothingPushed();
    }

    public function test_inbound_job_creates_one_run_and_marks_the_ledger(): void
    {
        $a = $this->automation(['keyword_mode' => 'contains', 'keywords' => ['link']]);
        $event = AutomationEvent::create([
            'platform' => 'instagram', 'account_platform_id' => 'ig-1', 'event_type' => 'comment', 'event_id' => 'c-1',
            'sender_id' => 'u-1', 'payload' => $this->comment()->toArray(), 'status' => 'received', 'received_at' => now(),
        ]);

        (new ProcessInstagramInboundEventJob($event->id))->handle(app(AutomationMatcher::class));
        // A retry / redelivery of the same event is a no-op.
        (new ProcessInstagramInboundEventJob($event->id))->handle(app(AutomationMatcher::class));

        $run = AutomationRun::sole();
        $this->assertSame($a->id, $run->automation_id);
        $this->assertSame($a->triggers->first()->id, $run->automation_trigger_id);
        $this->assertSame($this->user->id, $run->user_id);
        $this->assertSame($event->id, $run->automation_event_id);
        $this->assertSame('c-1', $run->event_id);
        $this->assertSame('fan', $run->sender_username);
        $this->assertSame('link', $run->matched_keyword);
        $this->assertSame(AutomationRun::STATUS_PENDING, $run->status);
        $this->assertSame(AutomationEvent::STATUS_MATCHED, $event->fresh()->status);
        Queue::assertPushed(ExecuteAutomationRunJob::class, 1);
        Queue::assertPushed(ExecuteAutomationRunJob::class, fn ($j) => $j->runId === $run->id && $j->socialAccountId === $this->account->id);
    }

    public function test_inbound_job_marks_unmatched_events_ignored_with_a_reason(): void
    {
        $this->automation(['keyword_mode' => 'contains', 'keywords' => ['price']]);
        $event = AutomationEvent::create([
            'platform' => 'instagram', 'account_platform_id' => 'ig-1', 'event_type' => 'comment', 'event_id' => 'c-1',
            'sender_id' => 'u-1', 'payload' => $this->comment('hello')->toArray(), 'status' => 'received', 'received_at' => now(),
        ]);

        (new ProcessInstagramInboundEventJob($event->id))->handle(app(AutomationMatcher::class));

        $this->assertSame(AutomationEvent::STATUS_IGNORED, $event->fresh()->status);
        $this->assertSame(MatchResult::KEYWORD_MISMATCH, $event->fresh()->ignore_reason);
        $this->assertSame(0, AutomationRun::count());
        Queue::assertNothingPushed();
    }
}
