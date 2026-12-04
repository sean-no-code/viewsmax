<?php

namespace App\Http\Controllers;

use App\Http\Requests\OnboardingProfileRequest;
use App\Models\OnboardingProfile;
use App\Models\User;
use Illuminate\Http\Request;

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
     * Save the goals step (who they are, what they want, a sentence in their
     * own words). Answered before the card, so it is open
     * to a user without one (EnsureAccessActive::ONBOARDING_PATTERNS) and
     * can be re-submitted: one row per user, replaced on repeat.
     */
    public function profile(OnboardingProfileRequest $request)
    {
        $profile = OnboardingProfile::record($request->user(), $request->validated(), User::SIGNUP_SOURCE_APP);

        return response()->json([
            'success' => true,
            'data' => ['profile' => $profile->toApiArray()],
        ]);
    }
}
