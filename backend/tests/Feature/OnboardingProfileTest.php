<?php

namespace Tests\Feature;

use App\Models\OnboardingProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

/**
 * The onboarding goals step: who the user is, what they want (up to three
 * goals), audience size and a note. Saved before the card, so it has to be
 * open to a user without one; one row per user; surfaced in the user
 * payload (SPA resume + landing page), the MCP instructions and the
 * onboarding:goals report.
 */
class OnboardingProfileTest extends TestCase
{
    use RefreshDatabase;

    private function headers(User $user): array
    {
        return [
            'Authorization' => 'Bearer '.$user->createToken('test')->plainTextToken,
            'Accept' => 'application/json',
        ];
    }

    public function test_saves_the_goals_step_before_any_card_and_surfaces_it_in_the_user_payload(): void
    {
        Log::shouldReceive('channel')->with('onboarding')->once()->andReturnSelf();
        Log::shouldReceive('info')->once()->withArgs(fn ($message, $context) => $message === 'Onboarding goals saved'
            && $context['persona'] === 'affiliate'
            && $context['goals'] === ['monetize_deals', 'grow_audience']
            && $context['repeat'] === false);

        $user = User::factory()->create(); // no plan, no card: still mid-onboarding

        $this->postJson('/api/onboarding/profile', [
            'persona' => 'affiliate',
            'goals' => ['monetize_deals', 'grow_audience'],
            'stage' => 'growing',
            'note' => '  First $1k month from TikTok Shop.  ',
        ], $this->headers($user))
            ->assertOk()
            ->assertJsonPath('data.profile.persona', 'affiliate')
            ->assertJsonPath('data.profile.goals', ['monetize_deals', 'grow_audience']);

        $profile = $user->fresh()->onboardingProfile;
        $this->assertSame('First $1k month from TikTok Shop.', $profile->note);
        $this->assertSame('growing', $profile->stage);

        $this->assertSame(
            ['persona' => 'affiliate', 'goals' => ['monetize_deals', 'grow_audience'], 'stage' => 'growing'],
            $user->fresh()->apiPayload()['onboarding_profile'],
        );
    }

    public function test_payload_has_no_profile_until_the_step_is_answered(): void
    {
        $this->assertNull(User::factory()->create()->apiPayload()['onboarding_profile']);
    }

    public function test_validates_persona_goals_and_other_write_ins(): void
    {
        $user = User::factory()->create();
        $h = $this->headers($user);

        $this->postJson('/api/onboarding/profile', ['persona' => 'ninja', 'goals' => ['grow_audience']], $h)
            ->assertStatus(422)->assertJsonValidationErrors(['persona']);

        $this->postJson('/api/onboarding/profile', ['persona' => 'creator', 'goals' => []], $h)
            ->assertStatus(422)->assertJsonValidationErrors(['goals']);

        $this->postJson('/api/onboarding/profile', [
            'persona' => 'creator', 'goals' => ['grow_audience', 'proven_ideas', 'post_consistently', 'get_leads'],
        ], $h)->assertStatus(422)->assertJsonValidationErrors(['goals']);

        $this->postJson('/api/onboarding/profile', ['persona' => 'creator', 'goals' => ['grow_audience', 'grow_audience']], $h)
            ->assertStatus(422)->assertJsonValidationErrors(['goals.0']);

        $this->postJson('/api/onboarding/profile', ['persona' => 'other', 'goals' => ['grow_audience']], $h)
            ->assertStatus(422)->assertJsonValidationErrors(['persona_other']);

        $this->postJson('/api/onboarding/profile', ['persona' => 'creator', 'goals' => ['other']], $h)
            ->assertStatus(422)->assertJsonValidationErrors(['goals_other']);

        $this->postJson('/api/onboarding/profile', ['persona' => 'creator', 'goals' => ['grow_audience'], 'stage' => 'huge'], $h)
            ->assertStatus(422)->assertJsonValidationErrors(['stage']);

        $this->assertDatabaseCount('onboarding_profiles', 0);
    }

    public function test_resubmitting_replaces_the_row_and_drops_stale_write_ins(): void
    {
        $user = User::factory()->create();
        $h = $this->headers($user);

        $this->postJson('/api/onboarding/profile', [
            'persona' => 'other', 'persona_other' => 'Podcaster', 'goals' => ['other'], 'goals_other' => 'Book guests',
        ], $h)->assertOk();

        $this->postJson('/api/onboarding/profile', [
            'persona' => 'creator', 'persona_other' => 'Podcaster', 'goals' => ['grow_audience'], 'goals_other' => 'Book guests',
        ], $h)->assertOk();

        $this->assertDatabaseCount('onboarding_profiles', 1);
        $profile = OnboardingProfile::sole();
        $this->assertSame('creator', $profile->persona);
        $this->assertNull($profile->persona_other);
        $this->assertNull($profile->goals_other);
    }

    public function test_requires_authentication(): void
    {
        $this->postJson('/api/onboarding/profile', ['persona' => 'creator', 'goals' => ['grow_audience']])
            ->assertStatus(401);
    }

    public function test_agent_summary_reads_as_one_paragraph(): void
    {
        $profile = OnboardingProfile::factory()->make([
            'persona' => 'other', 'persona_other' => 'Podcaster',
            'goals' => ['get_leads', 'other'], 'goals_other' => 'book better guests',
            'stage' => 'established', 'note' => 'Land two sponsors.',
        ]);

        $this->assertSame(
            'About this user: they describe themselves as a Podcaster; they want to get leads or clients, book better guests; '
            .'their audience is established (10k to 100k followers). In their own words, a win in the next 90 days would be: '
            .'"Land two sponsors.". Lead with the features that serve those goals.',
            $profile->agentSummary(),
        );
    }

    public function test_mcp_instructions_carry_the_profile_when_present(): void
    {
        $user = User::factory()->create();
        $login = $user->createToken('mobile-app')->plainTextToken;
        $key = $this->withHeaders(['Authorization' => 'Bearer '.$login])
            ->postJson('/api/user/api-key/rotate', ['access' => 'full'])
            ->json('data.key');

        $initialize = fn () => $this->withHeaders(['Authorization' => 'Bearer '.$key, 'Accept' => 'application/json'])
            ->postJson('/api/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'initialize', 'params' => [
                'protocolVersion' => '2025-06-18', 'capabilities' => [], 'clientInfo' => ['name' => 't', 'version' => '1'],
            ]])->json('result.instructions');

        $this->assertStringNotContainsString('About this user', $initialize());

        OnboardingProfile::factory()->create(['user_id' => $user->id, 'persona' => 'clipper', 'goals' => ['grow_audience']]);

        $instructions = $initialize();
        $this->assertStringContainsString('About this user: they describe themselves as a clipper', $instructions);
        $this->assertStringContainsString('they want to grow their audience', $instructions);
    }

    public function test_report_counts_answers_and_lists_write_ins(): void
    {
        OnboardingProfile::factory()->create(['persona' => 'creator', 'goals' => ['grow_audience', 'proven_ideas'], 'stage' => 'starting']);
        OnboardingProfile::factory()->create(['persona' => 'creator', 'goals' => ['grow_audience'], 'stage' => null, 'note' => 'Hit 10k.']);
        OnboardingProfile::factory()->create([
            'persona' => 'other', 'persona_other' => 'Podcaster', 'goals' => ['other'], 'goals_other' => 'Book guests',
            'created_at' => now()->subDays(60),
        ]);

        $this->artisan('onboarding:goals', ['--days' => 30])
            ->expectsOutputToContain('2 answers (last 30 days)')
            ->expectsOutputToContain('Hit 10k.')
            ->doesntExpectOutputToContain('Podcaster')
            ->assertSuccessful();

        $this->artisan('onboarding:goals', ['--days' => 0])
            ->expectsOutputToContain('3 answers (all time)')
            ->expectsOutputToContain('Podcaster')
            ->expectsOutputToContain('Book guests')
            ->assertSuccessful();

        $this->artisan('onboarding:goals')->assertSuccessful();
    }
}
