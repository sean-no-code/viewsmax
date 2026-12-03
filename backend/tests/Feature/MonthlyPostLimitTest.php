<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * App\Support\PostAllowance for paying subscribers: a plan with a monthly post
 * allowance (Starter, and the legacy flat Starter price) may schedule or
 * publish that many posts per billing period. One composed post counts once,
 * drafts never count, a published post keeps its slot after it is deleted,
 * and the allowance resets when the period renews.
 */
class MonthlyPostLimitTest extends TestCase
{
    use RefreshDatabase;

    private Plan $starter;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
        config(['publishing.trial_posts' => 30]);

        $this->starter = $this->planNamed('starter');
        $this->starter->forceFill([
            'display_name' => 'Starter',
            'stripe_price_id' => 'price_starter_m',
            'stripe_price_id_yearly' => 'price_starter_y',
            'legacy_prices' => ['price_starter_flat' => 29],
            'max_posts_per_month' => 2,
        ])->save();
    }

    private function subscriber(Plan $plan, ?string $priceId, string $status = 'active'): User
    {
        $user = User::factory()->create();
        $user->plans()->attach($plan->id, [
            'status' => $status,
            'stripe_subscription_id' => 'sub_'.$user->id,
            'stripe_price_id' => $priceId,
            'starts_at' => now()->subDays(20),
            'expires_at' => now()->addDays(10)->startOfSecond(),
        ]);

        return $user;
    }

    private function auth(User $user): array
    {
        $this->app['auth']->forgetGuards();

        return ['Authorization' => 'Bearer '.$user->createToken('test-token')->plainTextToken, 'Accept' => 'application/json'];
    }

    private function schedule(User $user, array $overrides = []): TestResponse
    {
        return $this->withHeaders($this->auth($user))->postJson('/api/posts', $overrides + [
            'caption' => 'hi',
            'platforms' => ['x', 'linkedin'], // one post to two channels counts once
            'status' => 'scheduled',
            'scheduled_at' => '2030-01-15T08:55:00Z',
        ]);
    }

    private function publishNow(User $user): TestResponse
    {
        return $this->schedule($user, ['status' => 'posted', 'scheduled_at' => null]);
    }

    private function assertRefused(TestResponse $response, int $cap = 2): void
    {
        $response->assertStatus(422)
            ->assertJsonPath('code', 'post_limit')
            ->assertJsonPath('cap', $cap);
        $message = $response->json('message');
        $this->assertStringContainsString("You've used all {$cap} posts included in Starter this billing period.", $message);
        $this->assertStringContainsString('They reset on '.now()->addDays(10)->format('F j, Y').'.', $message);
        $this->assertStringEndsWith('Upgrade to access higher limits.', $message);
    }

    public function test_starter_is_refused_at_its_allowance_this_period(): void
    {
        $user = $this->subscriber($this->starter, 'price_starter_m');

        $this->schedule($user)->assertStatus(201);
        $this->publishNow($user)->assertStatus(201);
        $this->assertRefused($this->schedule($user));
        $this->assertRefused($this->publishNow($user));

        $this->assertSame(2, $user->posts()->count());
        $this->assertSame(1, DB::table('post_publications')->where('user_id', $user->id)->count());
    }

    public function test_the_allowance_resets_when_the_period_renews(): void
    {
        $user = $this->subscriber($this->starter, 'price_starter_m');
        $this->publishNow($user)->assertStatus(201);
        $this->publishNow($user)->assertStatus(201);
        $this->assertRefused($this->schedule($user));

        // The renewal: Stripe moves the period on and the webhook writes the new end.
        $this->travel(11)->days();
        DB::table('user_plans')->where('user_id', $user->id)->update(['expires_at' => now()->addMonth()]);

        $this->publishNow($user)->assertStatus(201);
        $this->publishNow($user)->assertStatus(201);
        $this->schedule($user)->assertStatus(422);
    }

    public function test_deleting_a_published_post_frees_nothing_but_drafts_are_free(): void
    {
        $user = $this->subscriber($this->starter, 'price_starter_m');
        $published = $this->publishNow($user)->json('id');
        $this->publishNow($user)->assertStatus(201);

        $this->withHeaders($this->auth($user))->deleteJson("/api/posts/{$published}")->assertNoContent();

        $this->assertRefused($this->schedule($user));
        $this->schedule($user, ['status' => 'draft'])->assertStatus(201);
    }

    public function test_deleting_a_scheduled_post_frees_its_slot(): void
    {
        $user = $this->subscriber($this->starter, 'price_starter_m');
        $scheduled = $this->schedule($user)->json('id');
        $this->schedule($user)->assertStatus(201);

        $this->withHeaders($this->auth($user))->deleteJson("/api/posts/{$scheduled}")->assertNoContent();

        $this->schedule($user)->assertStatus(201);
    }

    public function test_a_post_already_scheduled_can_be_rescheduled_and_published_at_the_allowance(): void
    {
        $user = $this->subscriber($this->starter, 'price_starter_m');
        $first = $this->schedule($user)->json('id');
        $second = $this->schedule($user)->json('id');

        $this->withHeaders($this->auth($user))
            ->putJson("/api/posts/{$first}", ['status' => 'scheduled', 'scheduled_at' => '2030-02-01T10:00:00Z'])
            ->assertOk();
        $this->withHeaders($this->auth($user))
            ->putJson("/api/posts/{$second}", ['status' => 'posted'])
            ->assertOk();

        $this->assertSame(Post::STATUS_POSTED, Post::find($second)->status);
        $this->assertRefused($this->schedule($user));
    }

    public function test_publishes_from_an_earlier_period_do_not_count(): void
    {
        $user = $this->subscriber($this->starter, 'price_starter_m');
        DB::table('post_publications')->insert([
            ['user_id' => $user->id, 'post_id' => null, 'published_at' => now()->subDays(25), 'created_at' => now(), 'updated_at' => now()],
            ['user_id' => $user->id, 'post_id' => null, 'published_at' => now()->subDays(40), 'created_at' => now(), 'updated_at' => now()],
        ]);

        $this->schedule($user)->assertStatus(201);
        $this->schedule($user)->assertStatus(201);
        $this->assertRefused($this->schedule($user));
    }

    public function test_a_plan_without_an_allowance_is_unlimited(): void
    {
        $creator = $this->planNamed('creator');
        $creator->forceFill(['max_posts_per_month' => null])->save();
        $user = $this->subscriber($creator, 'price_creator');

        foreach (range(1, 4) as $i) {
            $this->schedule($user)->assertStatus(201);
        }
    }

    public function test_the_legacy_flat_starter_price_keeps_its_allowance(): void
    {
        config(['pricing.legacy_limits.starter.posts' => 2]);
        $this->starter->forceFill(['max_posts_per_month' => null])->save(); // the per-channel row's own number doesn't apply
        $user = $this->subscriber($this->starter, 'price_starter_flat');

        $this->schedule($user)->assertStatus(201);
        $this->schedule($user)->assertStatus(201);
        $this->assertRefused($this->schedule($user));
    }

    public function test_a_trialing_subscriber_still_has_the_trial_cap(): void
    {
        config(['publishing.trial_posts' => 3]);
        $user = $this->subscriber($this->starter, 'price_starter_m', 'trialing');

        // Past the monthly 2, within the trial's 3: the trial cap is the one that applies.
        foreach (range(1, 3) as $i) {
            $this->schedule($user)->assertStatus(201);
        }
        $response = $this->schedule($user)->assertStatus(422);
        $this->assertStringContainsString('all 3 posts included on your current plan', $response->json('message'));
    }

    public function test_admins_and_promotional_customers_are_exempt(): void
    {
        foreach ([User::factory()->admin()->create(), User::factory()->promotional()->create()] as $user) {
            $user->plans()->attach($this->starter->id, ['status' => 'active', 'stripe_price_id' => 'price_starter_m', 'expires_at' => now()->addDays(10)]);
            foreach (range(1, 3) as $i) {
                $this->schedule($user)->assertStatus(201);
            }
        }
    }

    public function test_the_mcp_refusal_states_the_limit_without_the_upsell(): void
    {
        foreach (array_keys(config('social.platforms')) as $platform) {
            config([
                "social.platforms.{$platform}.client_id" => "{$platform}-client",
                "social.platforms.{$platform}.client_secret" => "{$platform}-secret",
            ]);
        }
        $user = $this->subscriber($this->starter, 'price_starter_m');
        $this->schedule($user)->assertStatus(201);
        $this->schedule($user)->assertStatus(201);

        $this->app['auth']->forgetGuards();
        $login = $user->createToken('mobile-app')->plainTextToken;
        $key = $this->withHeaders(['Authorization' => 'Bearer '.$login])->postJson('/api/user/api-key/rotate')->json('data.key');
        $this->app['auth']->forgetGuards();

        $response = $this->withHeaders(['Authorization' => 'Bearer '.$key, 'Accept' => 'application/json'])->postJson('/api/mcp', [
            'jsonrpc' => '2.0',
            'id' => 1,
            'method' => 'tools/call',
            'params' => ['name' => 'create_post', 'arguments' => [
                'caption' => 'Three', 'platforms' => ['x'], 'status' => 'scheduled', 'scheduled_at' => '2030-01-15T08:55:00Z',
            ]],
        ]);

        // A plan's post limit is a state the AI relays (limit_reached), not a
        // failed tool call: the connector directory counts every isError result.
        $response->assertOk();
        $this->assertFalse((bool) $response->json('result.isError'));
        $text = $response->json('result.content.0.text');
        $this->assertSame(
            ['limit_reached', 'business', false],
            array_values(array_intersect_key(json_decode($text, true), array_flip(['status', 'error_category', 'is_retryable'])))
        );
        $this->assertStringContainsString('all 2 posts included in Starter this billing period', $text);
        $this->assertStringNotContainsStringIgnoringCase('upgrade', $text);
        $this->assertSame(2, Post::count());
    }
}
