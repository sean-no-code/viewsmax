<?php

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Sentry\Laravel\Integration;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withSchedule(function (Schedule $schedule): void {
        // Publish scheduled posts whose time has arrived. The overlap lock is
        // bounded to 10 minutes so a crashed run can't silently wedge the command
        // for the default 24h; onFailure surfaces a failed tick in the log.
        $schedule->command('posts:publish-due')
            ->everyMinute()
            ->withoutOverlapping(10)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('posts:publish-due scheduled run failed'));

        // Keep the reach denominator (content views) fresh for the views-based
        // conversion rate. Daily to stay well within YouTube API quota.
        $schedule->command('tracking:refresh-reach')
            ->daily()
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('tracking:refresh-reach scheduled run failed'));

        // Requeue targets orphaned in pending/publishing by a worker outage so
        // a restart doesn't strand posts that already flipped to "posted".
        $schedule->command('posts:reconcile-stuck --requeue')
            ->everyFifteenMinutes()
            ->withoutOverlapping(10)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('posts:reconcile-stuck scheduled run failed'));

        // TikTok hands out the public post id only after moderation, so a
        // target can be published with no id/link; fill them in once they exist.
        $schedule->command('posts:resolve-tiktok-ids')
            ->everyTenMinutes()
            ->withoutOverlapping(10)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('posts:resolve-tiktok-ids scheduled run failed'));

        // Downgrade users whose paid subscription lapsed back to the free plan.
        $schedule->command('subscriptions:process-expired')
            ->daily()
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('subscriptions:process-expired scheduled run failed'));

        // The Stripe endpoint must stay subscribed to every event the webhook
        // handles; an error-level billing log line (Sentry) when it isn't. Only
        // production has a registered endpoint (local uses `stripe listen`).
        $schedule->command('stripe:check-webhooks')
            ->daily()
            ->environments(['production'])
            ->withoutOverlapping(10);

        // A channel posted to and then disconnected stays billed until renewal;
        // just before renewal, take it off so the renewal invoice bills only
        // what is connected (App\Services\Billing\ChannelUsage).
        $schedule->command('channels:release-held')
            ->hourly()
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('channels:release-held scheduled run failed'));

        // Prices live in Stripe; keep plans.price in step with them (also run
        // by deployment.sh so a dashboard change lands on the next deploy).
        $schedule->command('plans:sync-stripe-prices')
            ->daily()
            ->withoutOverlapping(10)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('plans:sync-stripe-prices scheduled run failed'));

        // Keep social connections alive: refresh soon-expiring tokens daily.
        // Meta-family tokens can only be refreshed BEFORE expiry — without
        // this, an account not published to for ~60 days dies and forces a
        // reconnect.
        $schedule->command('social:refresh-tokens')
            ->daily()
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('social:refresh-tokens scheduled run failed'));

        // Boost like-threshold checks (auto repost / auto promo). Checks run
        // on a 6-hour cadence, so a 10-minute scan keeps API traffic smooth.
        $schedule->command('boosts:run')
            ->everyTenMinutes()
            ->withoutOverlapping(10)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('boosts:run scheduled run failed'));

        // Re-import each connected channel's latest uploads so the "add a video"
        // pickers stay current with videos published after connect-time. Daily
        // is plenty (it reads the uploads playlist, 1 quota unit a page); the
        // picker's "Refresh from YouTube" button covers instant needs.
        // Shorts/long-form classification catch-up (rows whose follow-up job was
        // rate-limited or lost). Bounded per run; idempotent.
        $schedule->command('outliers:classify-formats --limit=300')
            ->dailyAt('04:10')
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('outliers:classify-formats scheduled run failed'));

        // YouTube quota ledger (youtube_quota_spends): drop rows past retention.
        $schedule->command('youtube-quota:prune')
            ->dailyAt('03:30')
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('youtube-quota:prune scheduled run failed'));

        $schedule->command('channels:sync-videos')
            ->daily()
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('channels:sync-videos scheduled run failed'));

        // Audience Growth: daily follower/subscriber snapshot per connected
        // account, and per-post engagement snapshot, so the growth charts and
        // top-posts list have a day-over-day series to plot.
        $schedule->command('audience:refresh')
            ->daily()
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('audience:refresh scheduled run failed'));

        $schedule->command('posts:refresh-metrics')
            ->daily()
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('posts:refresh-metrics scheduled run failed'));

        // Card-free signups: "your free trial ends tomorrow, pick a plan" a
        // day before promo_expires_at. Hourly so the mail lands close to that
        // mark; users.free_trial_reminder_sent_at keeps it once-only.
        // Switched off for now (2026-11-17): uncomment to resume the reminder.
        // $schedule->command('subscriptions:send-free-trial-reminders')
        //     ->hourly()
        //     ->withoutOverlapping(10)
        //     ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('subscriptions:send-free-trial-reminders scheduled run failed'));

        // Audit logs (MCP tool calls, API-key REST calls) carry full response
        // bodies; keep 30 days (see each model's prunable()).
        $schedule->command('model:prune', ['--model' => [
            \App\Models\McpToolInvocation::class,
            \App\Models\ApiKeyRequest::class,
        ]])
            ->daily()
            ->withoutOverlapping(30)
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('model:prune (audit logs) scheduled run failed'));

        // Queue heartbeat: dispatch a tiny job and email ADMIN_EMAIL when
        // heartbeats stop being processed (workers dead or queue wedged).
        // No overlap lock on purpose — the lock lives in the cache, and a cache
        // outage must not silence the very check that reports outages.
        $schedule->command('queue:heartbeat')
            ->everyFiveMinutes()
            ->onFailure(fn () => \Illuminate\Support\Facades\Log::error('queue:heartbeat scheduled run failed'));
    })
    ->withMiddleware(function (Middleware $middleware): void {
        // Ensure CORS runs globally and at the start of the API stack
        $middleware->append([
            \Illuminate\Http\Middleware\HandleCors::class,
        ]);
        $middleware->prepend([
            \App\Http\Middleware\EnsurePublicTracking::class,
        ]);
        $middleware->api(prepend: [
            \Illuminate\Http\Middleware\HandleCors::class,
        ],
        append: [
            \App\Http\Middleware\AttachCreditsToResponse::class,
        ]);
        
        $middleware->alias([
            'role' => \App\Http\Middleware\CheckRole::class,
            'plan' => \App\Http\Middleware\CheckPlan::class,
            'api.auth' => \App\Http\Middleware\ApiAuth::class,
            'mcp.auth' => \App\Http\Middleware\McpAuth::class,
            'allowed-ips' => \App\Http\Middleware\RestrictToAllowedIps::class,
            'mcp.audit' => \App\Http\Middleware\McpAuditLog::class,
            'api.audit' => \App\Http\Middleware\ApiKeyAuditLog::class,
            'mcp.notifications' => \App\Http\Middleware\McpAcceptNotifications::class,
            'check.credits' => \App\Http\Middleware\CheckCredits::class,
            'restrict.free' => \App\Http\Middleware\RestrictFreePlan::class,
            'access.active' => \App\Http\Middleware\EnsureAccessActive::class,
            'access.web' => \App\Http\Middleware\EnsureWebAccess::class,
        ]);

        // Passport declares /oauth/authorize itself, so the access gate goes
        // on the web group, limited to that path: a session that can't use
        // ViewsMax must not reach the consent screen and mint an MCP token.
        $middleware->appendToGroup('web', \App\Http\Middleware\EnsureWebAccess::class.':oauth/authorize');

        // Dynamic Client Registration (RFC 7591) is a plain JSON API call made
        // directly by an OAuth client (e.g. Claude), not a browser form
        // submission — it has no CSRF token and shouldn't need one. It's
        // registered in routes/web.php so it inherits the 'web' group's CSRF
        // middleware unless excluded here.
        $middleware->validateCsrfTokens(except: [
            'oauth/register',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        Integration::handles($exceptions);
        // Ensure API routes always return JSON responses
        // Nothing in here may throw. A fatal error during boot reaches this
        // renderer before the auth service exists, and a second exception
        // here hides the real one and returns a header-less 500 that the
        // browser reports as CORS. Hence rescue() around auth()->id().
        $exceptions->render(function (Throwable $e, $request) {
            // A response somebody built on purpose (abort(response()->json(...)),
            // a rate limiter's own 429 with its Retry-After) is sent as it is.
            // Rendering it below would turn it into a 500 without its headers.
            if ($e instanceof \Illuminate\Http\Exceptions\HttpResponseException) {
                return $e->getResponse();
            }

            if ($request->is('api/*')) {
                // Handle validation exceptions properly
                if ($e instanceof \Illuminate\Validation\ValidationException) {
                    // Log validation errors to both file and Slack. The
                    // 'exception' key keeps them OUT of Sentry: the sentry log
                    // channel skips records carrying an exception object, and a
                    // user mistyping an email is not an issue to alert on.
                    \Illuminate\Support\Facades\Log::error('Validation Error (422)', [
                        'url' => $request->url(),
                        'method' => $request->method(),
                        'ip' => $request->ip(),
                        'user_agent' => $request->userAgent(),
                        'user_id' => rescue(fn () => auth()->id(), null, false),
                        'validation_errors' => $e->errors(),
                        'input_data' => $request->except(['password', 'password_confirmation', 'token']),
                        'exception_message' => $e->getMessage(),
                        'exception_file' => $e->getFile(),
                        'exception_line' => $e->getLine(),
                        'exception' => $e,
                    ]);
                    
                    return response()->json([
                        'success' => false,
                        'message' => $e->getMessage(),
                        'errors' => $e->errors()
                    ], 422);
                }
                
                // Log other exceptions. The 'exception' key keeps this line out
                // of Sentry — the exception itself already went there through
                // Integration::handles(), which also honours what must not be
                // reported (404s, 401s, validation), so logging it again here
                // would bill a second event for every API error.
                \Illuminate\Support\Facades\Log::error('API Error', [
                    'url' => $request->url(),
                    'method' => $request->method(),
                    'ip' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                    'user_id' => rescue(fn () => auth()->id(), null, false),
                    'exception_message' => $e->getMessage(),
                    'exception_code' => $e->getCode(),
                    'exception_file' => $e->getFile(),
                    'exception_line' => $e->getLine(),
                    'exception_trace' => $e->getTraceAsString(),
                    'exception' => $e,
                ]);
                
                // Resolve a valid integer HTTP status. Never use $e->getCode()
                // directly: DB exceptions (QueryException) return a SQLSTATE string
                // like "HY000", which is truthy and crashes JsonResponse (expects int).
                if ($e instanceof \Symfony\Component\HttpKernel\Exception\HttpExceptionInterface) {
                    $status = $e->getStatusCode();
                } elseif ($e instanceof \Illuminate\Auth\AuthenticationException) {
                    $status = 401;
                } elseif ($e instanceof \Illuminate\Database\Eloquent\ModelNotFoundException) {
                    $status = 404;
                } else {
                    $code = $e->getCode();
                    $status = (is_int($code) && $code >= 400 && $code < 600) ? $code : 500;
                }

                // Exception text can carry SQL, hosts and URLs: only HTTP/auth
                // exceptions (whose messages are written for clients) and our own
                // user-safe errors reach the response unless debugging.
                $message = match (true) {
                    $e instanceof \Symfony\Component\HttpKernel\Exception\HttpExceptionInterface,
                    $e instanceof \Illuminate\Auth\AuthenticationException => $e->getMessage(),
                    $e instanceof \Illuminate\Database\Eloquent\ModelNotFoundException => 'Not found.',
                    default => \App\Support\UserSafeError::detail($e) ?? 'Something went wrong on our side. Please try again.',
                };

                return response()->json([
                    'success' => false,
                    'message' => $message,
                    'error' => config('app.debug') ? [
                        'file' => $e->getFile(),
                        'line' => $e->getLine(),
                        'trace' => $e->getTraceAsString()
                    ] : null
                ], $status);
            }
        });
    })->create();
