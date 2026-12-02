<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Per-request query budget for the hot paths. Each request pays for every
 * query over the wire to the database, so the same answer (who is this, what
 * roles, which plan, is the token valid) is asked once, not once per caller.
 */
class RequestQueryBudgetTest extends TestCase
{
    use RefreshDatabase;

    /** @var list<string> */
    private array $queries = [];

    protected function setUp(): void
    {
        parent::setUp();

        DB::listen(function ($query) {
            $this->queries[] = $query->sql;
        });
    }

    private function queriesTouching(string $table): int
    {
        return count(array_filter($this->queries, fn (string $sql) => str_contains($sql, $table)));
    }

    private function mcpKey(User $user): string
    {
        $plain = 'vmx_'.$user->generateTokenString();
        $user->tokens()->create(['name' => 'mcp', 'token' => hash('sha256', $plain), 'abilities' => ['mcp']]);

        return $plain;
    }

    public function test_an_mcp_tool_call_looks_the_key_up_once_and_asks_roles_and_plans_once(): void
    {
        $user = User::factory()->create();
        $user->posts()->create(['caption' => 'p', 'status' => Post::STATUS_DRAFT, 'media' => []]);
        $key = $this->mcpKey($user);
        $this->queries = [];

        $this->withHeaders(['Authorization' => 'Bearer '.$key, 'Accept' => 'application/json'])
            ->postJson('/api/mcp', [
                'jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/call',
                'params' => ['name' => 'list_posts', 'arguments' => []],
            ])
            ->assertOk()
            ->assertJsonPath('result.isError', false);

        // The rate limiter and McpAuth both need the token: one lookup, one update.
        $tokenQueries = array_values(array_filter($this->queries, fn ($sql) => str_contains($sql, 'personal_access_tokens')));
        $this->assertCount(2, $tokenQueries, implode("\n", $tokenQueries));
        $this->assertStringStartsWith('select', $tokenQueries[0]);
        $this->assertStringStartsWith('update', $tokenQueries[1]);
        $this->assertNotNull($user->tokens()->sole()->last_used_at, 'The key should still record when it was last used.');

        $this->assertSame(1, $this->queriesTouching('user_roles'), implode("\n", $this->queries));
        $this->assertSame(1, $this->queriesTouching('user_plans'), implode("\n", $this->queries));
    }

    public function test_profile_reuses_the_roles_and_plans_it_loads(): void
    {
        $user = User::factory()->withPlan('active')->create();
        $user->roles()->attach(Role::firstOrCreate(['name' => 'customer'], ['display_name' => 'Customer'])->id);
        $token = $user->createToken('mobile-app')->plainTextToken;
        $this->queries = [];

        $this->withHeaders(['Authorization' => 'Bearer '.$token])
            ->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('data.user.has_active_plan', true)
            ->assertJsonPath('data.user.active_plan.name', 'starter')
            ->assertJsonPath('data.user.is_admin', false);

        // One each from the access gate (before the controller loads them),
        // then the load itself; every check in apiPayload reads the loaded set.
        $this->assertSame(2, $this->queriesTouching('user_roles'), implode("\n", $this->queries));
        $this->assertSame(2, $this->queriesTouching('user_plans'), implode("\n", $this->queries));
    }
}
