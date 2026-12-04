<?php

namespace App\Http\Requests;

use App\Models\OnboardingProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * The onboarding goals step, shared by both signup flows: the SPA wizard
 * (POST /api/onboarding/profile, JSON 422 on error) and the agent flow's
 * /register/goals page (redirect back with errors).
 */
class OnboardingProfileRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'persona' => ['required', Rule::in(array_keys(OnboardingProfile::PERSONAS))],
            'persona_other' => ['nullable', 'string', 'max:120', 'required_if:persona,other'],
            'goals' => ['required', 'array', 'min:1', 'max:'.OnboardingProfile::MAX_GOALS],
            'goals.*' => ['distinct', Rule::in(array_keys(OnboardingProfile::GOALS))],
            'goals_other' => ['nullable', 'string', 'max:120', Rule::requiredIf(in_array('other', (array) $this->input('goals'), true))],
            'note' => ['nullable', 'string', 'max:400'],
        ];
    }

    public function messages(): array
    {
        return [
            'persona.required' => 'Pick the option that describes you best.',
            'persona_other.required_if' => 'Tell us in a few words who you are.',
            'goals.required' => 'Pick at least one goal.',
            'goals.max' => 'Pick up to '.OnboardingProfile::MAX_GOALS.' goals.',
            'goals_other.required' => 'Tell us what else you are after.',
        ];
    }
}
