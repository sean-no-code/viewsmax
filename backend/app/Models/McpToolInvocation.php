<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Audit log of MCP tool calls: who ran what tool with which arguments, what
 * it answered, and whether it errored (plus the error text). `outcome` is the
 * kind of result (an App\Mcp\Reply constant), with how long the call took,
 * the size of the response and the client that made it, so `mcp:report` can
 * say which tools fail and why. Append-only — rows are never updated. Kept 30 days (MassPrunable, pruned daily by the
 * scheduler's model:prune).
 */
class McpToolInvocation extends Model
{
    use MassPrunable;

    public const UPDATED_AT = null;

    protected $fillable = [
        'user_id',
        'tool',
        'arguments',
        'is_error',
        'outcome',
        'error',
        'response',
        'duration_ms',
        'response_bytes',
        'auth_mode',
        'client',
    ];

    protected function casts(): array
    {
        return [
            'arguments' => 'array',
            'is_error' => 'boolean',
        ];
    }

    public function prunable(): Builder
    {
        return static::where('created_at', '<', now()->subDays(30));
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
