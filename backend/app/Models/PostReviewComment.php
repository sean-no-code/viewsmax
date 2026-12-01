<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One entry in a post's internal review thread: a comment, or a decision
 * (approved / changes requested). Written by an agency member (user_id), or
 * by a client on the no-login review link (user_id null, author_name).
 */
class PostReviewComment extends Model
{
    public const KIND_COMMENT = 'comment';

    public const KIND_APPROVED = 'approved';

    public const KIND_CHANGES_REQUESTED = 'changes_requested';

    public const DECISIONS = [self::KIND_APPROVED, self::KIND_CHANGES_REQUESTED];

    protected $fillable = ['post_id', 'user_id', 'author_name', 'kind', 'body'];

    public function post(): BelongsTo
    {
        return $this->belongsTo(Post::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function authorName(): string
    {
        return $this->user?->name ?: ($this->author_name ?: 'Client');
    }

    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'kind' => $this->kind,
            'body' => $this->body,
            'author' => [
                'id' => $this->user_id,
                'name' => $this->authorName(),
                'external' => $this->user_id === null,
            ],
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
