<?php

namespace App\Mcp;

use App\Http\Middleware\McpAuditLog;
use Laravel\Mcp\Server\Tools\ToolResult;

/**
 * What a tool hands back when it is not plain data: an expected state, or a
 * failure. toResult() turns it (or plain data) into the MCP result, so no
 * tool builds a ToolResult itself.
 *
 * Claude's connector directory counts every `isError: true` result against
 * the server's error rate, so only a real failure is one:
 *  - state():  the call was understood but can't be done now — a limit was
 *              reached, the subscription has ended, something has to happen
 *              first, the user must choose. A normal result.
 *  - error():  the arguments are wrong, the id doesn't exist, a provider
 *              failed. `isError: true`.
 *
 * Both carry the same facts, so the AI can decide what to do without reading
 * prose: `error_category` (transient / validation / not_found / business /
 * permission), `is_retryable` (would sending this exact call again work?),
 * a `message` that says what went wrong and `next_steps` that say what to do. They sit in
 * the result text as JSON: the MCP package here has no structuredContent and
 * Claude's connectors read text results.
 *
 * The outcome names are what `mcp_tool_invocations.outcome` stores and
 * `php artisan mcp:report` groups by.
 */
final class Reply
{
    public const OK = 'ok';

    public const EXPECTED_STATE = 'expected_state';

    public const BAD_ARGS = 'bad_args';

    public const UPSTREAM = 'upstream_api_error';

    public const SERVER_ERROR = 'server_error';

    public const TOO_LARGE = 'too_large';

    /** Outcomes the client sees as a failed tool call. */
    public const FAILURES = [self::BAD_ARGS, self::UPSTREAM, self::SERVER_ERROR, self::TOO_LARGE];

    /** Briefly unavailable; the same call can work after a wait. */
    public const TRANSIENT = 'transient';

    /** The arguments are wrong or incomplete; fix them and call again. */
    public const VALIDATION = 'validation';

    /**
     * A rule of the product stands in the way: a limit, a missing step, a
     * subscription that ended, a feature the plan does not include. The
     * credentials are fine; retrying changes nothing.
     */
    public const BUSINESS = 'business';

    /**
     * This account or connection is not allowed to: email unverified, account
     * disabled, a read-only credential calling a write tool. Not for billing:
     * "use other credentials" is the wrong advice for someone who has to pay.
     */
    public const PERMISSION = 'permission';

    /** The post, offer or other record named by an id does not exist (or is not this user's). */
    public const NOT_FOUND = 'not_found';

    /** Category and retryability of each failure outcome. */
    private const FAILURE_KIND = [
        self::BAD_ARGS => [self::VALIDATION, false],
        self::TOO_LARGE => [self::VALIDATION, false],
        self::UPSTREAM => [self::TRANSIENT, true],
        self::SERVER_ERROR => [self::TRANSIENT, true],
    ];

    private const JSON_FLAGS = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
        | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR;

    private function __construct(
        public readonly string $outcome,
        public readonly array $data = [],
        public readonly string $message = '',
    ) {}

    public static function data(array $data): self
    {
        return new self(self::OK, $data);
    }

    /**
     * @param  string  $status  a short slug the AI can branch on, e.g. limit_reached
     * @param  array<string, mixed>  $extra  further fields for the result
     * @param  string  $category  one of TRANSIENT, VALIDATION, BUSINESS, PERMISSION
     * @param  bool  $retryable  whether the same call can work later with nothing else changed
     */
    public static function state(
        string $status,
        string $message,
        string $nextSteps,
        array $extra = [],
        string $category = self::BUSINESS,
        bool $retryable = false,
    ): self {
        return new self(
            self::EXPECTED_STATE,
            ['status' => $status, 'error_category' => $category, 'is_retryable' => $retryable, 'message' => $message]
                + $extra + ['next_steps' => $nextSteps],
            $message,
        );
    }

    /**
     * @param  string  $outcome  one of FAILURES
     * @param  ?string  $nextSteps  what the AI should do about it; a default for the category when left out
     */
    public static function error(string $message, string $outcome = self::BAD_ARGS, ?string $nextSteps = null): self
    {
        [$category, $retryable] = self::FAILURE_KIND[$outcome];

        return self::failure($outcome, $category, $retryable, $message, $nextSteps ?? match ($category) {
            self::TRANSIENT => NextSteps::RETRY_ONCE,
            default => NextSteps::FIX_ARGUMENTS,
        });
    }

    /**
     * An id that matches nothing. Its own category, so the AI looks the id up
     * (next steps name the list tool) instead of rewording the same call.
     */
    public static function notFound(string $message, string $nextSteps): self
    {
        return self::failure(self::BAD_ARGS, self::NOT_FOUND, false, $message, $nextSteps);
    }

    private static function failure(string $outcome, string $category, bool $retryable, string $message, string $nextSteps): self
    {
        return new self(
            $outcome,
            ['error_category' => $category, 'is_retryable' => $retryable, 'message' => $message, 'next_steps' => $nextSteps],
            $message,
        );
    }

    public function isError(): bool
    {
        return in_array($this->outcome, self::FAILURES, true);
    }

    /** The result text: compact JSON, no escaped slashes, no \uXXXX. */
    public function json(): string
    {
        return json_encode($this->data, self::JSON_FLAGS);
    }

    /**
     * The MCP result, with the outcome noted on the request for the audit
     * log. A state is logged as refused, like an access denial always was.
     */
    public function toResult(): ToolResult
    {
        $attributes = request()->attributes;
        $attributes->set(McpAuditLog::OUTCOME_ATTRIBUTE, $this->outcome);

        if ($this->outcome === self::EXPECTED_STATE) {
            $attributes->set(McpAuditLog::REFUSAL_ATTRIBUTE, $this->message);
        }

        return $this->isError() ? ToolResult::error($this->json()) : ToolResult::text($this->json());
    }
}
