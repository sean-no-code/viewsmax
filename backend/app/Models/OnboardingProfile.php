<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Log;

/**
 * The first onboarding step: who the user is (persona), what they want from
 * ViewsMax (up to three goals), and an optional sentence in their own words. The slugs are the contract with the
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
        'ai_creator' => 'AI video creator',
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

    public const MAX_GOALS = 3;

    protected $fillable = [
        'user_id',
        'persona',
        'persona_other',
        'goals',
        'goals_other',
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

    /**
     * Save a user's answers (validated by OnboardingProfileRequest): one row
     * per user, replaced on repeat. Write-ins are kept only with "other".
     * $source is the signup flow that asked (a User::SIGNUP_SOURCE_* value).
     */
    public static function record(User $user, array $data, string $source): self
    {
        $profile = self::updateOrCreate(['user_id' => $user->id], [
            'persona' => $data['persona'],
            'persona_other' => $data['persona'] === 'other' ? trim($data['persona_other']) : null,
            'goals' => array_values($data['goals']),
            'goals_other' => in_array('other', $data['goals'], true) ? trim($data['goals_other']) : null,
            'note' => isset($data['note']) && trim($data['note']) !== '' ? trim($data['note']) : null,
        ]);

        Log::channel('onboarding')->info('Onboarding goals saved', [
            'user_id' => $user->id,
            'source' => $source,
            'persona' => $profile->persona,
            'persona_other' => $profile->persona_other,
            'goals' => $profile->goals,
            'goals_other' => $profile->goals_other,
            'note' => $profile->note,
            'repeat' => ! $profile->wasRecentlyCreated,
        ]);

        return $profile;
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
        ];
    }
}
