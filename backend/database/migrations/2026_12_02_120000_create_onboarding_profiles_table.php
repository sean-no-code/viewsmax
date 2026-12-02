<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Who the user is and what they want from ViewsMax, answered on the first
// onboarding step (App\Models\OnboardingProfile). One row per user.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('onboarding_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('persona', 40);
            $table->string('persona_other', 120)->nullable();
            $table->json('goals');
            $table->string('goals_other', 120)->nullable();
            $table->string('stage', 20)->nullable();
            $table->string('note', 400)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('onboarding_profiles');
    }
};
