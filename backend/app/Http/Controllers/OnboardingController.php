<?php

namespace App\Http\Controllers;

use App\Models\OnboardingProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class OnboardingController extends Controller
{
    /**
     * Mark onboarding complete. Server-side gate: the user must have added a
     * card (User::canCompleteOnboarding — an active/trialing plan, or a
     * promotional customer's open window). Connecting an account is optional —
     * users may skip that step during onboarding — so it is not required here.
     */
    public function complete(Request $request)
    {
        $user = $request->user();

        if (! $user->canCompleteOnboarding()) {
            return response()->json([
                'message' => 'Add payment to finish setting up your account.',
            ], 422);
        }

        if (is_null($user->onboarding_completed_at)) {
            $user->forceFill(['onboarding_completed_at' => now()])->save();
        }

        $user->load(['roles', 'plans']);

        return response()->json([
            'success' => true,
            'data' => [
                'user' => $user->apiPayload(),
            ],
        ]);
    }

    /**
     * Save the goals step (who they are, what they want, audience size, a
     * sentence in their own words). Answered before the card, so it is open
     * to a user without one (EnsureAccessActive::ONBOARDING_PATTERNS) and
     * can be re-submitted: one row per user, replaced on repeat.
     */
    public function profile(Request $request)
    {
        $data = $request->validate([
            'persona' => ['required', Rule::in(array_keys(OnboardingProfile::PERSONAS))],
            'persona_other' => ['nullable', 'string', 'max:120', 'required_if:persona,other'],
            'goals' => ['required', 'array', 'min:1', 'max:'.OnboardingProfile::MAX_GOALS],
            'goals.*' => ['distinct', Rule::in(array_keys(OnboardingProfile::GOALS))],
            'goals_other' => ['nullable', 'string', 'max:120', Rule::requiredIf(in_array('other', (array) $request->input('goals'), true))],
            'stage' => ['nullable', Rule::in(array_keys(OnboardingProfile::STAGES))],
            'note' => ['nullable', 'string', 'max:400'],
        ]);

        $user = $request->user();

        $profile = OnboardingProfile::updateOrCreate(['user_id' => $user->id], [
            'persona' => $data['persona'],
            'persona_other' => $data['persona'] === 'other' ? trim($data['persona_other']) : null,
            'goals' => array_values($data['goals']),
            'goals_other' => in_array('other', $data['goals'], true) ? trim($data['goals_other']) : null,
            'stage' => $data['stage'] ?? null,
            'note' => isset($data['note']) && trim($data['note']) !== '' ? trim($data['note']) : null,
        ]);

        Log::channel('onboarding')->info('Onboarding goals saved', [
            'user_id' => $user->id,
            'persona' => $profile->persona,
            'persona_other' => $profile->persona_other,
            'goals' => $profile->goals,
            'goals_other' => $profile->goals_other,
            'stage' => $profile->stage,
            'note' => $profile->note,
            'repeat' => ! $profile->wasRecentlyCreated,
        ]);

        return response()->json([
            'success' => true,
            'data' => ['profile' => $profile->toApiArray()],
        ]);
    }
}
