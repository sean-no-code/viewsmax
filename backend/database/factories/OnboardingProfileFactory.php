<?php

namespace Database\Factories;

use App\Models\OnboardingProfile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<OnboardingProfile> */
class OnboardingProfileFactory extends Factory
{
    protected $model = OnboardingProfile::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'persona' => 'creator',
            'goals' => ['grow_audience', 'proven_ideas'],
            'stage' => 'growing',
            'note' => null,
        ];
    }
}
