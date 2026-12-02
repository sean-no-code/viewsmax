<?php

namespace Tests\Feature;

use App\Models\Automation;
use App\Models\AutomationRun;
use App\Models\AutomationTrigger;
use App\Models\Plan;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * The /api/automations CRUD surface: feature flag, plan cap, scope gating
 * with the reconnect hint, nested triggers[] validation + sync, start/stop
 * with webhook subscription, index stats, ownership scoping and the media
 * picker proxy.
 */
class AutomationApiTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private string $token;

    private SocialAccount $account;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'social.platforms.instagram.automations_enabled' => true,
            'social.platforms.instagram.client_id' => 'id',
            'social.platforms.instagram.client_secret' => 'secret',
        ]);
        $this->user = User::factory()->create();
        $this->token = $this->user->createToken('test')->plainTextToken;
        $this->account = $this->account($this->user, 'ig-1');
        Plan::create(['name' => 'free', 'display_name' => 'Free', 'price' => 0, 'is_active' => true, 'max_automations' => 3]);
    }

    private function account(User $user, string $igId, array $scopes = Automation::REQUIRED_IG_SCOPES): SocialAccount
    {
        return SocialAccount::create([
            'user_id' => $user->id, 'platform' => 'instagram', 'platform_account_id' => $igId, 'username' => 'me',
            'access_token' => 'tok', 'token_expires_at' => now()->addMonth(), 'status' => SocialAccount::STATUS_CONNECTED,
            'scopes' => array_merge(['instagram_business_basic'], $scopes),
        ]);
    }

    private function auth(): array
    {
        return ['Authorization' => 'Bearer '.$this->token, 'Accept' => 'application/json'];
    }

    private function commentTrigger(array $overrides = []): array
    {
        return array_merge([
            'trigger_type' => 'comment',
            'post_match' => 'specific',
            'posts' => [['id' => 'media-1', 'thumbnail_url' => 'https://cdn/1.jpg', 'permalink' => 'https://ig/p/1', 'caption' => 'Reel']],
            'keyword_mode' => 'contains',
            'keywords' => [' Link ', 'PRICE', 'link'],
            'reply_enabled' => true,
            'reply_texts' => ['Sent you a DM!'],
        ], $overrides);
    }

    private function payload(array $overrides = [], ?array $triggers = null): array
    {
        return array_merge([
            'social_account_id' => $this->account->id,
            'name' => 'Auto-DM links',
            'triggers' => $triggers ?? [$this->commentTrigger()],
            'dm_text' => 'Here is the link',
            'dm_button_label' => 'Open',
            'dm_button_url' => 'https://example.com/guide',
        ], $overrides);
    }

    private function create(array $overrides = [], ?array $triggers = null)
    {
        return $this->withHeaders($this->auth())->postJson('/api/automations', $this->payload($overrides, $triggers));
    }

    public function test_create_returns_the_automation_stopped_with_normalized_triggers(): void
    {
        $res = $this->create()
            ->assertCreated()
            ->assertJsonPath('data.status', 'stopped')
            ->assertJsonCount(1, 'data.triggers')
            ->assertJsonPath('data.triggers.0.keywords', ['link', 'price'])
            ->assertJsonPath('data.triggers.0.enabled', true)
            ->assertJsonPath('data.triggers.0.position', 0)
            ->assertJsonPath('data.triggers.0.summary', 'User comments on a specific Post or Reel and comment contains link, price')
            ->assertJsonPath('data.triggers.0.stats.runs', 0)
            ->assertJsonPath('data.trigger_summary', 'User comments on a specific Post or Reel and comment contains link, price')
            ->assertJsonPath('data.stats.runs', 0)
            ->assertJsonPath('data.stats.ctr', null)
            ->assertJsonPath('data.can_go_live', true)
            ->assertJsonPath('data.needs_reconnect', false)
            ->assertJsonPath('data.social_account.username', 'me');

        $this->assertSame('Post or Reel Comments #'.$res->json('data.triggers.0.id'), $res->json('data.triggers.0.label'));
        $this->assertSame($this->user->id, Automation::find($res->json('data.id'))->user_id);
    }

    public function test_create_accepts_several_triggers_and_keeps_their_order(): void
    {
        $res = $this->create([], [
            $this->commentTrigger(['label' => 'Launch reel']),
            ['trigger_type' => 'story_reply', 'keyword_mode' => 'any', 'enabled' => false],
            ['trigger_type' => 'dm', 'keyword_mode' => 'exact', 'keywords' => ['info']],
        ])->assertCreated();

        $triggers = $res->json('data.triggers');
        $this->assertSame(['comment', 'story_reply', 'dm'], array_column($triggers, 'trigger_type'));
        $this->assertSame([0, 1, 2], array_column($triggers, 'position'));
        $this->assertSame('Launch reel', $triggers[0]['label']);
        $this->assertFalse($triggers[1]['enabled']);
        $this->assertSame('User sends a DM and message is exactly info', $triggers[2]['summary']);
        $this->assertSame('2 triggers', $res->json('data.trigger_summary'));
    }

    public function test_a_draft_with_no_triggers_or_message_saves_but_cannot_go_live(): void
    {
        $id = $this->create(['dm_text' => null, 'dm_button_label' => null, 'dm_button_url' => null], [])
            ->assertCreated()
            ->assertJsonPath('data.triggers', [])
            ->assertJsonPath('data.can_go_live', false)
            ->assertJsonPath('data.trigger_summary', 'No triggers yet')
            ->json('data.id');

        $this->withHeaders($this->auth())->postJson("/api/automations/{$id}/start")
            ->assertStatus(422)
            ->assertJsonPath('code', 'not_ready')
            ->assertJsonPath('blockers', ['Add at least one trigger and switch it on.', 'Write the message people will get.']);

        // All triggers switched off is not ready either.
        $this->withHeaders($this->auth())->putJson("/api/automations/{$id}", ['dm_text' => 'hi', 'triggers' => [['trigger_type' => 'dm', 'enabled' => false]]])
            ->assertOk()->assertJsonPath('go_live_blockers', null)->assertJsonPath('data.go_live_blockers', ['Add at least one trigger and switch it on.']);
    }

    public function test_create_requires_the_feature_flag(): void
    {
        config(['social.platforms.instagram.automations_enabled' => false]);

        $this->create()->assertStatus(422);
    }

    public function test_create_requires_messaging_scopes_with_a_reconnect_hint(): void
    {
        $old = $this->account($this->user, 'ig-old', []);

        $this->create(['social_account_id' => $old->id])
            ->assertStatus(422)
            ->assertJsonPath('code', 'reconnect_required')
            ->assertJsonPath('social_account_id', $old->id)
            ->assertJsonPath('missing_scopes', Automation::REQUIRED_IG_SCOPES);
    }

    public function test_create_enforces_the_plan_cap(): void
    {
        Plan::where('name', 'free')->update(['max_automations' => 1]);

        $this->create()->assertCreated();
        $this->create()
            ->assertStatus(422)
            ->assertJsonFragment(['message' => "You've reached your plan's limit of 1 automation(s). Delete an existing automation or upgrade your plan to add more."]);

        // NULL = unlimited.
        Plan::where('name', 'free')->update(['max_automations' => null]);
        $this->create()->assertCreated();
    }

    public function test_trigger_validation_names_the_offending_trigger(): void
    {
        $post = fn (array $trigger, int $index = 0) => $this->create([], $index === 0 ? [$trigger] : [['trigger_type' => 'dm'], $trigger]);

        $post($this->commentTrigger(['keywords' => []]))->assertStatus(422)->assertJsonPath('code', 'trigger_invalid')->assertJsonPath('trigger_index', 0); // contains needs keywords
        $post($this->commentTrigger(['post_match' => 'specific', 'posts' => []]), 1)->assertStatus(422)->assertJsonPath('trigger_index', 1);  // specific needs posts
        $post($this->commentTrigger(['post_match' => null]))->assertStatus(422);                                          // comment needs a post filter
        $post(['trigger_type' => 'dm', 'reply_enabled' => true, 'reply_texts' => ['x']])->assertStatus(422);              // replies only for comments
        $post($this->commentTrigger(['reply_enabled' => true, 'reply_texts' => [' ']]))->assertStatus(422);               // enabled reply needs text
        $post(['trigger_type' => 'nope'])->assertStatus(422);                                                            // unknown type
        $this->create([], array_fill(0, AutomationTrigger::MAX_PER_AUTOMATION + 1, ['trigger_type' => 'dm']))->assertStatus(422);

        $post(['trigger_type' => 'story_reply', 'keyword_mode' => 'any'])
            ->assertCreated()->assertJsonPath('data.triggers.0.post_match', null)->assertJsonPath('data.triggers.0.keywords', null)->assertJsonPath('data.triggers.0.reply_enabled', false);
    }

    public function test_message_validation(): void
    {
        $this->create(['dm_text' => str_repeat('x', 81)])->assertStatus(422);                                                 // button ⇒ 80-char card title
        $this->create(['dm_button_label' => 'This label is way too long'])->assertStatus(422);                                // 20-char button
        $this->create(['dm_button_url' => null, 'dm_button_label' => null, 'dm_text' => str_repeat('x', 500)])->assertCreated(); // text DM up to 1000
        $this->create(['social_account_id' => 999])->assertNotFound();
    }

    public function test_update_syncs_triggers_by_id(): void
    {
        $created = $this->create([], [$this->commentTrigger(), ['trigger_type' => 'dm']])->assertCreated()->json('data');
        [$comment, $dm] = $created['triggers'];
        AutomationRun::create(['automation_id' => $created['id'], 'automation_trigger_id' => $comment['id'], 'user_id' => $this->user->id, 'trigger_type' => 'comment', 'event_id' => 'c', 'sender_id' => 'u', 'status' => 'completed', 'dm_status' => 'sent']);

        // Keep the comment trigger (renamed, switched off, moved second), drop the DM one, add a story one.
        $res = $this->withHeaders($this->auth())->putJson("/api/automations/{$created['id']}", ['triggers' => [
            ['trigger_type' => 'story_reply', 'keyword_mode' => 'contains', 'keywords' => ['info']],
            ['id' => $comment['id'], 'trigger_type' => 'comment', 'post_match' => 'any', 'keyword_mode' => 'any', 'enabled' => false, 'label' => 'Old reel'],
        ]])->assertOk();

        $triggers = $res->json('data.triggers');
        $this->assertCount(2, $triggers);
        $this->assertSame('story_reply', $triggers[0]['trigger_type']);
        $this->assertSame($comment['id'], $triggers[1]['id']);
        $this->assertSame('Old reel', $triggers[1]['label']);
        $this->assertFalse($triggers[1]['enabled']);
        $this->assertSame('any', $triggers[1]['post_match']);
        $this->assertSame(1, $triggers[1]['stats']['runs'], 'stats survive an update');
        $this->assertNull(AutomationTrigger::find($dm['id']));
        $this->assertSame(1, AutomationRun::count(), 'runs of a deleted trigger are kept');

        // A trigger id from someone else's automation is refused.
        $other = $this->create()->json('data.triggers.0.id');
        $this->withHeaders($this->auth())->putJson("/api/automations/{$created['id']}", ['triggers' => [['id' => $other, 'trigger_type' => 'dm']]])
            ->assertStatus(422)->assertJsonPath('code', 'trigger_invalid');

        // A partial update without `triggers` leaves them alone.
        $this->withHeaders($this->auth())->putJson("/api/automations/{$created['id']}", ['name' => 'Renamed'])
            ->assertOk()->assertJsonPath('data.name', 'Renamed')->assertJsonCount(2, 'data.triggers');
    }

    public function test_start_subscribes_webhooks_and_goes_live(): void
    {
        Http::fake(['graph.instagram.com/*/ig-1/subscribed_apps' => Http::response(['success' => true])]);
        $id = $this->create()->json('data.id');

        $this->withHeaders($this->auth())->postJson("/api/automations/{$id}/start")
            ->assertOk()->assertJsonPath('data.status', 'live');

        Http::assertSent(fn ($r) => str_contains($r->url(), '/ig-1/subscribed_apps') && $r['subscribed_fields'] === 'comments,messages');
        $this->assertNotNull($this->account->fresh()->webhook_subscribed_at);

        // Fresh subscription → start again without another Graph call.
        $this->withHeaders($this->auth())->postJson("/api/automations/{$id}/stop")->assertOk()->assertJsonPath('data.status', 'stopped');
        $this->withHeaders($this->auth())->postJson("/api/automations/{$id}/start")->assertOk();
        Http::assertSentCount(1);
    }

    public function test_start_fails_when_meta_refuses_the_subscription_or_scopes_are_missing(): void
    {
        Http::fake(['graph.instagram.com/*/subscribed_apps' => Http::response(['error' => ['message' => 'no', 'code' => 100]], 400)]);
        $id = $this->create()->json('data.id');

        $this->withHeaders($this->auth())->postJson("/api/automations/{$id}/start")->assertStatus(422);
        $this->assertSame('stopped', Automation::find($id)->status);

        // Scopes lost (e.g. account reconnected before the flag was on).
        $this->account->update(['scopes' => ['instagram_business_basic']]);
        $this->withHeaders($this->auth())->postJson("/api/automations/{$id}/start")
            ->assertStatus(422)->assertJsonPath('code', 'reconnect_required');
    }

    public function test_index_returns_stats_and_filters(): void
    {
        $a = Automation::create(['user_id' => $this->user->id, 'social_account_id' => $this->account->id, 'status' => 'live', 'dm_text' => 'hi', 'name' => 'Auto-DM links']);
        $t1 = $a->triggers()->create(['trigger_type' => 'comment', 'post_match' => 'any', 'keyword_mode' => 'contains', 'keywords' => ['link']]);
        $t2 = $a->triggers()->create(['trigger_type' => 'dm', 'position' => 1]);
        $b = Automation::create(['user_id' => $this->user->id, 'social_account_id' => $this->account->id, 'dm_text' => 'hi', 'name' => 'Story info']);
        $b->triggers()->create(['trigger_type' => 'story_reply']);
        foreach ([['m-1', 'sent', true, $t1], ['m-2', 'sent', false, $t1], ['m-3', 'failed', false, $t2]] as [$event, $dm, $clicked, $trigger]) {
            AutomationRun::create([
                'automation_id' => $a->id, 'automation_trigger_id' => $trigger->id, 'user_id' => $this->user->id, 'trigger_type' => $trigger->trigger_type, 'event_id' => $event, 'sender_id' => 'u',
                'status' => $dm === 'sent' ? 'completed' : 'failed', 'dm_status' => $dm, 'clicked_at' => $clicked ? now() : null,
            ]);
        }

        $res = $this->withHeaders($this->auth())->getJson('/api/automations')->assertOk();
        $rows = collect($res->json('data.automations'))->keyBy('id');
        $this->assertSame(['runs' => 3, 'dms_sent' => 2, 'clicked' => 1, 'ctr' => 0.5], $rows[$a->id]['stats']);
        $this->assertSame(['runs' => 2, 'dms_sent' => 2, 'clicked' => 1, 'ctr' => 0.5], $rows[$a->id]['triggers'][0]['stats']);
        $this->assertSame(['runs' => 1, 'dms_sent' => 0, 'clicked' => 0, 'ctr' => null], $rows[$a->id]['triggers'][1]['stats']);
        $this->assertSame(['runs' => 0, 'dms_sent' => 0, 'clicked' => 0, 'ctr' => null], $rows[$b->id]['stats']);
        $this->assertSame(3, $res->json('data.limit'));
        $this->assertSame(2, $res->json('data.used'));
        $this->assertTrue($res->json('data.enabled'));

        $this->withHeaders($this->auth())->getJson('/api/automations?trigger_type=story_reply')->assertOk()->assertJsonCount(1, 'data.automations')->assertJsonPath('data.automations.0.id', $b->id);
        $this->withHeaders($this->auth())->getJson('/api/automations?trigger_type=dm')->assertOk()->assertJsonPath('data.automations.0.id', $a->id);
        $this->withHeaders($this->auth())->getJson('/api/automations?status=live')->assertOk()->assertJsonPath('data.automations.0.id', $a->id);
        $this->withHeaders($this->auth())->getJson('/api/automations?search=story')->assertOk()->assertJsonPath('data.automations.0.id', $b->id);
    }

    public function test_update_show_runs_and_delete_are_scoped_to_the_owner(): void
    {
        $id = $this->create()->json('data.id');
        $stranger = User::factory()->create()->createToken('t')->plainTextToken;
        $foreign = ['Authorization' => 'Bearer '.$stranger, 'Accept' => 'application/json'];

        Auth::forgetGuards(); // RequestGuard caches the first user across in-test requests
        $this->withHeaders($foreign)->getJson("/api/automations/{$id}")->assertNotFound();
        $this->withHeaders($foreign)->putJson("/api/automations/{$id}", ['name' => 'x'])->assertNotFound();
        $this->withHeaders($foreign)->getJson("/api/automations/{$id}/runs")->assertNotFound();
        $this->withHeaders($foreign)->deleteJson("/api/automations/{$id}")->assertNotFound();
        Auth::forgetGuards();

        $this->withHeaders($this->auth())->putJson("/api/automations/{$id}", ['name' => 'Renamed', 'dm_button_url' => null, 'dm_button_label' => null])
            ->assertOk()->assertJsonPath('data.name', 'Renamed')->assertJsonPath('data.dm_button_url', null);
        $this->withHeaders($this->auth())->getJson("/api/automations/{$id}")->assertOk()->assertJsonPath('data.recent_runs', []);
        $this->withHeaders($this->auth())->getJson("/api/automations/{$id}/runs")->assertOk()->assertJsonPath('data.total', 0);
        $this->withHeaders($this->auth())->deleteJson("/api/automations/{$id}")->assertOk();
        $this->assertSoftDeleted('automations', ['id' => $id]);
        $this->withHeaders($this->auth())->getJson('/api/automations')->assertOk()->assertJsonCount(0, 'data.automations');
    }

    public function test_accounts_endpoint_reports_scope_status(): void
    {
        $old = $this->account($this->user, 'ig-old', []);

        $res = $this->withHeaders($this->auth())->getJson('/api/automations/accounts')->assertOk();
        $rows = collect($res->json('data.accounts'))->keyBy('id');
        $this->assertTrue($rows[$this->account->id]['has_messaging_scopes']);
        $this->assertTrue($rows[$this->account->id]['can_automate']);
        $this->assertFalse($rows[$old->id]['has_messaging_scopes']);
        $this->assertSame(Automation::REQUIRED_IG_SCOPES, $rows[$old->id]['missing_scopes']);
    }

    public function test_media_endpoint_proxies_caches_and_refreshes(): void
    {
        Http::fake(['graph.instagram.com/*/me/media*' => Http::response(['data' => [['id' => '1', 'media_type' => 'IMAGE', 'media_url' => 'https://cdn/1.jpg']], 'paging' => ['cursors' => ['after' => 'C2']]])]);

        $this->withHeaders($this->auth())->getJson("/api/automations/media?social_account_id={$this->account->id}")
            ->assertOk()->assertJsonPath('data.items.0.id', '1')->assertJsonPath('data.next_cursor', 'C2');
        $this->withHeaders($this->auth())->getJson("/api/automations/media?social_account_id={$this->account->id}")->assertOk();
        Http::assertSentCount(1);

        $this->withHeaders($this->auth())->getJson("/api/automations/media?social_account_id={$this->account->id}&refresh=1")->assertOk();
        Http::assertSentCount(2);

        // Someone else's account is a 404.
        $other = $this->account(User::factory()->create(), 'ig-x');
        $this->withHeaders($this->auth())->getJson("/api/automations/media?social_account_id={$other->id}")->assertNotFound();
    }

    public function test_media_endpoint_flags_reauth_on_an_expired_token(): void
    {
        Http::fake(['graph.instagram.com/*/me/media*' => Http::response(['error' => ['message' => 'expired', 'type' => 'OAuthException', 'code' => 190]], 400)]);

        $this->withHeaders($this->auth())->getJson("/api/automations/media?social_account_id={$this->account->id}")
            ->assertStatus(422)->assertJsonPath('code', 'reconnect_required');
    }
}
