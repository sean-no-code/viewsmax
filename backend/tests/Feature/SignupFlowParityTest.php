<?php

namespace Tests\Feature;

use App\Mail\VerifyEmailMail;
use App\Models\Plan;
use App\Models\Role;
use App\Models\User;
use App\Services\StripeService;
use App\Support\UserAccess;
use Laravel\Passport\ClientRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

/**
 * The two signup flows side by side with SIGNUP_CARD_REQUIRED=true: the SPA
 * (POST /api/register → onboarding wizard → card) and the agent flow on the
 * API host (/register → verify → setup → /register/billing → consent). Same
 * starting point, same card, so each pair should end in the same state.
 */
class SignupFlowParityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-11-14 10:00:00');
        Mail::fake();
        Http::fake();
        Role::firstOrCreate(['name' => 'customer'], ['display_name' => 'Customer']);
        config(['free_trial.card_required' => true]);
        Plan::create([
            'name' => 'starter', 'display_name' => 'Starter', 'price' => 29, 'currency' => 'USD',
            'is_active' => true, 'stripe_price_id' => 'price_starter',
        ]);
    }

    private function appSignup(): User
    {
        $this->postJson('/api/register', [
            'name' => 'App User', 'email' => 'app@example.com',
            'password' => 'password123', 'password_confirmation' => 'password123',
        ])->assertCreated();

        $user = User::where('email', 'app@example.com')->sole();
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function agentSignup(bool $answerGoals = true): User
    {
        $this->post('/register', [
            'name' => 'Agent User', 'email' => 'agent@example.com',
            'password' => 'password123', 'password_confirmation' => 'password123',
        ])->assertRedirect(route('register.verify'));

        $mail = Mail::sent(VerifyEmailMail::class, fn ($m) => $m->hasTo('agent@example.com'))->last();
        $this->get($mail->verifyUrl)->assertRedirect(route('register.goals'));
        if ($answerGoals) {
            $this->post(route('register.goals'), self::GOALS)->assertRedirect(route('register.setup'));
        }

        return User::where('email', 'agent@example.com')->sole();
    }

    private const GOALS = ['persona' => 'creator', 'goals' => ['grow_audience']];

    /** The SPA wizard's first step. */
    private function appAnswersGoals(array $headers): void
    {
        $this->withHeaders($headers)->postJson('/api/onboarding/profile', self::GOALS)->assertOk();
    }

    /** A pending AI-agent connection (the consent screen the agent flow ends on). */
    private function authorizeUrl(): string
    {
        $client = app(ClientRepository::class)->createAuthorizationCodeGrantClient('Claude', ['https://example.test/callback'], confidential: false);

        return '/oauth/authorize?'.http_build_query([
            'client_id' => $client->id,
            'redirect_uri' => 'https://example.test/callback',
            'response_type' => 'code',
            'scope' => 'mcp',
            'code_challenge' => str_repeat('x', 43),
            'code_challenge_method' => 'S256',
        ]);
    }

    /**
     * What a signup ends up as, in the fields both flows must agree on: the
     * SPA's user payload, the access rule, and the background-work scope.
     */
    private function outcome(User $user): array
    {
        $user = $user->fresh();
        $payload = $user->apiPayload();

        return [
            'verified' => $payload['email_verified_at'] !== null,
            'onboarded' => $payload['onboarding_completed_at'] !== null,
            'onboarding_profile' => $payload['onboarding_profile'],
            'has_active_plan' => $payload['has_active_plan'],
            'access_expired' => $payload['access_expired'],
            'window_days' => (int) round(now()->diffInDays($user->promo_expires_at)),
            'roles' => $user->roles->pluck('name')->sort()->values()->all(),
            'denial' => UserAccess::denial($user)?->code,
            'with_access' => User::withAccess()->whereKey($user->id)->exists(),
        ];
    }

    private function assertSameOutcome(User $app, User $agent, string $step): void
    {
        $this->assertSame($this->outcome($app), $this->outcome($agent), "app and agent signups differ {$step}");
    }

    /**
     * The agent flow from the consent screen, as a user coming back from
     * Claude meets it: sent through whatever onboarding is left, then let in.
     */
    private function agentFinishesAtConsent(User $agent, string $authorizeUrl): void
    {
        // A browser, not the SPA's JSON client (whose Accept header would stop
        // Laravel remembering the consent screen as the intended URL).
        $this->flushHeaders();
        $this->actingAs($agent, 'web')->get($authorizeUrl)->assertRedirect(route('register.setup'));
        $this->assertNull($agent->fresh()->onboarding_completed_at, 'consent must not be reached unfinished');
        $location = $this->actingAs($agent, 'web')->get(route('register.continue'))->headers->get('Location');
        $this->assertSame(parse_url($authorizeUrl, PHP_URL_PATH), parse_url((string) $location, PHP_URL_PATH));
        $this->actingAs($agent, 'web')->get($authorizeUrl)->assertOk();
    }

    private function headers(User $user): array
    {
        $token = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password123'])
            ->assertOk()->json('data.token');

        return ['Authorization' => 'Bearer '.$token, 'Accept' => 'application/json'];
    }

    private function stripeTrialing(int $times = 1): void
    {
        $this->mock(StripeService::class, function ($mock) use ($times) {
            $mock->shouldReceive('attachPaymentMethod')->times($times);
            $mock->shouldReceive('createSubscription')->times($times)->andReturnUsing(fn ($user) => [
                'id' => 'sub_'.$user->id, 'status' => 'trialing',
                'trial_end' => $user->promo_expires_at->getTimestamp(),
                'current_period_end' => $user->promo_expires_at->getTimestamp(),
            ]);
        });
    }

    /** Everything the SPA does after the card: subscribe, then finish the wizard. */
    private function appAddsCard(User $user, array $headers): void
    {
        $this->withHeaders($headers)->postJson('/api/billing/stripe/subscribe', [
            'payment_method_id' => 'pm_card', 'price_id' => 'price_starter',
        ])->assertOk();
        $this->withHeaders($headers)->postJson('/api/onboarding/complete')->assertOk();
    }

    /** Everything the agent flow does after the card: the billing POST, then continue to consent. */
    private function agentAddsCard(User $user): void
    {
        $this->actingAs($user, 'web')
            ->post(route('register.billing'), ['payment_method_id' => 'pm_card', 'price_id' => 'price_starter'])
            ->assertRedirect(route('register.continue'));
        $this->actingAs($user, 'web')->get(route('register.continue'))->assertRedirect();
    }

    public function test_no_card_neither_flow_gets_in(): void
    {
        $app = $this->appSignup();
        $agent = $this->agentSignup();

        // Agent flow: continue (and so the consent screen) is held at the card step.
        $this->actingAs($agent, 'web')->get(route('register.continue'))->assertRedirect(route('register.billing'));

        foreach ([$app, $agent] as $user) {
            $headers = $this->headers($user);
            $this->withHeaders($headers)->postJson('/api/onboarding/complete')->assertStatus(422);
            $this->withHeaders($headers)->getJson('/api/posts')
                ->assertStatus(402)->assertJsonPath('code', 'payment_required');
            $this->assertNull($user->fresh()->onboarding_completed_at, $user->signup_source);
            $this->assertFalse(User::withAccess()->whereKey($user->id)->exists(), $user->signup_source);
        }
    }

    public function test_with_a_card_both_flows_end_onboarded(): void
    {
        $this->stripeTrialing(2);
        $app = $this->appSignup();
        $agent = $this->agentSignup();

        $this->appAddsCard($app, $this->headers($app));
        $this->agentAddsCard($agent);

        $this->assertNotNull($app->fresh()->onboarding_completed_at, 'app signup is stamped');
        $this->assertNotNull($agent->fresh()->onboarding_completed_at, 'agent signup is stamped');
    }

    public function test_with_the_switch_off_both_flows_end_onboarded_without_a_card(): void
    {
        config(['free_trial.card_required' => false]);
        $app = $this->appSignup();
        $agent = $this->agentSignup();

        $this->withHeaders($this->headers($app))->postJson('/api/onboarding/complete')->assertOk();
        $this->actingAs($agent, 'web')->get(route('register.continue'))->assertRedirect();

        $this->assertNotNull($app->fresh()->onboarding_completed_at, 'app signup is stamped');
        $this->assertNotNull($agent->fresh()->onboarding_completed_at, 'agent signup is stamped');
    }

    public function test_after_the_card_the_spa_lets_both_into_the_dashboard(): void
    {
        $this->stripeTrialing(2);
        $app = $this->appSignup();
        $agent = $this->agentSignup();
        $this->appAddsCard($app, $this->headers($app));
        $this->agentAddsCard($agent);

        // OnboardingGate / Auth.tsx send anyone with a null onboarding_completed_at back to /onboarding.
        foreach ([$app, $agent] as $user) {
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password123'])
                ->assertOk()
                ->assertJsonPath('data.user.has_active_plan', true)
                ->assertJson(fn ($json) => $json->whereType('data.user.onboarding_completed_at', 'string')->etc());
        }
    }

    public function test_cancelling_the_trial_inside_the_window_ends_in_the_same_place(): void
    {
        $this->stripeTrialing(2);
        $app = $this->appSignup();
        $agent = $this->agentSignup();
        $this->appAddsCard($app, $this->headers($app));
        $this->agentAddsCard($agent);

        // The subscription is cancelled on day 2 (customer portal / webhook); the window runs to day 7.
        Carbon::setTestNow('2026-11-16 10:00:00');
        foreach ([$app, $agent] as $user) {
            $user->plans()->updateExistingPivot($user->plans()->first()->id, ['status' => 'canceled']);
        }

        $codes = collect([$app, $agent])->mapWithKeys(fn (User $u) => [
            $u->signup_source => $this->withHeaders($this->headers($u))->getJson('/api/posts')->json('code') ?? 'ok',
        ])->all();

        $this->assertSame($codes['app'], $codes['agent'], 'outcome per flow: '.json_encode($codes));
    }

    public function test_card_free_both_flows_match_at_every_step(): void
    {
        config(['free_trial.card_required' => false]);
        $authorizeUrl = $this->authorizeUrl();
        $app = $this->appSignup();
        $agent = $this->agentSignup(answerGoals: false);
        $appHeaders = $this->headers($app);
        $this->assertSameOutcome($app, $agent, 'after signup and verification');

        $this->appAnswersGoals($appHeaders);
        $this->actingAs($agent, 'web')->post(route('register.goals'), self::GOALS)->assertRedirect(route('register.setup'));
        $this->assertSameOutcome($app, $agent, 'after the goals step');
        $this->assertFalse($this->outcome($agent)['onboarded']);

        $this->withHeaders($appHeaders)->postJson('/api/onboarding/complete')->assertOk();
        $this->agentFinishesAtConsent($agent, $authorizeUrl);
        $this->assertSameOutcome($app, $agent, 'after finishing onboarding');
        $this->assertTrue($this->outcome($agent)['onboarded']);
        $this->assertFalse($this->outcome($agent)['has_active_plan'], 'card-free: nobody added a card');
    }

    public function test_card_free_agent_signup_going_straight_back_to_claude_is_sent_through_onboarding(): void
    {
        // Verify, then return to Claude and press connect again without
        // finishing setup: the consent screen must not let them past unfinished.
        config(['free_trial.card_required' => false]);
        $authorizeUrl = $this->authorizeUrl();
        $agent = $this->agentSignup(answerGoals: false);

        $this->actingAs($agent, 'web')->get($authorizeUrl)->assertRedirect(route('register.goals'));
        $this->actingAs($agent, 'web')->post(route('register.goals'), self::GOALS)->assertRedirect(route('register.setup'));
        $this->agentFinishesAtConsent($agent, $authorizeUrl);
        $this->assertNotNull($agent->fresh()->onboarding_completed_at);
    }

    public function test_card_required_both_flows_match_at_every_step(): void
    {
        $this->stripeTrialing(2);
        $app = $this->appSignup();
        $agent = $this->agentSignup(answerGoals: false);
        $appHeaders = $this->headers($app);
        $this->assertSameOutcome($app, $agent, 'after signup and verification');

        $this->appAnswersGoals($appHeaders);
        $this->actingAs($agent, 'web')->post(route('register.goals'), self::GOALS)->assertRedirect(route('register.setup'));
        $this->assertSameOutcome($app, $agent, 'after the goals step');

        $this->appAddsCard($app, $appHeaders);
        $this->agentAddsCard($agent);
        $this->assertSameOutcome($app, $agent, 'after adding a card');
        $this->assertTrue($this->outcome($agent)['onboarded']);
    }

    public function test_agent_signup_with_a_card_but_not_finished_is_sent_back_from_consent(): void
    {
        $authorizeUrl = $this->authorizeUrl();
        $agent = $this->agentSignup();
        $agent->plans()->attach(Plan::where('name', 'starter')->value('id'), ['status' => 'trialing', 'starts_at' => now(), 'stripe_subscription_id' => 'sub_x']);

        $this->agentFinishesAtConsent($agent, $authorizeUrl);
    }

    public function test_consent_does_not_loop_for_an_exempt_user_who_cannot_finish_onboarding(): void
    {
        config(['free_trial.card_required' => false]);
        $admin = User::factory()->admin()->withoutWindow()->create(['onboarding_completed_at' => null]);
        $this->assertFalse($admin->canCompleteOnboarding());

        $this->actingAs($admin, 'web')->get($this->authorizeUrl())->assertOk();
    }
}
