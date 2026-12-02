<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * The first onboarding step: who the user is (persona), what they want from
 * ViewsMax (up to three goals), roughly how big their audience is, and an
 * optional sentence in their own words. The slugs are the contract with the
 * SPA (src/lib/onboarding.ts) and are what the report command counts; the
 * labels here are for the MCP instructions and the console.
 *
 * Read by: the `onboarding:goals` report, the MCP server's "About this user"
 * paragraph (ViewsMaxServer::boot), and the SPA's landing page after
 * onboarding (persona → Outliers / Offers / Post).
 */
class OnboardingProfile extends Model
{
    use HasFactory;

    public const PERSONAS = [
        'creator' => 'creator / personal brand',
        'clipper' => 'clipper (reposts or clips other people\'s content)',
        'affiliate' => 'affiliate or UGC marketer',
        'business' => 'business or brand owner',
        'agency' => 'agency or freelancer managing clients',
        'other' => 'other',
    ];

    public const GOALS = [
        'grow_audience' => 'grow their audience',
        'proven_ideas' => 'find proven ideas before posting',
        'post_consistently' => 'post consistently and save time',
        'monetize_deals' => 'make money from affiliate deals and sponsorships',
        'sell_product' => 'sell their own product or service',
        'get_leads' => 'get leads or clients',
        'manage_accounts' => 'manage several accounts or clients',
        'other' => 'other',
    ];

    public const STAGES = [
        'starting' => 'just starting (under 1k followers)',
        'growing' => 'growing (1k to 10k followers)',
        'established' => 'established (10k to 100k followers)',
        'large' => 'large (100k+ followers)',
    ];

    public const MAX_GOALS = 3;

    protected $fillable = [
        'user_id',
        'persona',
        'persona_other',
        'goals',
        'goals_other',
        'stage',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'goals' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Persona label, with the write-in when they picked "other". */
    public function personaLabel(): string
    {
        return $this->persona === 'other' && $this->persona_other
            ? $this->persona_other
            : self::PERSONAS[$this->persona] ?? $this->persona;
    }

    /** Goal labels in the order chosen, with the write-in in place of "other". */
    public function goalLabels(): array
    {
        return array_map(
            fn (string $goal) => $goal === 'other' && $this->goals_other
                ? $this->goals_other
                : self::GOALS[$goal] ?? $goal,
            $this->goals ?? [],
        );
    }

    /**
     * One paragraph for an AI agent working on this user's behalf (appended
     * to the MCP server instructions), so its first suggestion fits them.
     */
    public function agentSummary(): string
    {
        $parts = ["About this user: they describe themselves as a {$this->personaLabel()}"];
        if ($goals = $this->goalLabels()) {
            $parts[] = 'they want to '.implode(', ', $goals);
        }
        if ($this->stage && isset(self::STAGES[$this->stage])) {
            $parts[] = 'their audience is '.self::STAGES[$this->stage];
        }
        $summary = implode('; ', $parts).'.';
        if ($this->note) {
            $summary .= ' In their own words, a win in the next 90 days would be: "'.trim($this->note).'".';
        }

        return $summary.' Lead with the features that serve those goals.';
    }

    /** Compact shape for the SPA's user payload (resume + landing page). */
    public function toApiArray(): array
    {
        return [
            'persona' => $this->persona,
            'goals' => $this->goals ?? [],
            'stage' => $this->stage,
        ];
    }
}
