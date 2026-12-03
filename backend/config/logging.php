<?php

use Monolog\Handler\NullHandler;
use Monolog\Handler\StreamHandler;
use Monolog\Handler\SyslogUdpHandler;
use Monolog\Processor\PsrLogMessageProcessor;

return [

    /*
    |--------------------------------------------------------------------------
    | Default Log Channel
    |--------------------------------------------------------------------------
    |
    | This option defines the default log channel that is utilized to write
    | messages to your logs. The value provided here should match one of
    | the channels present in the list of "channels" configured below.
    |
    */

    'default' => env('LOG_CHANNEL', 'split'),

    /*
    |--------------------------------------------------------------------------
    | Deprecations Log Channel
    |--------------------------------------------------------------------------
    |
    | This option controls the log channel that should be used to log warnings
    | regarding deprecated PHP and library features. This allows you to get
    | your application ready for upcoming major versions of dependencies.
    |
    */

    'deprecations' => [
        'channel' => env('LOG_DEPRECATIONS_CHANNEL', 'null'),
        'trace' => env('LOG_DEPRECATIONS_TRACE', false),
    ],

    /*
    |--------------------------------------------------------------------------
    | Log Channels
    |--------------------------------------------------------------------------
    |
    | Here you may configure the log channels for your application. Laravel
    | utilizes the Monolog PHP logging library, which includes a variety
    | of powerful log handlers and formatters that you're free to use.
    |
    | Available drivers: "single", "daily", "slack", "syslog",
    |                    "errorlog", "monolog", "custom", "stack"
    |
    */

    'channels' => [

        'stack' => [
            'driver' => 'stack',
            'channels' => explode(',', (string) env('LOG_STACK', 'single,error_file,sentry')),
            // If you add 'error_slack' to LOG_STACK, put it last: its NullHandler
            // fallback swallows records and stops the ones after it.
            'ignore_exceptions' => false,
            'permission' => 0777, // Set permissions to 777
        ],

        'split' => [
            'driver' => 'stack',
            // info -> laravel.log, errors -> error.log + Sentry + Slack.
            // ORDER MATTERS: a stack is ONE Monolog logger whose handlers run in
            // this order, and 'error_slack' falls back to a NullHandler when no
            // webhook is set (dev, test). NullHandler::handle() returns true for
            // every record, which STOPS propagation — anything listed after it
            // silently never runs. Keep 'error_slack' last.
            'channels' => ['info_file', 'error_file', 'sentry', 'error_slack'],
            'ignore_exceptions' => false,
            'permission' => 0777,
        ],

        // Dedicated channel for outbound-email diagnostics. Unlike the default
        // "split" channel (which sends info -> laravel.log and errors ->
        // error.log via InfoOnlyHandler), this writes EVERYTHING mail-related —
        // attempts, successes and failures — to a single storage/logs/mail.log
        // at debug level, so email delivery can be traced in one place. Errors
        // still bubble to Slack via error_slack.
        'mail' => [
            'driver' => 'stack',
            // 'error_slack' stays last — see the note on the "split" channel.
            'channels' => ['mail_file', 'sentry', 'error_slack'],
            'ignore_exceptions' => false,
            'permission' => 0777,
        ],

        // "Follow us" on the connect page (App\Services\Social\FollowUs): one
        // line per follow attempt in storage/logs/follow-us.log.
        // FOLLOW_US_LOG_ENABLED=false silences it.
        // Anthropic usage per user (App\Support\AnthropicRateLimit): one line
        // per allowed or limited AI action in storage/logs/ai-usage.log.
        // AI_USAGE_LOG_ENABLED=false silences it.
        'ai_usage' => [
            'driver' => 'stack',
            'channels' => env('AI_USAGE_LOG_ENABLED', true) ? ['ai_usage_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'ai_usage_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/ai-usage.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // Gemini video calls (App\Services\GeminiVideoService): one line per
        // breakdown / transcript request with tokens by modality and cost_usd,
        // in storage/logs/gemini.log. GEMINI_LOG_ENABLED=false silences it.
        'gemini' => [
            'driver' => 'stack',
            'channels' => env('GEMINI_LOG_ENABLED', true) ? ['gemini_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'gemini_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/gemini.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // YouTube quota (App\Support\Quota\QuotaLog): one line per outlier search
        // saying whether it was served from cache or fetched from YouTube (or
        // paused for quota), and one per YouTube API call with its unit cost,
        // in storage/logs/youtube-quota.log. YOUTUBE_QUOTA_LOG_ENABLED=false silences it.
        'youtube_quota' => [
            'driver' => 'stack',
            'channels' => env('YOUTUBE_QUOTA_LOG_ENABLED', true) ? ['youtube_quota_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'youtube_quota_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/youtube-quota.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // MCP server (app/Mcp): one line per tools/call that did not simply
        // succeed (its outcome, tool, duration and size — the same facts as the
        // mcp_tool_invocations row), per request refused before it reached a
        // tool (429 from the per-minute throttle, 401 from McpAuth), and per
        // result over half the size limit, in storage/logs/mcp-YYYY-MM-DD.log.
        // `php artisan mcp:report` gives the totals.
        'mcp' => [
            'driver' => 'stack',
            'channels' => ['mcp_file', 'sentry'],
            'ignore_exceptions' => false,
        ],
        'mcp_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/mcp.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // Trial post limit (App\Support\PostAllowance): one line per refused
        // schedule/publish with the user id, how many posts they have used and
        // their cap, in storage/logs/post-limit-YYYY-MM-DD.log.
        // POST_LIMIT_LOG_ENABLED=false silences it.
        'post_limit' => [
            'driver' => 'stack',
            'channels' => env('POST_LIMIT_LOG_ENABLED', true) ? ['post_limit_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'post_limit_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/post-limit.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // GDPR erasure (App\Services\UserErasure, `user:erase`): one line per
        // erased user with the row counts, what was revoked and which remote
        // steps failed, in storage/logs/user-erasure-YYYY-MM-DD.log. Kept 365 days: it is
        // the record that a deletion request was carried out.
        // USER_ERASURE_LOG_ENABLED=false silences it.
        'user_erasure' => [
            'driver' => 'stack',
            'channels' => env('USER_ERASURE_LOG_ENABLED', true) ? ['user_erasure_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'user_erasure_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/user-erasure.log'),
            'level' => 'debug',
            'days' => 365,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // Social token refreshes (TikTok so far): one line per refresh with
        // the HTTP status, the provider's error / error_description / log_id
        // and how it was read (refreshed, dead_grant, transient, unexpected),
        // in storage/logs/social-tokens.log. Without it a rejected refresh
        // leaves no trace of what the provider said.
        // SOCIAL_TOKEN_LOG_ENABLED=false silences it.
        'social_tokens' => [
            'driver' => 'stack',
            'channels' => env('SOCIAL_TOKEN_LOG_ENABLED', true) ? ['social_tokens_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'social_tokens_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/social-tokens.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        'follow_us' => [
            'driver' => 'stack',
            'channels' => env('FOLLOW_US_LOG_ENABLED', true) ? ['follow_us_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],

        // Recent-posts analytics import (App\Jobs\ImportRecentPostsJob, queued
        // on connect and by posts:import-recent): one line per account run —
        // found/captured/skipped, or the error — in storage/logs/post-import.log.
        // POST_IMPORT_LOG_ENABLED=false silences it.
        'post_import' => [
            'driver' => 'stack',
            'channels' => env('POST_IMPORT_LOG_ENABLED', true) ? ['post_import_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'post_import_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/post-import.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // Publish-failure notifications (App\Models\PostFailureNotification):
        // one line per recipient per failure episode — sent, skipped (with
        // reason) or failed — in storage/logs/post-failures.log. Mirrors the
        // post_failure_notifications table. POST_FAILURE_LOG_ENABLED=false
        // silences it.
        'post_failures' => [
            'driver' => 'stack',
            'channels' => env('POST_FAILURE_LOG_ENABLED', true) ? ['post_failures_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'post_failures_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/post-failures.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],
        'follow_us_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/follow-us.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // Free-trial-ending reminders (config/free_trial.php,
        // subscriptions:send-free-trial-reminders): one line per run and per
        // email sent or failed, in storage/logs/free-trial.log.
        // FREE_TRIAL_LOG_ENABLED=false silences it.
        'free_trial' => [
            'driver' => 'stack',
            'channels' => env('FREE_TRIAL_LOG_ENABLED', true) ? ['free_trial_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'free_trial_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/free-trial.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // Billing emails (config/billing.php, App\Services\Billing\BillingEmails
        // via App\Services\Billing\BillingLog): one line per invoice or
        // cancellation email sent, skipped or failed, in
        // storage/logs/billing.log. BILLING_LOG_ENABLED=false swaps the whole
        // stack for the null channel; a failed send is still report()ed, so
        // Sentry sees it either way. Toggling needs `php artisan config:clear`
        // when the config is cached.
        'billing' => [
            'driver' => 'stack',
            'channels' => env('BILLING_LOG_ENABLED', true) ? ['billing_file', 'sentry'] : ['null'],
            'ignore_exceptions' => false,
        ],
        'billing_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/billing.log'),
            'level' => 'debug',
            // Kept longer than the operational logs: "did they get a receipt?"
            // comes up weeks later.
            'days' => 90,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // The stay-instead-of-cancelling discount (RetentionOfferController):
        // one line per offer shown or withheld (with why), accepted or failed,
        // in storage/logs/retention.log. Kept like billing: "did they take the
        // offer?" comes up when the discounted invoices stop.
        'retention' => [
            'driver' => 'stack',
            'channels' => ['retention_file', 'sentry'],
            'ignore_exceptions' => false,
        ],
        'retention_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/retention.log'),
            'level' => 'debug',
            'days' => 90,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // Onboarding goals step (OnboardingController::profile): one line per
        // saved answer set — persona, goals, stage and the user's note — in
        // storage/logs/onboarding.log. The same answers feed the
        // `onboarding:goals` report; the log is the running feed of them.
        'onboarding' => [
            'driver' => 'stack',
            'channels' => ['onboarding_file', 'sentry'],
            'ignore_exceptions' => false,
        ],
        'onboarding_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/onboarding.log'),
            'level' => 'debug',
            'days' => 90,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        // Queue heartbeat (config/monitoring.php, queue:heartbeat +
        // App\Jobs\QueueHeartbeatJob): one line per dispatch, per processed
        // heartbeat (with its lag) and per stuck/recovered email,
        // in storage/logs/queue-heartbeat.log. QUEUE_HEARTBEAT_LOG_ENABLED=false
        // silences it.
        'queue_heartbeat' => [
            'driver' => 'stack',
            'channels' => env('QUEUE_HEARTBEAT_LOG_ENABLED', true) ? ['queue_heartbeat_file', 'sentry'] : ['sentry'],
            'ignore_exceptions' => false,
        ],
        'queue_heartbeat_file' => [
            'driver' => 'daily',
            'path' => storage_path('logs/queue-heartbeat.log'),
            'level' => 'debug',
            'days' => 14,
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        'mail_file' => [
            'driver' => 'single',
            'path' => storage_path('logs/mail.log'),
            'level' => 'debug',
            'replace_placeholders' => true,
            'permission' => 0777,
        ],

        'info_file' => [
            'driver' => 'custom',
            'via' => \App\Logging\CreateInfoOnlyHandler::class,
            'level' => env('LOG_LEVEL', 'info'),
            'replace_placeholders' => true,
            'handler_with' => [
                'stream' => storage_path('logs/laravel.log'),
                'level' => \Monolog\Logger::DEBUG,
                'bubble' => true,
            ],
        ],

        'error_file' => [
            'driver' => 'single',
            'path' => storage_path('logs/error.log'),
            'level' => env('LOG_ERROR_LEVEL', 'error'), // Use separate env var for error log level
            'replace_placeholders' => true,
            'permission' => 0777, // Set permissions to 777
        ],

        'error_slack' => [
            // Fall back to a no-op handler in development OR whenever no webhook URL
            // is configured. Without this, Monolog's Slack handler hits curl with an
            // empty URL and throws ("Malformed input to a URL function"), turning any
            // error-level log into a crash. Dev/test can simply leave the URL unset.
            //
            // Note: the no-op fallback must be the "monolog" driver with a NullHandler,
            // NOT the string "null" — "null" is a channel name, not a registered driver,
            // and using it here throws "Driver [null] is not supported".
            'driver' => (env('APP_ENV') === 'development' || empty(env('LOG_SLACK_WEBHOOK_URL'))) ? 'monolog' : 'slack',
            'handler' => NullHandler::class,
            'url' => env('LOG_SLACK_WEBHOOK_URL'),
            'username' => env('LOG_SLACK_USERNAME', 'TubeMaster Error Bot'),
            'emoji' => env('LOG_SLACK_EMOJI', ':warning:'),
            'level' => env('LOG_SLACK_LEVEL', 'error'),
            'replace_placeholders' => true,
        ],

        // Sentry as a LOG channel, so an error-level log alerts even when
        // nothing threw: `Log::error('X failed', ['error' => $e->getMessage()])`
        // becomes a Sentry issue. Only report()ed and uncaught exceptions reach
        // Sentry on their own (Integration::handles() in bootstrap/app.php), and
        // a catch block that merely logs used to reach nobody but error.log.
        //
        // report_exceptions=false makes this handler SKIP any record whose
        // context carries an 'exception' object. That is deliberate: Laravel's
        // exception handler logs reported exceptions that way, so without it
        // every failure would bill Sentry twice. The flip side: a log line that
        // passes the exception OBJECT reaches Sentry only through report(), so
        // call report($e) whenever you pass 'exception' => $e.
        //
        // Safe without a DSN: Sentry's HttpTransport::send() skips the event
        // before any network call, so dev and test are unaffected.
        'sentry' => [
            'driver' => 'sentry',
            'level' => env('LOG_SENTRY_LEVEL', 'error'),
            'report_exceptions' => false,
            'bubble' => true,
        ],

        'single' => [
            'driver' => 'single',
            'path' => storage_path('logs/laravel.log'),
            'level' => env('LOG_LEVEL', 'info'),
            'replace_placeholders' => true,
            'permission' => 0777, // Set permissions to 777
        ],

        'daily' => [
            'driver' => 'daily',
            'path' => storage_path('logs/laravel.log'),
            'level' => env('LOG_LEVEL', 'debug'),
            'days' => env('LOG_DAILY_DAYS', 14),
            'replace_placeholders' => true,
            'permission' => 0777, // Set permissions to 777
        ],

        'slack' => [
            'driver' => env('APP_ENV') === 'development' ? 'monolog' : 'slack',
            'handler' => NullHandler::class,
            'url' => env('LOG_SLACK_WEBHOOK_URL'),
            'username' => env('LOG_SLACK_USERNAME', 'TubeMaster Error Bot'),
            'emoji' => env('LOG_SLACK_EMOJI', ':warning:'),
            'level' => env('LOG_SLACK_LEVEL', 'error'),
            'replace_placeholders' => true,
        ],

        'papertrail' => [
            'driver' => 'monolog',
            'level' => env('LOG_LEVEL', 'debug'),
            'handler' => env('LOG_PAPERTRAIL_HANDLER', SyslogUdpHandler::class),
            'handler_with' => [
                'host' => env('PAPERTRAIL_URL'),
                'port' => env('PAPERTRAIL_PORT'),
                'connectionString' => 'tls://' . env('PAPERTRAIL_URL') . ':' . env('PAPERTRAIL_PORT'),
            ],
            'processors' => [PsrLogMessageProcessor::class],
        ],

        'stderr' => [
            'driver' => 'monolog',
            'level' => env('LOG_LEVEL', 'debug'),
            'handler' => StreamHandler::class,
            'handler_with' => [
                'stream' => 'php://stderr',
            ],
            'formatter' => env('LOG_STDERR_FORMATTER'),
            'processors' => [PsrLogMessageProcessor::class],
        ],

        'syslog' => [
            'driver' => 'syslog',
            'level' => env('LOG_LEVEL', 'debug'),
            'facility' => env('LOG_SYSLOG_FACILITY', LOG_USER),
            'replace_placeholders' => true,
        ],

        'errorlog' => [
            'driver' => 'errorlog',
            'level' => env('LOG_LEVEL', 'debug'),
            'replace_placeholders' => true,
        ],

        'null' => [
            'driver' => 'monolog',
            'handler' => NullHandler::class,
        ],

        'emergency' => [
            'path' => storage_path('logs/laravel.log'),
        ],

    ],

];
