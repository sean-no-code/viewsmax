<?php

/*
|--------------------------------------------------------------------------
| Social Media Publishing
|--------------------------------------------------------------------------
|
| Credentials and OAuth settings for every platform the app can connect to
| and publish on. Each platform maps to a provider class under
| App\Services\Social\Providers. Fill the *_CLIENT_ID / *_CLIENT_SECRET env
| vars (see tasks/todo.md) before the connect flow will work.
|
| `redirect_uri` is the FRONTEND callback URL the OAuth provider redirects
| back to. The frontend forwards the returned `code` to the backend
| `POST /api/social/{platform}/exchange` endpoint. Keep these in sync with
| the redirect URIs registered in each developer console.
|
*/

$frontend = env('FRONTEND_URL', env('APP_URL'));

// One Graph API version for every Meta platform (Facebook + Instagram share
// the same release cycle; Threads has its own v1.0 API). Meta sunsets each
// version ~2 years after release, so bump this env when a new one ships.
$metaGraphVersion = env('META_GRAPH_API_VERSION', 'v25.0');

return [

    'meta_graph_version' => $metaGraphVersion,

    // Default callback path on the frontend. The frontend may override per-call.
    'default_redirect_uri' => $frontend ? rtrim($frontend, '/').'/social/callback' : null,

    /*
     | "Follow us" on the connect page: our own handle (or profile link) per
     | platform. When the user leaves the box ticked, their newly connected
     | account follows it. Leave a value empty to hide the box for that
     | platform. Only X and Bluesky have an API for this.
     */
    'follow_us' => [
        'x' => env('FOLLOW_US_X'),
        'bluesky' => env('FOLLOW_US_BLUESKY'),
    ],

    'platforms' => [

        'facebook' => [
            'label' => 'Facebook',
            'client_id' => env('FACEBOOK_CLIENT_ID'),
            'client_secret' => env('FACEBOOK_CLIENT_SECRET'),
            'graph_version' => env('FACEBOOK_GRAPH_VERSION', $metaGraphVersion),
            // Publishing to a Page requires these scopes + a Page selection.
            'scopes' => [
                'public_profile',
                'pages_show_list',
                'pages_manage_posts',
                'pages_read_engagement',
            ],
        ],

        'instagram' => [
            'label' => 'Instagram',
            // "Instagram API with Instagram Login" — connects directly to an
            // Instagram professional account (no Facebook Page). Uses the
            // Instagram app id/secret from the Instagram product settings,
            // NOT the Facebook app credentials.
            'client_id' => env('INSTAGRAM_CLIENT_ID'),
            'client_secret' => env('INSTAGRAM_CLIENT_SECRET'),
            'graph_version' => env('INSTAGRAM_GRAPH_VERSION', $metaGraphVersion),
            // Content-views/reach tracking for IG links. Off until Meta App Review
            // grants the insights scope; flipping it on adds the scope to the
            // connect flow (existing accounts must reconnect) and turns on the
            // baseline capture + daily refresh for instagram_media_id links.
            'reach_enabled' => env('INSTAGRAM_REACH_ENABLED', true),
            // Comment / story-reply / DM automations (ManyChat-style). Off until
            // Meta App Review grants the messages scope; flipping it on adds
            // the scope to the connect flow (existing accounts must reconnect),
            // and lets users create + start automations.
            'automations_enabled' => env('INSTAGRAM_AUTOMATIONS_ENABLED', false),
            // Shared secret echoed back during Meta's webhook verification
            // handshake (GET /webhooks/instagram?hub.verify_token=...).
            'webhook_verify_token' => env('INSTAGRAM_WEBHOOK_VERIFY_TOKEN'),
            // X-Hub-Signature-256 verification of webhook payloads. Tests turn
            // it off with config(); it is never disabled in a real environment.
            'webhook_signature_check' => true,
            // Per-account DM send throttle (see ExecuteAutomationRunJob).
            'automations_per_minute' => 20,
            // The insights scope follows the same flag with the same default:
            // reach on without the scope means every metrics call is refused.
            'scopes' => array_values(array_filter([
                'instagram_business_basic',
                'instagram_business_content_publish',
                'instagram_business_manage_comments',
                env('INSTAGRAM_REACH_ENABLED', true) ? 'instagram_business_manage_insights' : null,
                env('INSTAGRAM_AUTOMATIONS_ENABLED', false) ? 'instagram_business_manage_messages' : null,
            ])),
        ],

        'threads' => [
            'label' => 'Threads',
            'client_id' => env('THREADS_CLIENT_ID'),
            'client_secret' => env('THREADS_CLIENT_SECRET'),
            'api_version' => env('THREADS_API_VERSION', 'v1.0'),
            'scopes' => [
                'threads_basic',
                'threads_content_publish',
                'threads_manage_replies',
            ],
        ],

        'linkedin' => [
            'label' => 'LinkedIn',
            'client_id' => env('LINKEDIN_CLIENT_ID'),
            'client_secret' => env('LINKEDIN_CLIENT_SECRET'),
            // LinkedIn-Version header (YYYYMM). Versioned APIs stay active ~12
            // months, so bump this via env when LinkedIn retires the old one.
            'api_version' => env('LINKEDIN_API_VERSION', '202601'),
            'scopes' => [
                'openid',
                'profile',
                'email',
                'w_member_social',
            ],
        ],

        'pinterest' => [
            'label' => 'Pinterest',
            'client_id' => env('PINTEREST_CLIENT_ID'),
            'client_secret' => env('PINTEREST_CLIENT_SECRET'),
            // Send every call to api-sandbox.pinterest.com. Pins made there
            // are visible only to their creator, and video Pins don't work.
            'sandbox' => env('PINTEREST_SANDBOX', false),
            // Local testing only: send calls to a mock of Pinterest's official
            // API spec instead (see tests/Contract/README.md). Leave empty.
            'api_base' => env('PINTEREST_API_BASE'),
            'scopes' => [
                'user_accounts:read',
                'boards:read',
                'boards:write',
                'pins:read',
                'pins:write',
            ],
        ],

        'bluesky' => [
            'label' => 'Bluesky',
            // Bluesky (AT Protocol) authenticates with handle + app password,
            // not OAuth. The user supplies these at connect time.
            'service_url' => env('BLUESKY_SERVICE_URL', 'https://bsky.social'),
        ],

        'telegram' => [
            'label' => 'Telegram',
            // One ViewsMax bot (made with @BotFather) posts to every connected
            // channel and group; there is no per-user OAuth. The user adds the
            // bot as an admin and proves the chat is theirs by posting a
            // one-time code in it (TelegramProvider::connectWithCredentials).
            // The token is a secret: it is part of every Bot API URL.
            'bot_token' => env('TELEGRAM_BOT_TOKEN'),
            // Without the "@", e.g. ViewsMaxBot. Shown in the connect steps.
            'bot_username' => env('TELEGRAM_BOT_USERNAME'),
        ],

        'x' => [
            'label' => 'X',
            'client_id' => env('X_CLIENT_ID'),
            'client_secret' => env('X_CLIENT_SECRET'),
            // X uses OAuth 2.0 with PKCE.
            // media.write is what image upload (POST /2/media/upload) needs;
            // text tweets work without it. Accounts connected before it was
            // requested must reconnect to pick it up — XProvider tells them so.
            'scopes' => [
                'tweet.read',
                'tweet.write',
                'users.read',
                'offline.access',
                'media.write',
            ],
        ],

        'tiktok' => [
            'label' => 'TikTok',
            'client_id' => env('TIKTOK_CLIENT_KEY'),
            'client_secret' => env('TIKTOK_CLIENT_SECRET'),
            // Audience-growth stats (follower count + per-video engagement). Off
            // until the TikTok app is approved for the user.info.stats + video.list
            // scopes; flipping it on adds those scopes to the connect flow
            // (existing accounts must reconnect) and enables the follower + post
            // metric fetch. Mirrors the Instagram reach flag.
            'stats_enabled' => env('TIKTOK_STATS_ENABLED', true),
            'scopes' => array_values(array_filter([
                'user.info.basic',
                'video.publish',
                'video.upload',
                env('TIKTOK_STATS_ENABLED', false) ? 'user.info.stats' : null,
                env('TIKTOK_STATS_ENABLED', false) ? 'video.list' : null,
            ])),
        ],

        'youtube' => [
            'label' => 'YouTube',
            // Reuses the existing Google OAuth app (config/services.php → google).
            'client_id' => env('GOOGLE_CLIENT_ID'),
            'client_secret' => env('GOOGLE_CLIENT_SECRET'),
            'scopes' => [
                'https://www.googleapis.com/auth/youtube.upload',
                'https://www.googleapis.com/auth/youtube.readonly',
            ],
        ],

        'google_business' => [
            'label' => 'Google My Business',
            'client_id' => env('GOOGLE_CLIENT_ID'),
            'client_secret' => env('GOOGLE_CLIENT_SECRET'),
            'scopes' => [
                'https://www.googleapis.com/auth/business.manage',
            ],
        ],

    ],
];
