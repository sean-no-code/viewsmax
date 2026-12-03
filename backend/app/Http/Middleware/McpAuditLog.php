<?php

namespace App\Http\Middleware;

use App\Mcp\Reply;
use App\Models\McpToolInvocation;
use App\Support\LoggedResponse;
use Closure;
use Illuminate\Http\Request as LaravelRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

/**
 * Audit-logs every MCP tools/call after it completes: the authenticated
 * user, tool name, arguments, the response body, whether (and why) the
 * tool returned an error, and the facts `mcp:report` needs to explain the
 * server's error rate: the outcome (an App\Mcp\Reply constant set by the tool
 * layer), duration, response size and client. A call that did not simply
 * succeed also gets a line in the mcp log. A call SafeCallTool refused (the account can't use ViewsMax right
 * now) is logged as an error too, although the client got a normal result.
 * Runs after McpAuth so the user is resolved. Logging failures are reported
 * but never break the tool call itself.
 */
class McpAuditLog
{
    /** Request attribute SafeCallTool sets to the denial message when it refuses a call. */
    public const REFUSAL_ATTRIBUTE = 'mcp_refusal';

    /** Request attribute holding the call's outcome (an App\Mcp\Reply constant). */
    public const OUTCOME_ATTRIBUTE = 'mcp_outcome';

    public function handle(LaravelRequest $request, Closure $next): SymfonyResponse
    {
        $started = hrtime(true);
        $response = $next($request);

        if ($request->input('method') === 'tools/call' && $request->user()) {
            try {
                $failure = $this->errorMessage($response);
                $error = $request->attributes->get(self::REFUSAL_ATTRIBUTE) ?? $failure;
                // The tool layer names the outcome; a failure it never saw
                // (a protocol error from the MCP package) is ours.
                $outcome = $request->attributes->get(self::OUTCOME_ATTRIBUTE)
                    ?? ($failure !== null ? Reply::SERVER_ERROR : Reply::OK);

                $row = McpToolInvocation::create([
                    'user_id' => $request->user()->id,
                    'tool' => (string) $request->input('params.name'),
                    'arguments' => $request->input('params.arguments'),
                    'is_error' => $error !== null,
                    'outcome' => $outcome,
                    'error' => $error,
                    'response' => LoggedResponse::body($response),
                    'duration_ms' => intdiv(hrtime(true) - $started, 1_000_000),
                    'response_bytes' => strlen((string) $response->getContent()),
                    'auth_mode' => $request->attributes->get('mcp_auth_mode'),
                    'client' => Str::limit((string) $request->userAgent(), 100, '') ?: null,
                ]);

                if ($outcome !== Reply::OK) {
                    Log::channel('mcp')->info("MCP tool call: {$outcome}", [
                        'tool' => $row->tool,
                        'user_id' => $row->user_id,
                        'duration_ms' => $row->duration_ms,
                        'response_bytes' => $row->response_bytes,
                        'client' => $row->client,
                        'message' => $error,
                    ]);
                }
            } catch (\Throwable $e) {
                report($e);
            }
        }

        return $response;
    }

    /**
     * The error text when the call failed, null when it succeeded. A tool
     * failure is either a tool-level error (result.isError, per MCP — the
     * text content carries the message) or a JSON-RPC protocol error
     * (top-level error key). Capped so a runaway message can't bloat the log.
     */
    private function errorMessage(SymfonyResponse $response): ?string
    {
        $body = json_decode((string) $response->getContent(), true);

        if (! is_array($body)) {
            return null;
        }

        if (isset($body['error'])) {
            $message = $body['error']['message'] ?? json_encode($body['error']);

            return Str::limit((string) $message, 1000, '');
        }

        if (! ($body['result']['isError'] ?? false)) {
            return null;
        }

        $text = (string) (collect($body['result']['content'] ?? [])->firstWhere('type', 'text')['text'] ?? '');

        // Tool errors are JSON (category, retryability, message): keep the message.
        $decoded = json_decode($text, true);

        return Str::limit(is_string($decoded['message'] ?? null) ? $decoded['message'] : $text, 1000, '');
    }
}
