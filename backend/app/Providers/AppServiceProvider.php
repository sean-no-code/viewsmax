<?php

namespace App\Providers;

use App\Models\SocialAccount;
use App\Models\VideoTranscription;
use App\Observers\SocialAccountObserver;
use App\Observers\VideoTranscriptionObserver;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Console\Events\CommandStarting;
use Illuminate\Http\Request;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Mail\Events\MessageSent;
use Illuminate\Support\Facades\Context;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Laravel\Passport\Passport;
use Laravel\Sanctum\PersonalAccessToken;
use Illuminate\Support\ServiceProvider;
use PDO;
use PDOException;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Mime\Email;

class AppServiceProvider extends ServiceProvider
{
    /**
     * The migrate commands that should trigger secondary DB creation.
     */
    private const MIGRATE_COMMANDS = [
        'migrate',
        'migrate:fresh',
        'migrate:refresh',
        'migrate:reset',
    ];

    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Passport enables the OAuth device flow (and its routes) by default.
        // MCP clients use authorization code + PKCE only, and the device
        // approval screen would sit outside the consent-screen access gate.
        // Set here, before Passport boots and registers its routes.
        \Laravel\Passport\Passport::$deviceCodeGrantEnabled = false;

        // Resolve Passport's OAuth approve route to our subclass so the MCP
        // consent screen can downgrade a connection to read-only. Laravel
        // resolves route controllers through the container, so this binding
        // overrides the controller without touching Passport's routes.
        $this->app->bind(
            \Laravel\Passport\Http\Controllers\ApproveAuthorizationController::class,
            \App\Http\Controllers\Oauth\McpApproveAuthorizationController::class,
        );

        // A client_id that isn't a UUID is an unknown client, not a Postgres
        // "invalid input syntax for type uuid" 500 (Sentry PHP-LARAVEL-P).
        $this->app->singleton(
            \Laravel\Passport\ClientRepository::class,
            \App\Support\UuidSafeClientRepository::class,
        );

        // YouTube quota gate (App\Support\Quota): the only thing the search and
        // publish paths ask before spending YouTube API quota.
        $this->app->bind(\App\Contracts\Quota\QuotaGate::class, \App\Support\Quota\CacheQuotaGate::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // A job queued by a signed-in request spends YouTube quota as that
        // user: carry them into the job's payload (App\Support\Quota\Actor).
        Context::dehydrating(\App\Support\Quota\Actor::dehydrating(...));

        // Every ledger row also names the unit of work that made the call
        // (App\Support\Quota\Source): jobs and commands from these hooks, MCP
        // tools from SafeCallTool, plain requests from their route. A job is
        // its own source, so the requester's never travels in the payload.
        Context::dehydrating(\App\Support\Quota\Source::dehydrating(...));
        Queue::before(\App\Support\Quota\Source::jobProcessing(...));
        Event::listen(CommandStarting::class, \App\Support\Quota\Source::commandStarting(...));

        // Every URL we generate (emailed verification links included) uses
        // APP_URL, never the request's Host header — a forged Host would
        // otherwise point a genuine email at an attacker's domain.
        \Illuminate\Support\Facades\URL::forceRootUrl(config('app.url'));

        // Register observer for VideoTranscription
        VideoTranscription::observe(VideoTranscriptionObserver::class);

        // Per-channel billing follows connects and disconnects (ChannelBilling).
        SocialAccount::observe(SocialAccountObserver::class);

        // Guard the queue worker against a poisoned DB connection. The `database`
        // queue driver shares the app's default connection, and DatabaseQueue::pop()
        // reserves each job inside a transaction. If a prior job leaves a transaction
        // open on that long-lived connection — e.g. a nested bavix/laravel-wallet
        // credit transaction that desyncs Laravel's transaction counter from PDO
        // after a failed commit/rollback on an aborted Postgres transaction — the
        // next pop() calls beginTransaction() while PDO still has one open and throws
        // "There is already an active transaction", wedging the worker until it is
        // restarted. Rolling back any leaked transaction before each daemon loop
        // iteration keeps the worker healthy. A well-behaved job leaves
        // transactionLevel() at 0, so this is a no-op in the normal case.
        Queue::looping(function () {
            while (DB::transactionLevel() > 0) {
                DB::rollBack();
            }
        });

        // Reverse proxies (ngrok in local testing, likely also prod's LB)
        // terminate TLS and forward plain HTTP, so Laravel's own request
        // inspection sees "http" and generates http:// URLs unless told
        // otherwise. Force https when APP_URL says the app is meant to be
        // https — otherwise OAuth discovery docs advertise the wrong scheme
        // for /oauth/authorize etc, breaking token exchange from a real client.
        if (str_starts_with((string) config('app.url'), 'https://')) {
            URL::forceScheme('https');
        }

        $this->configureMcpRateLimiters();
        $this->configurePublishRateLimiters();
        $this->configureMcpOAuth();

        // Centralised outbound-email logging. Lets us trace in production whether
        // an email (verification, password reset, etc.) was actually attempted,
        // with which mailer, and whether the transport accepted it. A "Mail
        // sending" line with no matching "Mail sent" means the transport threw
        // (SMTP auth/connection) — check the calling code's error log for the
        // exception. A mailer of "log"/"array" means nothing was delivered.
        Event::listen(MessageSending::class, function (MessageSending $event) {
            Log::channel('mail')->info('Mail sending', $this->mailLogContext($event->message));
        });

        Event::listen(MessageSent::class, function (MessageSent $event) {
            Log::channel('mail')->info('Mail sent', $this->mailLogContext($event->message) + [
                'message_id' => $event->sent->getMessageId(),
            ]);
        });

        // Ensure all secondary pgsql databases exist before migrations run.
        if ($this->app->runningInConsole()) {
            Event::listen(CommandStarting::class, function (CommandStarting $event) {
                if (in_array($event->command, self::MIGRATE_COMMANDS)) {
                    $this->ensureSecondaryDatabasesExist($event->output);
                }
            });
        }
    }

    /**
     * Per-platform publish throughput caps (config/publishing.php), used by
     * the RateLimited job middleware on PublishYouTubeJob / PublishToTikTokJob
     * so a spike on one platform cannot starve the others. 0 means uncapped.
     */
    private function configurePublishRateLimiters(): void
    {
        foreach (['youtube', 'tiktok'] as $platform) {
            RateLimiter::for("publish-{$platform}", function () use ($platform) {
                $perMinute = (int) config("publishing.{$platform}_per_minute");

                return $perMinute > 0 ? Limit::perMinute($perMinute) : Limit::none();
            });
        }
    }

    /**
     * Named rate limiters for the MCP server and API key endpoints. Limits
     * come from config/mcp.php so they are tunable via .env without a deploy.
     */
    private function configureMcpRateLimiters(): void
    {
        // Sign-in endpoints (login, reset, verify): 5/min per address+IP stops
        // guessing one account's password, 30/min per IP stops spraying many.
        RateLimiter::for('auth', fn (Request $request) => [
            Limit::perMinute(5)->by('auth:'.strtolower((string) $request->input('email')).'|'.$request->ip()),
            Limit::perMinute(30)->by('auth-ip:'.$request->ip()),
        ]);

        // Endpoints that send email (forgot password, resend verification,
        // register): 3/min per address stops mail-bombing one inbox.
        RateLimiter::for('auth-mail', fn (Request $request) => [
            Limit::perMinute(3)->by('auth-mail:'.strtolower((string) $request->input('email'))),
            Limit::perHour(30)->by('auth-mail-ip:'.$request->ip()),
        ]);

        $limits = fn (string $key): int => (int) config("mcp.rate_limits.{$key}");

        RateLimiter::for('mcp-key-rotate', function (Request $request) use ($limits) {
            return Limit::perHour($limits('key_rotate_per_hour'))
                ->by('mcp-key-rotate:' . ($request->user()?->id ?? $request->ip()));
        });

        // Public discovery endpoint (/api/ai): generous per-IP cap — the
        // payload is cached, this just stops abuse.
        RateLimiter::for('ai-discovery', function (Request $request) {
            return Limit::perMinute(30)->by('ai-discovery:' . $request->ip());
        });

        // Free transcript tools: public + per-IP. Each miss pays Gemini for the
        // video's runtime (repeat URLs are served from the DB cache), so keep this modest.
        RateLimiter::for('transcript', function (Request $request) {
            return Limit::perMinute(15)->by('transcript:' . ($request->user()?->id ?? $request->ip()));
        });

        // Mention typeahead proxy: the FE debounces 300ms and the controller
        // caches results, so 30/min per user is plenty while still staying
        // inside X's own per-user windows.
        RateLimiter::for('x-mention', function (Request $request) {
            return Limit::perMinute(30)->by('x-mention:' . ($request->user()?->id ?? $request->ip()));
        });

        // Credential connects (Bluesky login, Telegram code check). The
        // Telegram dialog polls every 3 s while it waits for the code, so 30/min
        // per user leaves room for that and still stops password guessing.
        RateLimiter::for('social-connect', function (Request $request) {
            return Limit::perMinute(30)->by('social-connect:' . ($request->user()?->id ?? $request->ip()));
        });

        // Telegram one-time codes: each replaces the last, so a handful an hour is plenty.
        RateLimiter::for('telegram-connect-code', function (Request $request) {
            return Limit::perHour(20)->by('telegram-connect-code:' . ($request->user()?->id ?? $request->ip()));
        });

        // "Add a creator channel": each call pulls ~30 videos from YouTube or
        // CaptAPI, so it shares the MCP tool's hourly budget.
        RateLimiter::for('outlier-channel-add', function (Request $request) use ($limits) {
            return Limit::perHour($limits('add_outlier_channel_per_hour'))
                ->by('outlier-channel-add:' . ($request->user()?->id ?? $request->ip()));
        });

        // The answer to a throttled MCP request. The stock 429 goes through
        // the API exception renderer, which drops Retry-After, so a client
        // could not tell when to come back; and nothing recorded it, although
        // Claude's connector directory counts each one as a failed request.
        $mcpThrottled = fn (string $budget) => function (Request $request, array $headers) use ($budget) {
            Log::channel('mcp')->warning('MCP request refused: rate limited', [
                'budget' => $budget,
                'method' => $request->input('method'),
                'tool' => $request->input('params.name'),
                'retry_after' => $headers['Retry-After'] ?? null,
                'client' => $request->userAgent(),
                'ip' => $request->ip(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Too many requests. Try again in ' . ($headers['Retry-After'] ?? 60) . ' seconds.',
            ], 429, $headers);
        };

        RateLimiter::for('mcp', function (Request $request) use ($limits, $mcpThrottled) {
            $token = \App\Http\Middleware\McpAuth::resolveToken($request);
            $accessToken = $token ? PersonalAccessToken::findToken($token) : null;
            $isMcpKey = $accessToken
                && array_intersect(['mcp', 'mcp:read', 'mcp:write'], $accessToken->abilities ?? []);

            // Valid MCP keys and OAuth users get their own budget. Anything
            // else (missing or invalid token) shares a per-IP budget to slow
            // brute-forcing. OAuth clients call from a few shared IPs, so they
            // must not fall into that shared budget.
            if ($isMcpKey) {
                return Limit::perMinute($limits('per_minute'))->by('mcp:' . $accessToken->id)->response($mcpThrottled('key'));
            }

            if ($oauthUserId = \App\Http\Middleware\McpAuth::oauthUserId($request)) {
                return Limit::perMinute($limits('per_minute'))->by('mcp-oauth:' . $oauthUserId)->response($mcpThrottled('oauth'));
            }

            return Limit::perMinute($limits('failed_auth_per_minute'))->by('mcp-anon:' . $request->ip())->response($mcpThrottled('unauthenticated'));
        });
    }

    /**
     * OAuth 2.1 + PKCE is the customer-facing MCP auth path (replacing the
     * interim URL-embedded API key mode long term): short-lived access
     * tokens, rotating refresh tokens, and a single 'mcp' scope mirroring
     * the 'mcp' ability already used by header/URL-key auth.
     */
    private function configureMcpOAuth(): void
    {
        Passport::tokensCan([
            // Legacy single scope = full access; kept so tokens issued before
            // the read/write split keep working (McpAuth treats it as both).
            'mcp' => 'Access ViewsMax MCP tools (posts, offers, connections, analytics)',
            'mcp:read' => 'Read your ViewsMax posts, offers, connections, and analytics',
            'mcp:write' => 'Create and change your ViewsMax posts, offers, and connections',
        ]);

        // Clients like Claude's connector omit the scope parameter entirely;
        // without a default those tokens carry no scopes and fail McpAuth's
        // scope check. Default to full access (read + write); the consent
        // screen lets the user downgrade a connection to read-only.
        Passport::defaultScopes(['mcp:read', 'mcp:write']);

        // Access tokens name this MCP server in their audience — see
        // App\Support\McpAccessToken for the directory rules behind it.
        Passport::useAccessTokenEntity(\App\Support\McpAccessToken::class);

        Passport::tokensExpireIn(now()->addHour());
        Passport::refreshTokensExpireIn(now()->addDays(30));
        Passport::authorizationView('oauth.authorize');
    }

    /**
     * Build a structured log context for an outbound email message.
     *
     * @return array<string, mixed>
     */
    private function mailLogContext(Email $message): array
    {
        return [
            'mailer' => config('mail.default'),
            'to' => array_map(fn ($address) => $address->getAddress(), $message->getTo()),
            'subject' => $message->getSubject(),
        ];
    }

    /**
     * Loop through all non-default pgsql connections and create the database
     * if it does not yet exist, mirroring Laravel's behaviour for the default
     * connection.
     */
    private function ensureSecondaryDatabasesExist(OutputInterface $output): void
    {
        $defaultConnection = config('database.default');
        $connections = config('database.connections', []);

        foreach ($connections as $name => $config) {
            // Only handle secondary pgsql connections.
            if (($config['driver'] ?? '') !== 'pgsql' || $name === $defaultConnection) {
                continue;
            }

            $database = $config['database'] ?? null;
            if (! $database) {
                continue;
            }

            if ($this->pgsqlDatabaseExists($config, $database)) {
                continue;
            }

            $output->writeln('');
            $output->writeln("   <comment>WARN</comment>  The database '<info>{$database}</info>' does not exist on the '<info>{$name}</info>' connection.");

            if ($this->createPgsqlDatabase($config, $database)) {
                $output->writeln("   <info>INFO</info>  Database '<info>{$database}</info>' created successfully.");
            } else {
                $output->writeln("   <error>ERROR</error>  Could not create database '<info>{$database}</info>'. Please create it manually.");
            }
        }
    }

    /**
     * Check whether a PostgreSQL database exists by connecting to the
     * postgres system database and querying pg_database.
     */
    private function pgsqlDatabaseExists(array $config, string $database): bool
    {
        try {
            $pdo = $this->makePgsqlSystemPdo($config);
            $stmt = $pdo->prepare('SELECT 1 FROM pg_database WHERE datname = :db');
            $stmt->execute([':db' => $database]);

            return (bool) $stmt->fetchColumn();
        } catch (PDOException) {
            // If we can't connect at all, let the migration fail with a clear error.
            return true;
        }
    }

    /**
     * Create a PostgreSQL database by connecting to the system "postgres" DB.
     */
    private function createPgsqlDatabase(array $config, string $database): bool
    {
        try {
            $pdo = $this->makePgsqlSystemPdo($config);
            // identifiers cannot be parameterised in DDL statements
            $pdo->exec('CREATE DATABASE "' . addslashes($database) . '"');

            return true;
        } catch (PDOException) {
            return false;
        }
    }

    /**
     * Build a PDO connection to the postgres system database so we can run
     * CREATE DATABASE without being connected to the target database.
     */
    private function makePgsqlSystemPdo(array $config): PDO
    {
        $dsn = sprintf(
            'pgsql:host=%s;port=%s;dbname=postgres',
            $config['host'] ?? '127.0.0.1',
            $config['port'] ?? '5432',
        );

        return new PDO($dsn, $config['username'], $config['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        ]);
    }
}