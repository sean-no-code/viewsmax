<?php

namespace App\Http\Controllers;

use App\Models\Automation;
use App\Models\AutomationTrigger;
use App\Models\Plan;
use App\Models\SocialAccount;
use App\Services\Automations\AutomationLog;
use App\Services\Automations\AutomationSubscriptionService;
use App\Services\Automations\KeywordMatcher;
use App\Services\Social\Providers\InstagramProvider;
use App\Services\Social\SocialProviderManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use RuntimeException;

/**
 * @group Automations
 *
 * ManyChat-style Instagram automations: one or more triggers (someone
 * comments on a post / replies to a story / sends a DM, optionally containing
 * keywords) that all lead to one DM with a tracked link. Everything is scoped
 * to the authenticated user; the connected account must carry the comments +
 * messages scopes (else 422 `reconnect_required`).
 */
class AutomationController extends Controller
{
    public function __construct(
        protected SocialProviderManager $manager,
        protected AutomationSubscriptionService $subscriptions,
    ) {}

    /** All of the user's automations with run / DM / click stats. */
    public function index(Request $request): JsonResponse
    {
        $query = Auth::user()->automations()->with($this->relations())->withStats();

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where('name', 'like', '%'.$search.'%');
        }
        if ($trigger = $request->query('trigger_type')) {
            $types = array_intersect((array) $trigger, AutomationTrigger::TYPES);
            $query->whereHas('triggers', fn ($q) => $q->whereIn('trigger_type', $types));
        }
        if ($status = $request->query('status')) {
            $query->whereIn('status', array_intersect((array) $status, Automation::STATUSES));
        }

        $sort = in_array($request->query('sort'), ['name', 'updated_at', 'runs_count', 'created_at'], true) ? $request->query('sort') : 'updated_at';
        $dir = $request->query('dir') === 'asc' ? 'asc' : 'desc';
        $automations = $query->orderBy($sort, $dir)->get();

        return $this->ok('OK', [
            'automations' => $automations->map(fn (Automation $a) => $this->serialize($a))->values(),
            'enabled' => (bool) config('social.platforms.instagram.automations_enabled'),
            'limit' => $this->limit(),
            'used' => Auth::user()->automations()->count(),
        ]);
    }

    /** Instagram accounts eligible for automations + their scope status. */
    public function accounts(): JsonResponse
    {
        $accounts = Auth::user()->socialAccounts()->where('platform', 'instagram')->orderBy('id')->get();

        return $this->ok('OK', [
            'accounts' => $accounts->map(fn (SocialAccount $a) => $this->serializeAccount($a))->values(),
            'enabled' => (bool) config('social.platforms.instagram.automations_enabled'),
            'limit' => $this->limit(),
            'used' => Auth::user()->automations()->count(),
        ]);
    }

    /** The account's own posts/reels for the post picker (cached 5 min). */
    public function media(Request $request): JsonResponse
    {
        $data = $request->validate([
            'social_account_id' => 'required|integer',
            'after' => 'nullable|string|max:512',
            'refresh' => 'nullable|boolean',
        ]);

        $account = Auth::user()->socialAccounts()->where('platform', 'instagram')->findOrFail($data['social_account_id']);
        $key = sprintf('ig-media:%d:%s', $account->id, md5((string) ($data['after'] ?? '')));

        if (! empty($data['refresh'])) {
            Cache::forget($key);
        }

        try {
            $hit = Cache::has($key);
            $page = Cache::remember($key, now()->addMinutes(5), function () use ($account, $data) {
                /** @var InstagramProvider $provider */
                $provider = $this->manager->for('instagram');

                return $provider->listMedia($account, $data['after'] ?? null, 24);
            });
            AutomationLog::debug('media picker', AutomationLog::context(account: $account) + ['cache_hit' => $hit, 'after' => $data['after'] ?? null]);
        } catch (RuntimeException $e) {
            if ($account->fresh()?->status === SocialAccount::STATUS_NEEDS_REAUTH) {
                return $this->reconnectRequired($account);
            }

            return response()->json(['success' => false, 'message' => 'Instagram could not load your posts right now. '.$e->getMessage()], 422);
        }

        return $this->ok('OK', $page);
    }

    public function store(Request $request): JsonResponse
    {
        if (! config('social.platforms.instagram.automations_enabled')) {
            return response()->json(['success' => false, 'message' => 'Instagram automations are not enabled on this server yet.'], 422);
        }

        $account = Auth::user()->socialAccounts()->where('platform', 'instagram')->findOrFail((int) $request->input('social_account_id'));

        // Plan cap — same shape as offers: no active subscription falls back
        // to the Free tier's cap; NULL = unlimited.
        $plan = Auth::user()->activePlan() ?? Plan::where('name', Plan::FREE_PLAN)->where('is_active', true)->first();
        if ($plan && $plan->max_automations !== null && Auth::user()->automations()->count() >= $plan->max_automations) {
            return response()->json([
                'success' => false,
                'message' => "You've reached your plan's limit of {$plan->max_automations} automation(s). "
                    .'Delete an existing automation or upgrade your plan to add more.',
            ], 422);
        }

        if (! $account->hasScopes(Automation::REQUIRED_IG_SCOPES)) {
            return $this->reconnectRequired($account);
        }

        $data = $this->validateAutomation($request);
        $triggers = $this->validateTriggers($request);

        $automation = DB::transaction(function () use ($data, $account, $triggers) {
            $automation = Auth::user()->automations()->create($data + [
                'social_account_id' => $account->id,
                'platform' => 'instagram',
                'status' => Automation::STATUS_STOPPED,
            ]);
            if ($triggers !== null) {
                $this->syncTriggers($automation, $triggers);
            }

            return $automation;
        });

        AutomationLog::info('automation created', AutomationLog::context($automation) + ['triggers' => count($triggers ?? [])]);

        return $this->ok('Automation created.', $this->serialize($this->reload($automation)), 201);
    }

    public function show(int $id): JsonResponse
    {
        $automation = Auth::user()->automations()->with($this->relations())->withStats()->findOrFail($id);
        $runs = $automation->runs()->latest('id')->limit(20)->get();

        return $this->ok('OK', $this->serialize($automation) + ['recent_runs' => $runs]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $automation = Auth::user()->automations()->findOrFail($id);
        $account = $automation->socialAccount;

        if ($request->filled('social_account_id') && (int) $request->input('social_account_id') !== $automation->social_account_id) {
            if ($automation->runs()->exists()) {
                return response()->json(['success' => false, 'message' => 'The account cannot be changed once an automation has run. Create a new automation instead.'], 422);
            }
            $account = Auth::user()->socialAccounts()->where('platform', 'instagram')->findOrFail((int) $request->input('social_account_id'));
        }

        $data = $this->validateAutomation($request, $automation);
        $triggers = $this->validateTriggers($request, $automation);

        DB::transaction(function () use ($automation, $data, $account, $triggers) {
            $automation->fill($data + ['social_account_id' => $account->id])->save();
            if ($triggers !== null) {
                $this->syncTriggers($automation, $triggers);
            }
        });

        AutomationLog::info('automation updated', AutomationLog::context($automation));

        return $this->ok('Automation saved.', $this->serialize($this->reload($automation)));
    }

    public function destroy(int $id): JsonResponse
    {
        $automation = Auth::user()->automations()->findOrFail($id);
        $automation->delete();

        AutomationLog::info('automation deleted', AutomationLog::context($automation));

        return $this->ok('Automation deleted.');
    }

    /** Go live: needs a trigger + message, scopes + usable token, and a webhook subscription. */
    public function start(int $id): JsonResponse
    {
        $automation = Auth::user()->automations()->with('triggers')->findOrFail($id);
        $account = $automation->socialAccount;

        if (! config('social.platforms.instagram.automations_enabled')) {
            return response()->json(['success' => false, 'message' => 'Instagram automations are not enabled on this server yet.'], 422);
        }

        if ($blockers = $automation->goLiveBlockers()) {
            return response()->json(['success' => false, 'code' => 'not_ready', 'message' => $blockers[0], 'blockers' => $blockers], 422);
        }

        if (! $account || ! $account->canRunAutomations()) {
            return $this->reconnectRequired($account);
        }

        try {
            $this->subscriptions->ensureSubscribed($account);
        } catch (RuntimeException $e) {
            AutomationLog::error('automation start refused: subscription failed', AutomationLog::context($automation) + ['error' => $e->getMessage()]);

            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }

        $automation->forceFill(['status' => Automation::STATUS_LIVE, 'last_error' => null])->save();
        AutomationLog::info('automation started', AutomationLog::context($automation));

        return $this->ok('Automation is live.', $this->serialize($this->reload($automation)));
    }

    public function stop(int $id): JsonResponse
    {
        $automation = Auth::user()->automations()->findOrFail($id);
        $automation->forceFill(['status' => Automation::STATUS_STOPPED])->save();

        AutomationLog::info('automation stopped', AutomationLog::context($automation));

        return $this->ok('Automation stopped.', $this->serialize($this->reload($automation)));
    }

    /** Paginated runs, newest first. */
    public function runs(Request $request, int $id): JsonResponse
    {
        $automation = Auth::user()->automations()->findOrFail($id);
        $runs = $automation->runs()->latest('id')->paginate(25);

        return $this->ok('OK', $runs);
    }

    /* ------------------------------------------------------------------ */

    /**
     * Validate + normalize the automation's own fields (name, cooldown, the
     * DM). A button forces the 80-char card-title limit on dm_text.
     *
     * @return array<string, mixed>
     */
    protected function validateAutomation(Request $request, ?Automation $existing = null): array
    {
        $data = $request->validate([
            'name' => 'nullable|string|max:120',
            'cooldown_hours' => 'nullable|integer|min:0|max:720',
            'dm_text' => ['nullable', 'string', 'max:'.Automation::DM_TEXT_MAX],
            'dm_subtitle' => 'nullable|string|max:'.Automation::CARD_SUBTITLE_MAX,
            'dm_image_url' => 'nullable|url|starts_with:https://|max:1024',
            'dm_button_label' => 'nullable|string|max:'.Automation::BUTTON_LABEL_MAX.'|required_with:dm_button_url',
            'dm_button_url' => 'nullable|url|required_with:dm_button_label',
        ]);

        $dmText = array_key_exists('dm_text', $data) ? $data['dm_text'] : $existing?->dm_text;
        $buttonUrl = array_key_exists('dm_button_url', $data) ? $data['dm_button_url'] : $existing?->dm_button_url;

        if ($buttonUrl && mb_strlen((string) $dmText) > Automation::CARD_TITLE_MAX) {
            $this->fail('With a button the DM is sent as a card, and Instagram limits the card text to '.Automation::CARD_TITLE_MAX.' characters. Shorten the message or remove the button.');
        }

        if (array_key_exists('name', $data) && trim((string) $data['name']) === '') {
            $data['name'] = 'Untitled';
        }

        return $data;
    }

    /**
     * Validate + normalize the `triggers[]` array. Returns null when the
     * request does not carry `triggers` at all (a partial update — e.g. an
     * MCP client changing only the DM — must not wipe them). A failure names
     * the offending trigger (`trigger_index`) so the builder can open it.
     *
     * @return array<int, array<string, mixed>>|null
     */
    protected function validateTriggers(Request $request, ?Automation $existing = null): ?array
    {
        if (! $request->has('triggers')) {
            return null;
        }

        $data = $request->validate([
            'triggers' => 'present|array|max:'.AutomationTrigger::MAX_PER_AUTOMATION,
            'triggers.*.id' => 'nullable|integer',
            'triggers.*.trigger_type' => ['required', Rule::in(AutomationTrigger::TYPES)],
            'triggers.*.enabled' => 'nullable|boolean',
            'triggers.*.label' => 'nullable|string|max:'.AutomationTrigger::LABEL_MAX,
            'triggers.*.post_match' => ['nullable', Rule::in(AutomationTrigger::POST_MATCHES)],
            'triggers.*.posts' => 'nullable|array|max:'.AutomationTrigger::MAX_POSTS,
            'triggers.*.posts.*.id' => 'required|string|max:64',
            'triggers.*.posts.*.media_type' => 'nullable|string|max:20',
            'triggers.*.posts.*.thumbnail_url' => 'nullable|string|max:1024',
            'triggers.*.posts.*.permalink' => 'nullable|string|max:1024',
            'triggers.*.posts.*.caption' => 'nullable|string|max:300',
            'triggers.*.include_replies' => 'nullable|boolean',
            'triggers.*.keyword_mode' => ['nullable', Rule::in(AutomationTrigger::KEYWORD_MODES)],
            'triggers.*.keywords' => 'nullable|array|max:'.AutomationTrigger::MAX_KEYWORDS,
            'triggers.*.keywords.*' => 'string|max:60',
            'triggers.*.reply_enabled' => 'nullable|boolean',
            'triggers.*.reply_texts' => 'nullable|array|max:'.AutomationTrigger::MAX_REPLY_TEXTS,
            'triggers.*.reply_texts.*' => 'string|max:2200',
        ]);

        $own = $existing ? $existing->triggers()->pluck('id')->all() : [];
        $out = [];

        // validate() rebuilds nested wildcard data key by key, so an item
        // without an `id` can land after one that has it: restore the order
        // the client sent before positions are assigned.
        $triggers = $data['triggers'];
        ksort($triggers);

        foreach (array_values($triggers) as $i => $trigger) {
            if (! empty($trigger['id']) && ! in_array((int) $trigger['id'], $own, true)) {
                $this->fail('That trigger does not belong to this automation.', $i);
            }
            $out[] = $this->normalizeTrigger($trigger, $i) + ['position' => $i];
        }

        return $out;
    }

    /**
     * Per-trigger rules: comment triggers need a post filter (and posts for
     * "specific"); only comment triggers may reply publicly; a keyword mode
     * other than "any" needs keywords; an enabled reply needs text.
     *
     * @param  array<string, mixed>  $t
     * @return array<string, mixed>
     */
    protected function normalizeTrigger(array $t, int $index): array
    {
        $type = $t['trigger_type'];
        $keywordMode = $t['keyword_mode'] ?? AutomationTrigger::KEYWORD_ANY;

        $row = [
            'id' => isset($t['id']) ? (int) $t['id'] : null,
            'trigger_type' => $type,
            'enabled' => array_key_exists('enabled', $t) ? (bool) $t['enabled'] : true,
            'label' => isset($t['label']) && trim((string) $t['label']) !== '' ? trim((string) $t['label']) : null,
            'include_replies' => false,
            'post_match' => null,
            'posts' => null,
            'keyword_mode' => $keywordMode,
            'keywords' => null,
            'reply_enabled' => false,
            'reply_texts' => null,
        ];

        if ($type === AutomationTrigger::TYPE_COMMENT) {
            $postMatch = $t['post_match'] ?? null;
            if (! $postMatch) {
                $this->fail('Choose which posts the trigger listens on (a specific post or any post).', $index);
            }
            if ($postMatch === AutomationTrigger::POST_MATCH_SPECIFIC && empty($t['posts'])) {
                $this->fail('Pick at least one post or reel, or switch to "any post or reel".', $index);
            }
            $row['post_match'] = $postMatch;
            $row['posts'] = $postMatch === AutomationTrigger::POST_MATCH_SPECIFIC ? array_values($t['posts']) : null;
            $row['include_replies'] = (bool) ($t['include_replies'] ?? false);

            if (! empty($t['reply_enabled'])) {
                $texts = array_values(array_filter(array_map('trim', $t['reply_texts'] ?? [])));
                if ($texts === []) {
                    $this->fail('Add the comment reply text (or turn the public reply off).', $index);
                }
                $row['reply_enabled'] = true;
                $row['reply_texts'] = $texts;
            }
        } elseif (! empty($t['reply_enabled'])) {
            $this->fail('Public replies are only available for comment triggers.', $index);
        }

        if ($keywordMode !== AutomationTrigger::KEYWORD_ANY) {
            $keywords = KeywordMatcher::normalizeList($t['keywords'] ?? []);
            if ($keywords === []) {
                $this->fail('Add at least one keyword, or switch to "any word".', $index);
            }
            $row['keywords'] = $keywords;
        }

        return $row;
    }

    /**
     * Make the automation's triggers match `$incoming`: rows with an id are
     * updated, rows without are created, and rows missing from the list are
     * deleted (their runs keep counting for the automation).
     *
     * @param  array<int, array<string, mixed>>  $incoming
     */
    protected function syncTriggers(Automation $automation, array $incoming): void
    {
        $keep = [];
        foreach ($incoming as $row) {
            $id = $row['id'];
            unset($row['id']);

            if ($id) {
                $trigger = $automation->triggers()->whereKey($id)->firstOrFail();
                $trigger->fill($row)->save();
            } else {
                $trigger = $automation->triggers()->create($row);
            }
            $keep[] = $trigger->id;
        }

        $automation->triggers()->whereNotIn('id', $keep)->delete();
    }

    /** Abort with the 422 shape the builder understands. */
    protected function fail(string $message, ?int $triggerIndex = null): never
    {
        $body = ['success' => false, 'message' => $message];
        if ($triggerIndex !== null) {
            $body += ['code' => 'trigger_invalid', 'trigger_index' => $triggerIndex];
        }

        abort(response()->json($body, 422));
    }

    protected function limit(): ?int
    {
        $plan = Auth::user()->activePlan() ?? Plan::where('name', Plan::FREE_PLAN)->where('is_active', true)->first();

        return $plan?->max_automations;
    }

    /** @return array<string, mixed> */
    protected function relations(): array
    {
        return ['socialAccount', 'triggers' => fn ($q) => $q->withStats()];
    }

    protected function reload(Automation $automation): Automation
    {
        return Automation::with($this->relations())->withStats()->findOrFail($automation->id);
    }

    /** @return array<string, mixed> */
    protected function serialize(Automation $a): array
    {
        $account = $a->socialAccount;
        $blockers = $a->goLiveBlockers();

        // array_merge, not +: toArray() already carries the loaded relations
        // (triggers, social_account) and the richer shapes below must win.
        return array_merge($a->toArray(), [
            'triggers' => $a->triggers->map(fn (AutomationTrigger $t) => $this->serializeTrigger($t))->values()->all(),
            'trigger_summary' => $a->triggerSummary(),
            'stats' => [
                'runs' => (int) ($a->runs_count ?? 0),
                'dms_sent' => (int) ($a->dms_sent_count ?? 0),
                'clicked' => (int) ($a->clicked_count ?? 0),
                'ctr' => $a->ctr(),
            ],
            'can_go_live' => $blockers === [],
            'go_live_blockers' => $blockers,
            'needs_reconnect' => ! $account || ! $account->canRunAutomations(),
            'social_account' => $account ? $this->serializeAccount($account) : null,
        ]);
    }

    /** @return array<string, mixed> */
    protected function serializeTrigger(AutomationTrigger $t): array
    {
        return array_merge($t->toArray(), [
            'label' => $t->displayLabel(),
            'summary' => $t->summary(),
            'stats' => [
                'runs' => (int) ($t->runs_count ?? 0),
                'dms_sent' => (int) ($t->dms_sent_count ?? 0),
                'clicked' => (int) ($t->clicked_count ?? 0),
                'ctr' => $t->ctr(),
            ],
        ]);
    }

    /** @return array<string, mixed> */
    protected function serializeAccount(SocialAccount $a): array
    {
        return [
            'id' => $a->id,
            'platform' => $a->platform,
            'username' => $a->username,
            'name' => $a->name,
            'avatar_url' => $a->avatar_url,
            'status' => $a->status,
            'token_valid' => $a->hasUsableCredentials(),
            'has_messaging_scopes' => $a->hasScopes(Automation::REQUIRED_IG_SCOPES),
            'missing_scopes' => $a->missingAutomationScopes(),
            'can_automate' => $a->canRunAutomations(),
            'webhook_subscribed_at' => $a->webhook_subscribed_at?->toISOString(),
        ];
    }

    protected function reconnectRequired(?SocialAccount $account): JsonResponse
    {
        return response()->json([
            'success' => false,
            'code' => 'reconnect_required',
            'message' => 'Reconnect your Instagram account to allow the comments and messages permissions automations need.',
            'social_account_id' => $account?->id,
            'missing_scopes' => $account?->missingAutomationScopes() ?? Automation::REQUIRED_IG_SCOPES,
        ], 422);
    }

    protected function ok(string $message, mixed $data = null, int $status = 200): JsonResponse
    {
        return response()->json(['success' => true, 'message' => $message, 'data' => $data], $status);
    }
}
