<?php

namespace Tests\Feature;

use App\Http\Middleware\McpAuditLog;
use App\Models\McpToolInvocation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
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

    public function test_successful_tool_calls_are_logged(): void
    {
        $user = User::factory()->create();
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
        $user = User::factory()->create();
        $other = User::factory()->create();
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
        $user = User::factory()->create();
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

    public function test_the_row_is_written_after_the_response_not_before(): void
    {
        // The insert (with up to 64 KB of response body) must not sit between
        // the tool finishing and the client getting its answer: handle() only
        // passes the response through, terminate() — run by the kernel once
        // the response has been sent — does the writing.
        $user = User::factory()->create();
        $request = Request::create('/api/mcp', 'POST', [
            'jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/call',
            'params' => ['name' => 'list_offers', 'arguments' => []],
        ]);
        $request->setUserResolver(fn () => $user);
        $request->attributes->set('mcp_auth_mode', 'key');

        $middleware = new McpAuditLog;
        $response = $middleware->handle($request, fn () => response('{"jsonrpc":"2.0","id":1,"result":{"content":[]}}'));

        $this->assertSame(0, McpToolInvocation::count(), 'handle() must not write the audit row.');

        $middleware->terminate($request, $response);

        $row = McpToolInvocation::sole();
        $this->assertSame('list_offers', $row->tool);
        $this->assertFalse($row->is_error);
        $this->assertSame($response->getContent(), $row->response);
    }
}
