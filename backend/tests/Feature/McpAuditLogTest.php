<?php

namespace Tests\Feature;

use App\Models\McpToolInvocation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * Every MCP tools/call is audit-logged: who (user), what (tool + arguments),
 * and whether it errored — so a customer (or support) can always answer
 * "what did the AI actually do on this account".
 */
class McpAuditLogTest extends TestCase
{
    use RefreshDatabase;

    private function mcpKey(User $user): string
    {
        $login = $user->createToken('mobile-app')->plainTextToken;

        return $this->withHeaders(['Authorization' => 'Bearer ' . $login])
            ->postJson('/api/user/api-key/rotate')
            ->json('data.key');
    }

    private function rpc(string $key, string $method, array $params = []): TestResponse
    {
        return $this->withHeaders([
            'Authorization' => 'Bearer ' . $key,
            'Accept' => 'application/json',
        ])->postJson('/api/mcp', [
            'jsonrpc' => '2.0',
            'id' => 1,
            'method' => $method,
            'params' => $params,
        ]);
    }

    public function test_each_call_records_its_outcome_duration_size_and_client(): void
    {
        // What `mcp:report` needs to say where the server's error rate comes
        // from: is_error alone can't tell a wrong argument from a crash.
        $user = $this->agencyUser();
        $offer = $user->offers()->create(['offer_url' => 'https://example.com/x']);
        $foreign = $this->agencyUser()->offers()->create(['offer_url' => 'https://example.com/other']);
        $key = $this->mcpKey($user);
        $call = fn (string $tool, array $arguments) => $this->withHeaders(['User-Agent' => 'Claude-User'])
            ->rpc($key, 'tools/call', ['name' => $tool, 'arguments' => $arguments])->assertOk();

        $call('get_offer', ['id' => $offer->id]);                 // works
        $call('get_offer', ['id' => $foreign->id]);               // not this user's: the caller's mistake
        $call('disconnect_account', ['platform' => 'x']);         // nothing connected: a state, not a failure
        $call('no_such_tool', []);                                // unknown tool

        $rows = McpToolInvocation::where('user_id', $user->id)->orderBy('id')->get();
        $this->assertSame(['ok', 'bad_args', 'expected_state', 'bad_args'], $rows->pluck('outcome')->all());
        // A refused call is still on record as refused, as before.
        $this->assertSame([false, true, true, true], $rows->pluck('is_error')->all());
        $this->assertSame('No connected x account found.', $rows[2]->error);
        $this->assertFalse(json_decode($rows[2]->response, true)['result']['isError']);

        foreach ($rows as $row) {
            $this->assertIsInt($row->duration_ms);
            $this->assertSame(strlen($row->response), $row->response_bytes);
            $this->assertSame('Claude-User', $row->client);
        }
    }

    public function test_the_report_breaks_calls_down_by_tool_outcome_and_client(): void
    {
        $user = $this->agencyUser();
        $log = fn (string $tool, string $outcome, int $ms, int $bytes, string $client = 'Claude-User', ?string $error = null) => McpToolInvocation::create([
            'user_id' => $user->id, 'tool' => $tool, 'outcome' => $outcome, 'is_error' => $outcome !== 'ok',
            'duration_ms' => $ms, 'response_bytes' => $bytes, 'client' => $client, 'error' => $error,
        ]);
        $log('list_offers', 'ok', 120, 4200);
        $log('list_offers', 'too_large', 900, 310, 'Claude-User', 'That result is too large to return (112000 characters).');
        $log('create_post', 'expected_state', 40, 300);
        $log('create_post', 'bad_args', 30, 200, 'openai-mcp/1.0', 'status must be one of: draft, scheduled, posted (got "live").');
        McpToolInvocation::create(['user_id' => $user->id, 'tool' => 'old_call', 'is_error' => false])
            ->forceFill(['created_at' => now()->subDays(20)])->save();

        \Illuminate\Support\Facades\Artisan::call('mcp:report', ['--days' => 7]);
        $report = \Illuminate\Support\Facades\Artisan::output();

        $this->assertStringContainsString('4 calls, 2 failed (50%)', $report);
        $this->assertMatchesRegularExpression('/list_offers\s+\|\s+2\s+\|\s+1\s+\|\s+0\s+\|\s+0\s+\|\s+0\s+\|\s+0\s+\|\s+1\s+\|\s+50%\s+\|\s+900\s+\|\s+4200/', $report);
        $this->assertMatchesRegularExpression('/create_post\s+\|\s+2\s+\|\s+0\s+\|\s+1\s+\|\s+1\s+/', $report);
        $this->assertMatchesRegularExpression('/openai-mcp\/1\.0\s+\|\s+1\s+\|\s+100%/', $report);
        $this->assertStringContainsString('too large to return (112000 characters)', $report);
        $this->assertStringNotContainsString('old_call', $report);
    }

    public function test_successful_tool_calls_are_logged(): void
    {
        $user = $this->agencyUser();
        $offer = $user->offers()->create(['offer_url' => 'https://example.com/x']);
        $key = $this->mcpKey($user);

        $this->rpc($key, 'tools/call', [
            'name' => 'update_offer',
            'arguments' => ['id' => $offer->id, 'name' => 'Audit me'],
        ])->assertOk();

        $row = McpToolInvocation::where('user_id', $user->id)->first();
        $this->assertNotNull($row, 'Expected an audit row for the tool call.');
        $this->assertSame('update_offer', $row->tool);
        $this->assertSame('Audit me', $row->arguments['name']);
        $this->assertFalse($row->is_error);
        $this->assertNull($row->error);
        $this->assertSame('key', $row->auth_mode);
        $this->assertStringContainsString('Audit me', $row->response, 'Expected the tool response to be recorded.');
        $this->assertSame(1, json_decode($row->response, true)['id']);
    }

    public function test_failed_tool_calls_are_logged_as_errors(): void
    {
        $user = $this->agencyUser();
        $other = $this->agencyUser();
        $foreign = $other->offers()->create(['offer_url' => 'https://example.com/other']);

        $key = $this->mcpKey($user);
        $this->rpc($key, 'tools/call', [
            'name' => 'get_offer',
            'arguments' => ['id' => $foreign->id],
        ])->assertOk();

        $row = McpToolInvocation::where('user_id', $user->id)->first();
        $this->assertNotNull($row);
        $this->assertSame('get_offer', $row->tool);
        $this->assertTrue($row->is_error);
        $this->assertNotEmpty($row->error, 'Expected the tool error text to be recorded.');
        $this->assertTrue(json_decode($row->response, true)['result']['isError']);
    }


    public function test_non_tool_calls_are_not_logged(): void
    {
        $user = $this->agencyUser();
        $key = $this->mcpKey($user);

        $this->rpc($key, 'tools/list')->assertOk();

        $this->assertSame(0, McpToolInvocation::count());
    }

    public function test_unauthenticated_requests_are_not_logged(): void
    {
        $this->postJson('/api/mcp', [
            'jsonrpc' => '2.0',
            'id' => 1,
            'method' => 'tools/call',
            'params' => ['name' => 'list_offers', 'arguments' => []],
        ])->assertStatus(401);

        $this->assertSame(0, McpToolInvocation::count());
    }
}
