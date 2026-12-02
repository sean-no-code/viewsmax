<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A ManyChat-style automation: one or more triggers (someone comments on a
 * post / replies to a story / sends a DM, optionally containing keywords —
 * see AutomationTrigger) that all lead to ONE DM: text, or a card with a
 * tracked button.
 */
class Automation extends Model
{
    use SoftDeletes;

    /** @deprecated kept as aliases of AutomationTrigger's constants. */
    public const TRIGGER_COMMENT = AutomationTrigger::TYPE_COMMENT;
    public const TRIGGER_STORY_REPLY = AutomationTrigger::TYPE_STORY_REPLY;
    public const TRIGGER_DM = AutomationTrigger::TYPE_DM;
    public const TRIGGERS = AutomationTrigger::TYPES;
    public const POST_MATCH_SPECIFIC = AutomationTrigger::POST_MATCH_SPECIFIC;
    public const POST_MATCH_ANY = AutomationTrigger::POST_MATCH_ANY;
    public const POST_MATCHES = AutomationTrigger::POST_MATCHES;
    public const KEYWORD_ANY = AutomationTrigger::KEYWORD_ANY;
    public const KEYWORD_CONTAINS = AutomationTrigger::KEYWORD_CONTAINS;
    public const KEYWORD_EXACT = AutomationTrigger::KEYWORD_EXACT;
    public const KEYWORD_MODES = AutomationTrigger::KEYWORD_MODES;
    public const MAX_POSTS = AutomationTrigger::MAX_POSTS;
    public const MAX_KEYWORDS = AutomationTrigger::MAX_KEYWORDS;
    public const MAX_REPLY_TEXTS = AutomationTrigger::MAX_REPLY_TEXTS;

    public const STATUS_LIVE = 'live';
    public const STATUS_STOPPED = 'stopped';
    public const STATUSES = [self::STATUS_LIVE, self::STATUS_STOPPED];

    /** Instagram scopes the account must carry before an automation can run. */
    public const REQUIRED_IG_SCOPES = [
        'instagram_business_manage_comments',
        'instagram_business_manage_messages',
    ];

    /** Instagram messaging limits. */
    public const DM_TEXT_MAX = 1000;
    public const CARD_TITLE_MAX = 80;
    public const CARD_SUBTITLE_MAX = 80;
    public const BUTTON_LABEL_MAX = 20;

    protected $fillable = [
        'user_id',
        'social_account_id',
        'platform',
        'name',
        'status',
        'cooldown_hours',
        'dm_text',
        'dm_subtitle',
        'dm_image_url',
        'dm_button_label',
        'dm_button_url',
        'last_run_at',
        'last_error',
    ];

    protected $casts = [
        'cooldown_hours' => 'integer',
        'last_run_at' => 'datetime',
    ];

    protected $attributes = [
        'platform' => 'instagram',
        'name' => 'Untitled',
        'status' => self::STATUS_STOPPED,
        'cooldown_hours' => 24,
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function socialAccount(): BelongsTo
    {
        return $this->belongsTo(SocialAccount::class);
    }

    /** The "when" rows, in builder order. */
    public function triggers(): HasMany
    {
        return $this->hasMany(AutomationTrigger::class)->orderBy('position')->orderBy('id');
    }

    public function enabledTriggers(): HasMany
    {
        return $this->triggers()->where('enabled', true);
    }

    public function runs(): HasMany
    {
        return $this->hasMany(AutomationRun::class);
    }

    public function shortLinks(): HasMany
    {
        return $this->hasMany(ShortLink::class);
    }

    public function scopeLive(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_LIVE);
    }

    /**
     * Runs / DMs sent / clicked counts for the index. CTR = clicked / dms_sent
     * (per recipient, so it can never exceed 100%).
     */
    public function scopeWithStats(Builder $query): Builder
    {
        return $query->withCount([
            'runs',
            'runs as dms_sent_count' => fn (Builder $q) => $q->where('dm_status', AutomationRun::DM_SENT),
            'runs as clicked_count' => fn (Builder $q) => $q->whereNotNull('clicked_at'),
        ]);
    }

    public function isLive(): bool
    {
        return $this->status === self::STATUS_LIVE;
    }

    /** With a button the DM is sent as a card (title = dm_text, <= 80 chars). */
    public function hasButton(): bool
    {
        return filled($this->dm_button_url) && filled($this->dm_button_label);
    }

    /** clicked / dms_sent, or null when nothing was sent (needs withStats). */
    public function ctr(): ?float
    {
        $sent = (int) ($this->dms_sent_count ?? 0);
        if ($sent === 0) {
            return null;
        }

        return round(((int) ($this->clicked_count ?? 0)) / $sent, 4);
    }

    /**
     * What stops this automation going live. Empty = ready. Validation of
     * each trigger's own fields happens on save; this is the "is there
     * anything to run" check.
     *
     * @return array<int, string>
     */
    public function goLiveBlockers(): array
    {
        $triggers = $this->relationLoaded('triggers') ? $this->triggers : $this->triggers()->get();
        $blockers = [];

        if ($triggers->where('enabled', true)->isEmpty()) {
            $blockers[] = 'Add at least one trigger and switch it on.';
        }
        if (trim((string) $this->dm_text) === '') {
            $blockers[] = 'Write the message people will get.';
        }

        return $blockers;
    }

    /** One line for list rows: the first live trigger's summary, or a count. */
    public function triggerSummary(): string
    {
        $triggers = $this->relationLoaded('triggers') ? $this->triggers : $this->triggers()->get();
        $enabled = $triggers->where('enabled', true)->values();

        if ($enabled->isEmpty()) {
            return $triggers->isEmpty() ? 'No triggers yet' : 'All triggers switched off';
        }
        if ($enabled->count() === 1) {
            return $enabled->first()->summary();
        }

        return $enabled->count().' triggers';
    }
}
