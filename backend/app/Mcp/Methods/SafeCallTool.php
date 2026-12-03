<?php

namespace App\Mcp\Methods;

use App\Http\Middleware\McpAuth;
use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Mcp\Tools\ViewsMaxTool;
use App\Mcp\ViewsMaxServer;
use App\Support\Quota\Source;
use App\Support\UserAccess;
use App\Support\UserSafeError;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Mcp\Server\Methods\CallTool;
use Laravel\Mcp\Server\ServerContext;
use Laravel\Mcp\Server\Transport\JsonRpcRequest;
use Laravel\Mcp\Server\Transport\JsonRpcResponse;
use Throwable;

/**
 * laravel/mcp's tools/call handler, plus a safety net for unexpected crashes.
 *
 * Out of the box, an exception thrown inside a tool escapes to the server,
 * which sends the raw exception message (class and property names included)
 * back as a JSON-RPC protocol error. Instead, log the details with a
 * correlation id and return a normal tool result with isError: true and a
 * plain-language message:
 *  - MCP spec, Tools → Error Handling: tool failures are "Tool Execution
 *    Errors: Reported in tool results with isError: true".
 *  - Anthropic Directory Policy 5A: "gracefully handle errors and provide
 *    helpful feedback".
 *  - OpenAI plugin guidelines: "Errors, including unexpected ones, must be
 *    handled with clear messaging"; submission: no debug payloads or internal
 *    identifiers in tool responses.
 *
 * Messages that provider services mark as user-safe (see UserSafeError) are
 * passed through unchanged.
 */
class SafeCallTool extends CallTool
{
    public function handle(JsonRpcRequest $request, ServerContext $context)
    {
        // The YouTube quota ledger names the tool behind each call (App\Support\Quota\Source).
        if (($tool = (string) ($request->params['name'] ?? '')) !== '') {
            Source::set('mcp:'.$tool);
        }

        // Everything below runs inside the safety net, the checks before the
        // tool included: an exception that escapes this method reaches the
        // client as a protocol error carrying the raw exception message.
        try {
            return $this->answer($tool, $request, $context);
        } catch (Throwable $e) {
            Log::error('MCP tool call failed', [
                'tool' => $tool,
                'user_id' => request()->user()?->id,
                'correlation_id' => (string) Str::uuid(),
                'exception' => $e,
            ]);

            // A message a provider service wrote for the user (UserSafeError)
            // means the provider failed; anything else is our own crash.
            $fallback = $this->fallbackMessage($tool, $context);
            $message = UserSafeError::message($e, $fallback);

            return JsonRpcResponse::create(
                $request->id,
                Reply::error($message, $message === $fallback ? Reply::SERVER_ERROR : Reply::UPSTREAM)->toResult()
            );
        }
    }

    private function answer(string $tool, JsonRpcRequest $request, ServerContext $context)
    {
        // A user who can't use ViewsMax right now (unverified email,
        // subscription ended, trial over, no card — see UserAccess) gets that
        // answer, with the link that fixes it, from every tools/call as a
        // normal tool result the AI can relay. HTTP 200 and not isError: the
        // tool didn't fail, the account needs action. To an MCP client an
        // HTTP 402 (tried 2026-11-23 to 27) is a failed request and an
        // isError result a failed tool, and Claude's connector directory
        // reports both rates against the server. Our own audit log
        // (McpAuditLog) still records the call as refused.
        // initialize and tools/list still work so the connector stays attached.
        if (($user = request()->user()) && ($denial = UserAccess::denial($user))) {
            // `status` is the reason (subscription_inactive, access_expired,
            // payment_required, email_unverified, account_disabled), so the AI
            // can tell a lapsed subscription from a bad argument without
            // reading the sentence.
            return JsonRpcResponse::create($request->id, Reply::state(
                $denial->code,
                $denial->message,
                NextSteps::ACCESS_DENIED,
                $denial->url !== '' ? ['action_url' => $denial->url] : [],
                // Paying fixes it (subscription ended, trial over, no card):
                // a business rule. Otherwise the account itself isn't let in
                // (email unverified, disabled): a permission problem.
                $denial->status() === 402 ? Reply::BUSINESS : Reply::PERMISSION,
            )->toResult());
        }

        // MCP makes `arguments` optional and a client may leave it out for a
        // tool that takes none; the package reads the key unguarded.
        if (! is_array($request->params['arguments'] ?? null)) {
            $request->params['arguments'] = [];
        }

        // An unknown tool is the caller's mistake; a write tool called with
        // read-only access is the connection's. Answered here so the audit
        // log can tell both from a crash.
        if (! $context->tools()->contains(fn ($known) => $known->name() === $tool)) {
            $reply = match (true) {
                $this->hiddenByScope($tool) => Reply::state(
                    'read_only_access',
                    "This connection to ViewsMax is read-only, and {$tool} changes data, so it was not run.",
                    NextSteps::READ_ONLY,
                    [],
                    Reply::PERMISSION,
                ),
                // Served once, withdrawn since: the client's tool list is
                // older than the server. Not a failure of anything.
                $this->named($tool, (new ViewsMaxServer)->retired) !== null => Reply::state(
                    'tool_unavailable',
                    "{$tool} is not available at the moment.",
                    NextSteps::TOOL_UNAVAILABLE,
                ),
                default => Reply::error('Tool not found', Reply::BAD_ARGS, NextSteps::UNKNOWN_TOOL),
            };

            return JsonRpcResponse::create($request->id, $reply->toResult());
        }

        return parent::handle($request, $context);
    }

    /**
     * Whether the tool exists but this credential's scope hides it: a write
     * tool called with read-only access. Clients don't list such tools, but
     * one holding an older list can still call them.
     */
    private function hiddenByScope(string $name): bool
    {
        $tool = $this->named($name, (new ViewsMaxServer)->tools);

        return $tool !== null && $tool->isAvailable() && $tool->isWrite()
            && ! in_array('mcp:write', McpAuth::grantedScopes(request()), true);
    }

    /** The tool with this name among the given classes, whatever the request may see. */
    private function named(string $name, array $classes): ?ViewsMaxTool
    {
        foreach ($classes as $class) {
            $tool = app($class);

            if ($tool->name() === $name) {
                return $tool;
            }
        }

        return null;
    }

    private function fallbackMessage(string $name, ServerContext $context): string
    {
        $tool = $context->tools()->first(fn ($tool) => $tool->name() === $name);
        $title = $tool?->annotations()['title'] ?? null;
        $action = $title ? lcfirst($title) : "run {$name}";

        return "Couldn't {$action} because of an unexpected problem on ViewsMax's side. Please try again shortly.";
    }
}
