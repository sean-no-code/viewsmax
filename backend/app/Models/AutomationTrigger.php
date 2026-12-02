<?php

namespace App\Models;

use App\Services\Automations\KeywordMatcher;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Arr;

/**
 * One "when" of an automation: someone comments on a post / replies to a
 * story / sends a DM, optionally containing keywords. An automation has one
 * or more triggers; they all lead to the automation's single DM. A comment
 * trigger may also post a public reply under the comment.
 */
class AutomationTrigger extends Model
{
    public const TYPE_COMMENT = 'comment';
    public const TYPE_STORY_REPLY = 'story_reply';
    public const TYPE_DM = 'dm';
    public const TYPES = [self::TYPE_COMMENT, self::TYPE_STORY_REPLY, self::TYPE_DM];

    /** Shown in the builder when the user has not named the trigger. */
    public const TYPE_LABELS = [
        self::TYPE_COMMENT => 'Post or Reel Comments',
        self::TYPE_STORY_REPLY => 'Story Replies',
        self::TYPE_DM => 'Direct Messages',
    ];

    public const POST_MATCH_SPECIFIC = 'specific';
    public const POST_MATCH_ANY = 'any';
    public const POST_MATCHES = [self::POST_MATCH_SPECIFIC, self::POST_MATCH_ANY];

    public const KEYWORD_ANY = 'any';
    public const KEYWORD_CONTAINS = 'contains';
    public const KEYWORD_EXACT = 'exact';
    public const KEYWORD_MODES = [self::KEYWORD_ANY, self::KEYWORD_CONTAINS, self::KEYWORD_EXACT];

    public const MAX_PER_AUTOMATION = 10;
    public const MAX_POSTS = 50;
    public const MAX_KEYWORDS = 30;
    public const MAX_REPLY_TEXTS = 5;
    public const LABEL_MAX = 80;

    protected $fillable = [
        'automation_id',
        'trigger_type',
        'enabled',
        'position',
        'label',
        'post_match',
        'posts',
        'include_replies',
        'keyword_mode',
        'keywords',
        'reply_enabled',
        'reply_texts',
    ];

    protected $casts = [
        'enabled' => 'boolean',
        'position' => 'integer',
        'posts' => 'array',
        'keywords' => 'array',
        'reply_texts' => 'array',
        'include_replies' => 'boolean',
        'reply_enabled' => 'boolean',
    ];

    protected $attributes = [
        'enabled' => true,
        'position' => 0,
        'keyword_mode' => self::KEYWORD_ANY,
    ];

    public function automation(): BelongsTo
    {
        return $this->belongsTo(Automation::class);
    }

    public function runs(): HasMany
    {
        return $this->hasMany(AutomationRun::class);
    }

    public function scopeEnabled(Builder $query): Builder
    {
        return $query->where('enabled', true);
    }

    /** Per-trigger runs / DMs sent / clicked, for the builder's trigger cards. */
    public function scopeWithStats(Builder $query): Builder
    {
        return $query->withCount([
            'runs',
            'runs as dms_sent_count' => fn (Builder $q) => $q->where('dm_status', AutomationRun::DM_SENT),
            'runs as clicked_count' => fn (Builder $q) => $q->whereNotNull('clicked_at'),
        ]);
    }

    public function isComment(): bool
    {
        return $this->trigger_type === self::TYPE_COMMENT;
    }

    /** The user's label, or "Post or Reel Comments #14". */
    public function displayLabel(): string
    {
        if (filled($this->label)) {
            return $this->label;
        }

        $type = self::TYPE_LABELS[$this->trigger_type] ?? ucfirst((string) $this->trigger_type);

        return $this->id ? "{$type} #{$this->id}" : $type;
    }

    /** @return array<int, string> */
    public function mediaIds(): array
    {
        return collect($this->posts ?? [])
            ->map(fn ($post) => is_array($post) ? ($post['id'] ?? null) : $post)
            ->filter()
            ->map(fn ($id) => (string) $id)
            ->values()
            ->all();
    }

    /** Comment trigger: does this event's media fall under the post filter? */
    public function matchesMedia(?string $mediaId): bool
    {
        if (! $this->isComment() || $this->post_match !== self::POST_MATCH_SPECIFIC) {
            return true;
        }

        return $mediaId !== null && in_array((string) $mediaId, $this->mediaIds(), true);
    }

    /** The matched keyword ("*" for any), or null when the text doesn't match. */
    public function matchKeyword(?string $text): ?string
    {
        return KeywordMatcher::match($this->keyword_mode, $this->keywords ?? [], $text);
    }

    /** One of reply_texts at random — identical replies get flagged as spam. */
    public function pickReplyText(): ?string
    {
        $texts = array_values(array_filter(array_map('trim', $this->reply_texts ?? [])));

        return $texts ? Arr::random($texts) : null;
    }

    /**
     * Match priority when several live triggers fit one event: a specific
     * post beats "any post", keywords beat "any word". Higher wins.
     */
    public function specificity(): int
    {
        $score = 0;
        if ($this->isComment() && $this->post_match === self::POST_MATCH_SPECIFIC) {
            $score += 2;
        }
        if ($this->keyword_mode !== self::KEYWORD_ANY) {
            $score += 1;
        }

        return $score;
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

    /** "User comments on a specific Post or Reel and comment contains price, link". */
    public function summary(): string
    {
        $keywords = implode(', ', $this->keywords ?? []);
        $condition = match ($this->keyword_mode) {
            self::KEYWORD_CONTAINS => $keywords !== '' ? " and {subject} contains {$keywords}" : '',
            self::KEYWORD_EXACT => $keywords !== '' ? " and {subject} is exactly {$keywords}" : '',
            default => '',
        };

        return match ($this->trigger_type) {
            self::TYPE_COMMENT => 'User comments on '
                .($this->post_match === self::POST_MATCH_SPECIFIC ? 'a specific Post or Reel' : 'any Post or Reel')
                .str_replace('{subject}', 'comment', $condition),
            self::TYPE_STORY_REPLY => 'User replies to any Story'.str_replace('{subject}', 'message', $condition),
            default => 'User sends a DM'.str_replace('{subject}', 'message', $condition),
        };
    }
}
