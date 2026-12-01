<?php

use App\Http\Controllers\AiModelController;
use App\Http\Controllers\ApiKeyController;
use App\Http\Controllers\AuthController;
use Laravel\Mcp\Server\Facades\Mcp;
use Illuminate\Support\Facades\Cache;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\BrandController;
use App\Http\Controllers\ChannelController;
use App\Http\Controllers\ComfyUIWebhookController;
use App\Http\Controllers\ConnectionController;
use App\Http\Controllers\ContentController;
use App\Http\Controllers\DefaultImageController;
use App\Http\Controllers\FeatureRequestController;
use App\Http\Controllers\GoalTypeController;
use App\Http\Controllers\ImageGenerationController;
use App\Http\Controllers\OnboardingController;
use App\Http\Controllers\OutlierController;
use App\Http\Controllers\PixelController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\PostMediaController;
use App\Http\Controllers\PlanController;
use App\Http\Controllers\PrivacyConsentController;
use App\Http\Controllers\PromptController;
use App\Http\Controllers\ScriptController;
use App\Http\Controllers\StripeWebhookController;
use App\Http\Controllers\ThumbnailController;
use App\Http\Controllers\ThumbnailScoreController;
use App\Http\Controllers\TitleController;
use App\Http\Controllers\TitleScoreController;
use App\Http\Controllers\TrackingEventController;
use App\Http\Controllers\TrackingLinkController;
use App\Http\Controllers\RetentionOfferController;
use App\Http\Controllers\UserPlanController;
use App\Http\Controllers\VideoController;
use App\Http\Controllers\ViralTitleController;
use App\Http\Controllers\YouTubeOAuthController;
use App\Http\Controllers\SocialAccountController;
use App\Http\Controllers\XUserSearchController;
use App\Http\Controllers\SocialPostController;
use App\Http\Controllers\SocialWebhookController;
use App\Services\CreditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Public routes (no authentication required)
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:auth-mail');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:auth-mail');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:auth');

// No-login client review of an agency brand's posts (the link is the credential).
Route::prefix('review/{token}')->group(function () {
    Route::get('/', [\App\Http\Controllers\PublicBrandReviewController::class, 'show'])->middleware('throttle:60,1');
    Route::post('/unlock', [\App\Http\Controllers\PublicBrandReviewController::class, 'unlock'])->middleware('throttle:auth');
    Route::post('/posts/{post}/comments', [\App\Http\Controllers\PublicBrandReviewController::class, 'comment'])->whereNumber('post')->middleware('throttle:20,1');
    Route::post('/posts/{post}/decision', [\App\Http\Controllers\PublicBrandReviewController::class, 'decide'])->whereNumber('post')->middleware('throttle:20,1');
});

// Email verification (magic link) - public, no auth
Route::post('/auth/verify-email', [AuthController::class, 'verifyEmail'])->middleware('throttle:auth');
Route::post('/auth/resend-verification', [AuthController::class, 'resendVerification'])->middleware('throttle:auth-mail');

// AI agent capability discovery (public, cached) — see AiDiscoveryController.
Route::get('/ai', [\App\Http\Controllers\AiDiscoveryController::class, 'index'])
    ->middleware('throttle:ai-discovery');

// Free transcript tools (public). Server-side so the Gemini / CaptAPI keys stay off the FE.
Route::post('/free-tools/transcript', [\App\Http\Controllers\FreeToolTranscriptController::class, 'store'])
    ->middleware('throttle:transcript');

// Health check endpoint (public)
Route::get('/health', function () {
    // Scheduled posts depend on `schedule:run` ticking every minute. Surface its
    // heartbeat so a silent scheduler shows up here instead of as missed posts.
    $lastRun = Cache::get(\App\Console\Commands\PublishDuePosts::HEARTBEAT_KEY);
    $staleAfter = now()->subMinutes(\App\Console\Commands\PublishDuePosts::HEARTBEAT_STALE_MINUTES);

    return response()->json([
        'status' => 'healthy',
        'timestamp' => now()->toISOString(),
        'service' => 'ViewsMax API',
        'version' => '1.0.0',
        'scheduler' => [
            'last_run_at' => $lastRun,
            'running' => $lastRun !== null && \Carbon\Carbon::parse($lastRun)->gt($staleAfter),
        ],
    ]);
});

// Queue monitor (ops only): the queue heartbeat status for the server itself.
// Restricted to QUEUE_MONITOR_ALLOWED_IPS (404 to anyone else), noindex, and
// deliberately absent from every sitemap. 200 = healthy, 503 = stuck/down.
Route::get('/queue-monitor', \App\Http\Controllers\QueueMonitorController::class)
    ->middleware('allowed-ips');

// Stripe webhooks (public - no authentication required)
Route::post('/webhooks/stripe', [StripeWebhookController::class, 'handleWebhook']);

// ViewsMax Public Tracking Endpoints
Route::post('/track/click', [PixelController::class, 'trackClick']);
Route::post('/track/conversion', [PixelController::class, 'trackConversion']);
Route::post('/track/pageview', [PixelController::class, 'trackPageView']);

// ComfyUI Webhook Endpoint (public - no authentication required)
Route::post('/webhooks/comfyui/completion', [ComfyUIWebhookController::class, 'handleCompletion']);

// MCP server (AI clients: Claude, Cursor, ...). Auth is an OAuth 2.1 access
// token or an MCP API key, both as a Bearer header — see McpAuth. Throttle
// runs first so invalid keys burn the per-IP budget. A user who can't use
// ViewsMax right now (subscription ended, trial over) still gets HTTP 200:
// SafeCallTool answers every tools/call with the reason instead of running it.
Mcp::web('mcp', \App\Mcp\ViewsMaxServer::class)
    ->middleware(['throttle:mcp', 'mcp.auth', 'mcp.audit', 'mcp.notifications']);

// Streamable HTTP lets a client GET the endpoint to open a server-push stream
// and DELETE it to end a session; a server offering neither answers 405 (the
// spec's own wording). Cursor probes with GET on connect — left to the router,
// each probe raised MethodNotAllowed and was logged as an API error with a
// stack trace.
Route::match(['get', 'delete'], '/mcp', fn () => response()->noContent(405, ['Allow' => 'POST']));

// Meta platform lifecycle webhooks (Threads/Facebook/Instagram). Public — the
// signed_request signature is the authentication. Required callback URLs when
// configuring a Meta app's use case.
Route::match(['get', 'post'], '/social/{platform}/deauthorize', [SocialWebhookController::class, 'deauthorize']);
Route::match(['get', 'post'], '/social/{platform}/data-deletion', [SocialWebhookController::class, 'dataDeletion']);

// Telegram Bot API webhook. Public — the X-Telegram-Bot-Api-Secret-Token
// header is the authentication (registered by `php artisan telegram:set-webhook`).
Route::post('/telegram/webhook', [\App\Http\Controllers\TelegramController::class, 'webhook'])
    ->name('telegram.webhook');

// Protected routes (authentication required). `access.active` locks a user
// whose subscription has ended or whose free window has closed to the billing
// endpoints; everything else answers HTTP 402. `api.audit` logs calls made
// with a vmx_ API key (api_key_requests); it sits before access.active so
// refused calls are logged too. `agency.actor` runs an agency member's data
// requests as their agency's owner and refuses the rest (AgencyActor).
Route::middleware(['api.auth', 'agency.actor', 'api.audit', 'access.active'])->group(function () {

    // Outlier Multiplier Endpoint
    Route::get('/multiplier/{videoId}', [OutlierController::class, 'getMultiplier']);

    // Authentication routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/profile', [AuthController::class, 'profile']);
    Route::post('/refresh', [AuthController::class, 'refresh']);

    // Per-user preference toggles (e.g. publish-failure emails)
    Route::get('/user/settings', [\App\Http\Controllers\UserSettingsController::class, 'show']);
    Route::patch('/user/settings', [\App\Http\Controllers\UserSettingsController::class, 'update']);
    // Settings → "Delete my data": YouTube/Google data + grant revocation.
    Route::delete('/user-data', [\App\Http\Controllers\UserDataController::class, 'destroy']);

    // Boosts — like-threshold automations per connected X account
    Route::get('/boosts/settings', [\App\Http\Controllers\BoostSettingController::class, 'index']);
    Route::put('/boosts/settings/{socialAccountId}', [\App\Http\Controllers\BoostSettingController::class, 'update']);
    Route::get('/boosts/activity', [\App\Http\Controllers\BoostSettingController::class, 'activity']);

    // Legacy user route
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    // Title API Routes (protected)
    Route::prefix('titles')->group(function () {
        Route::get('/', [TitleController::class, 'index']);
        Route::post('/', [TitleController::class, 'store'])
            ->middleware(['restrict.free', 'check.credits:'.CreditService::TITLE_GENERATION_OPERATION]);
        Route::post('/search', [TitleController::class, 'search'])
            ->middleware(['restrict.free', 'check.credits:'.CreditService::TITLE_GENERATION_OPERATION]);
        Route::post('/enhance', [TitleController::class, 'enhanceTitlesWithChatGPT'])
            ->middleware(['restrict.free', 'check.credits:'.CreditService::TITLE_GENERATION_OPERATION]);
    });

    // Thumbnail API Routes (protected) — unified resource for generated + copied
    Route::prefix('thumbnails')->group(function () {
        Route::get('/', [ThumbnailController::class, 'index']);
        Route::post('/', [ThumbnailController::class, 'store'])->middleware(['restrict.free', 'check.credits:'.CreditService::THUMBNAIL_GENERATION_OPERATION]);
        Route::post('/copy', [ThumbnailController::class, 'copy'])->middleware(['restrict.free', 'check.credits:'.CreditService::FACE_SWAP_COPY_THUMBNAIL_OPERATION]);
        Route::get('/config', [ThumbnailController::class, 'config']);
        Route::post('/enhance-description', [ThumbnailController::class, 'enhanceDescription'])->middleware('restrict.free');
        Route::get('/{id}', [ThumbnailController::class, 'show']);
        Route::get('/{id}/status', [ThumbnailController::class, 'status']);
        Route::get('/{id}/download', [ThumbnailController::class, 'download']);
        Route::put('/{id}', [ThumbnailController::class, 'update'])->middleware(['restrict.free', 'check.credits:'.CreditService::THUMBNAIL_GENERATION_OPERATION]);
        Route::delete('/{id}', [ThumbnailController::class, 'destroy']);
    });

    // Script API Routes (protected)
    Route::prefix('scripts')->group(function () {
        Route::get('/', [ScriptController::class, 'index']);
        Route::post('/', [ScriptController::class, 'store'])->middleware(['restrict.free', 'check.credits:'.CreditService::SCRIPT_CREATE_OPERATION]);
        Route::get('/{id}', [ScriptController::class, 'show']);
        Route::get('/{id}/history', [ScriptController::class, 'history']);
        Route::get('/{id}/status', [ScriptController::class, 'status']);
        Route::put('/{id}/save', [ScriptController::class, 'save']); //
        Route::put('/{id}', [ScriptController::class, 'update'])->middleware(['restrict.free', 'check.credits:'.CreditService::SCRIPT_UPDATE_OPERATION]);
        Route::delete('/{id}', [ScriptController::class, 'destroy']);
    });

    Route::apiResource('library-components', App\Http\Controllers\LibraryComponentController::class);

    // Script Stages
    Route::put('scripts/{script}/research', [App\Http\Controllers\ScriptResearchController::class, 'update']);
    Route::post('scripts/{script}/research/generate', [App\Http\Controllers\ScriptResearchController::class, 'store']);
    Route::post('scripts/{script}/components', [App\Http\Controllers\ScriptComponentController::class, 'store']);
    Route::get('scripts/{script}/components', [App\Http\Controllers\ScriptComponentController::class, 'index']);
    Route::post('scripts/{script}/generate', [App\Http\Controllers\ScriptGenerationController::class, 'store']);

    // Video API Routes (protected)
    Route::prefix('videos')->group(function () {
        Route::get('/', [VideoController::class, 'index']);
        Route::post('/', [VideoController::class, 'store']);
        Route::get('/{id}', [VideoController::class, 'show']);
        Route::put('/{id}', [VideoController::class, 'update']);
        Route::delete('/{id}', [VideoController::class, 'destroy']);
        Route::post('/{id}/attach-titles', [VideoController::class, 'attachTitles']);
        Route::post('/{id}/detach-titles', [VideoController::class, 'detachTitles']);
        Route::post('/{id}/review', [VideoController::class, 'review'])->middleware('check.credits:'.CreditService::REVIEW_OPERATION);
    });

    // YouTube API quota dashboard (admin): today's counters vs .env caps + the ledger.
    Route::prefix('admin/youtube-quota')->middleware('role:admin')->group(function () {
        Route::get('/summary', [App\Http\Controllers\Admin\YouTubeQuotaController::class, 'summary']);
        Route::get('/ledger', [App\Http\Controllers\Admin\YouTubeQuotaController::class, 'ledger']);
    });

    // Outlier Search Routes (protected)
    Route::prefix('outliers')->group(function () {
        Route::get('/', [App\Http\Controllers\OutlierController::class, 'index']);
        Route::get('/channels', [App\Http\Controllers\OutlierController::class, 'channels']);
        // Add a creator channel by profile URL / @handle (background pull of recent videos)
        Route::post('/channels/add', [App\Http\Controllers\OutlierChannelIngestController::class, 'store'])
            ->middleware('throttle:outlier-channel-add');
        Route::get('/channels/ingests/{id}', [App\Http\Controllers\OutlierChannelIngestController::class, 'show'])->whereNumber('id');
        Route::post('/search', [App\Http\Controllers\OutlierController::class, 'search']);
        Route::post('/fetch', [App\Http\Controllers\OutlierController::class, 'fetchByUrl']);

        // Saved filter presets (per-user)
        Route::get('/saved-filters', [App\Http\Controllers\OutlierSavedFilterController::class, 'index']);
        Route::post('/saved-filters', [App\Http\Controllers\OutlierSavedFilterController::class, 'store']);
        Route::delete('/saved-filters/{id}', [App\Http\Controllers\OutlierSavedFilterController::class, 'destroy']);

        // Competitor channels (per-user)
        Route::get('/competitors', [App\Http\Controllers\OutlierCompetitorController::class, 'index']);
        Route::post('/competitors', [App\Http\Controllers\OutlierCompetitorController::class, 'store']);
        Route::delete('/competitors/{channelId}', [App\Http\Controllers\OutlierCompetitorController::class, 'destroy'])->whereNumber('channelId');

        // Saved-outliers library + tags (per-user)
        Route::get('/tags', [App\Http\Controllers\SavedOutlierController::class, 'tags']);
        Route::get('/library', [App\Http\Controllers\SavedOutlierController::class, 'index']);
        Route::post('/library', [App\Http\Controllers\SavedOutlierController::class, 'store']);
        Route::patch('/library/{id}', [App\Http\Controllers\SavedOutlierController::class, 'update']);
        Route::delete('/library/{id}', [App\Http\Controllers\SavedOutlierController::class, 'destroy']);

        // Single video + AI breakdown (registered last; {platform} is constrained so
        // these can never shadow the literal routes above)
        Route::get('/{platform}/{videoId}', [App\Http\Controllers\OutlierController::class, 'show'])
            ->whereIn('platform', ['youtube', 'tiktok', 'instagram']);
        Route::post('/{platform}/{videoId}/refresh-media', [App\Http\Controllers\OutlierController::class, 'refreshMedia'])
            ->whereIn('platform', ['instagram']);
        Route::post('/{platform}/{videoId}/feature', [App\Http\Controllers\OutlierController::class, 'toggleFeature'])
            ->whereIn('platform', ['youtube', 'tiktok', 'instagram'])->middleware('role:admin');
        Route::get('/{platform}/{videoId}/breakdown', [App\Http\Controllers\OutlierBreakdownController::class, 'show'])
            ->whereIn('platform', ['youtube', 'tiktok', 'instagram']);
        Route::post('/{platform}/{videoId}/breakdown', [App\Http\Controllers\OutlierBreakdownController::class, 'store'])
            ->whereIn('platform', ['youtube', 'tiktok', 'instagram']);
    });

    // Analyzer Status Routes (protected)
    Route::prefix('title-scores')->group(function () {
        Route::get('/{id}/status', [TitleScoreController::class, 'getStatus']);
    });

    Route::prefix('thumbnail-scores')->group(function () {
        Route::get('/{id}/status', [ThumbnailScoreController::class, 'getStatus']);
    });

    // Viral Title API Routes (protected)
    Route::prefix('viral-titles')->group(function () {
        Route::get('/', [ViralTitleController::class, 'index']);
        Route::post('/', [ViralTitleController::class, 'store']);
        Route::get('/{id}', [ViralTitleController::class, 'show']);
        Route::put('/{id}', [ViralTitleController::class, 'update']);
        Route::delete('/{id}', [ViralTitleController::class, 'destroy']);
    });

    // Plan management routes (customer access)
    Route::prefix('plans')->group(function () {
        Route::get('/', [PlanController::class, 'index']);
        Route::get('/{id}', [PlanController::class, 'show']);
    });

    // User plan management routes (authenticated users)
    Route::prefix('user-plans')->group(function () {
        Route::get('/current', [UserPlanController::class, 'getCurrentPlan']);
        Route::post('/checkout', [UserPlanController::class, 'createCheckoutSession']);
        Route::post('/subscribe', [UserPlanController::class, 'subscribe']);
        Route::post('/change-plan', [UserPlanController::class, 'changePlan']);
        Route::get('/history', [UserPlanController::class, 'getHistory']);
    });

    // Subscription management routes (authenticated users)
    Route::prefix('subscriptions')->group(function () {
        Route::post('/{subscriptionId}/cancel', [UserPlanController::class, 'cancelSubscriptionViaStripe']);
        // The stay-instead-of-cancelling discount the cancel dialog offers.
        Route::get('/{subscriptionId}/retention-offer', [RetentionOfferController::class, 'show']);
        Route::post('/{subscriptionId}/retention-offer/accept', [RetentionOfferController::class, 'accept']);
    });

    // YouTube OAuth routes (authenticated users)
    Route::prefix('auth/youtube')->group(function () {
        Route::post('/exchange', [YouTubeOAuthController::class, 'exchange']);
        Route::post('/refresh', [YouTubeOAuthController::class, 'refresh']);
        Route::get('/status', [YouTubeOAuthController::class, 'status']);
    });

    // Onboarding gate
    Route::post('/onboarding/complete', [OnboardingController::class, 'complete']);

    // MCP API key (single key per user, rotate-to-invalidate).
    Route::get('/user/api-key', [ApiKeyController::class, 'show']);
    Route::post('/user/api-key/rotate', [ApiKeyController::class, 'rotate'])
        ->middleware('throttle:mcp-key-rotate');

    // MCP audit log — what the user's AI assistants did on their account.
    Route::get('/user/mcp-activity', [\App\Http\Controllers\McpActivityController::class, 'index']);

    // Connections (multi-provider OAuth). YouTube is handled by the explicit
    // route above; this generic exchange covers tiktok|instagram.
    Route::get('/connections', [ConnectionController::class, 'index']);
    Route::delete('/connections/{id}', [ConnectionController::class, 'destroy']);

    // Beehiiv API-key connection (per user; key stored encrypted, never returned).
    Route::get('/beehiiv/connection', [\App\Http\Controllers\BeehiivController::class, 'show']);
    Route::post('/beehiiv/connection', [\App\Http\Controllers\BeehiivController::class, 'store']);
    Route::delete('/beehiiv/connection', [\App\Http\Controllers\BeehiivController::class, 'destroy']);
    Route::get('/beehiiv/posts', [\App\Http\Controllers\BeehiivController::class, 'posts']);
    Route::post('/auth/{provider}/exchange', [ConnectionController::class, 'exchange'])
        ->whereIn('provider', ['tiktok', 'instagram']);

    // TikTok publishing prerequisites: creator info drives the required privacy /
    // interaction options in the composer before a post can be published.
    Route::get('/connections/tiktok/creator-info', [ConnectionController::class, 'tiktokCreatorInfo']);

    // Stripe trial billing
    Route::post('/billing/stripe/setup-intent', [BillingController::class, 'setupIntent']);
    Route::post('/billing/stripe/subscribe', [BillingController::class, 'subscribe']);
    Route::post('/billing/stripe/portal', [BillingController::class, 'billingPortal']);
    Route::get('/billing/status', [BillingController::class, 'status']);

    // Feature requests
    Route::get('/feature-requests', [FeatureRequestController::class, 'index']);
    Route::post('/feature-requests', [FeatureRequestController::class, 'store']);
    Route::post('/feature-requests/{id}/upvote', [FeatureRequestController::class, 'upvote']);
    Route::patch('/feature-requests/{id}/status', [FeatureRequestController::class, 'updateStatus'])->middleware('role:admin');

    // Social media accounts: connect & manage (Facebook, Instagram, Threads,
    // LinkedIn, Bluesky, X, TikTok, YouTube, Pinterest, Google My Business).
    Route::prefix('social')->group(function () {
        // Supported platforms + whether each is configured.
        Route::get('/platforms', [SocialAccountController::class, 'platforms']);

        // Connected accounts.
        Route::get('/accounts', [SocialAccountController::class, 'index']);
        Route::delete('/accounts/{id}', [SocialAccountController::class, 'destroy']);
        Route::get('/accounts/{id}/boards', [SocialAccountController::class, 'boards']);
        Route::post('/accounts/{id}/boards', [SocialAccountController::class, 'createBoard']);

        // OAuth connect flow (frontend opens the URL, then posts back the code).
        Route::get('/{platform}/auth-url', [SocialAccountController::class, 'authUrl']);
        Route::post('/{platform}/exchange', [SocialAccountController::class, 'exchange']);

        // Telegram: a one-time code the user posts in their channel or group,
        // then /telegram/connect {code} (polled until the bot has seen it).
        Route::post('/telegram/connect-code', [\App\Http\Controllers\TelegramController::class, 'connectCode'])
            ->middleware('throttle:telegram-connect-code');

        // Credential-based connect (non-OAuth platforms, e.g. Bluesky, Telegram).
        Route::post('/{platform}/connect', [SocialAccountController::class, 'connectWithCredentials'])
            ->middleware('throttle:social-connect');

        // Published X posts (both stores) — for pinning tracking links.
        Route::get('/x/posts', [SocialPostController::class, 'xPosts']);

        // X user search for the composer's @mention typeahead.
        Route::get('/x/users/search', [XUserSearchController::class, 'search'])->middleware('throttle:x-mention');

        // Posting.
        Route::get('/posts', [SocialPostController::class, 'index']);
        Route::post('/posts', [SocialPostController::class, 'store']);
        Route::get('/posts/{id}', [SocialPostController::class, 'show']);
        Route::post('/posts/{id}/retry', [SocialPostController::class, 'retry']);
    });

    // Channel routes (authenticated users)
    Route::prefix('channels')->group(function () {
        Route::get('/', [ChannelController::class, 'index']);
        Route::get('/{id}', [ChannelController::class, 'show']);
        Route::get('/{id}/videos', [ChannelController::class, 'getVideos']);
        Route::post('/{id}/fetch-videos', [ChannelController::class, 'fetchVideos']);
        Route::post('/{channel}/refresh', [ChannelController::class, 'refresh']);
        Route::get('/{id}/analytics/comprehensive', [ChannelController::class, 'getComprehensiveAnalytics']);
        Route::get('/{id}/playlists', [ChannelController::class, 'getPlaylists']);
        Route::delete('/{id}', [ChannelController::class, 'destroy']);
    });

    // Privacy consent routes (authenticated users)
    Route::prefix('user/consent')->group(function () {
        Route::post('/check', [PrivacyConsentController::class, 'check']);
        Route::post('/record', [PrivacyConsentController::class, 'record']);
        Route::post('/withdraw', [PrivacyConsentController::class, 'withdraw']);
    });

    // AI Model API Routes (protected)
    Route::prefix('ai-models')->group(function () {
        Route::get('/', [AiModelController::class, 'index']);
        Route::post('/', [AiModelController::class, 'store']);
        Route::get('/types', [AiModelController::class, 'getModelTypes']);
        Route::get('/ethnicities', [AiModelController::class, 'getEthnicities']);
        Route::get('/{aiModel}', [AiModelController::class, 'show']);
        Route::delete('/{aiModel}', [AiModelController::class, 'destroy']);
    });

    // Prompt API Routes (protected)
    Route::prefix('prompts')->group(function () {
        Route::get('/', [PromptController::class, 'index']);
        Route::get('/types', [PromptController::class, 'getTypes']);
        Route::get('/type/{typeName}', [PromptController::class, 'getByType']);
        Route::get('/{prompt}', [PromptController::class, 'show']);
        // Prompts are global (they feed every user's image generation): admin-only writes.
        Route::put('/{prompt}', [PromptController::class, 'update'])->middleware('role:admin');
    });

    // Image Generation API Routes (Flux 2) - protected
    Route::prefix('image/generate')->group(function () {
        Route::get('/config', [ImageGenerationController::class, 'config']);
        Route::get('/', [ImageGenerationController::class, 'index']);
        Route::post('/', [ImageGenerationController::class, 'store']);
        Route::get('/{id}', [ImageGenerationController::class, 'show']);
        Route::get('/{id}/status', [ImageGenerationController::class, 'status']);
        Route::get('/{id}/download', [ImageGenerationController::class, 'download']);
        Route::delete('/{id}', [ImageGenerationController::class, 'destroy']);
    });

    // User Default Reference Image Routes (protected)
    Route::prefix('user/default-image')->group(function () {
        Route::get('/', [DefaultImageController::class, 'show']);
        Route::post('/', [DefaultImageController::class, 'store']);
        Route::delete('/', [DefaultImageController::class, 'destroy']);
    });

    // Conversion Tracking (Protected/User)
    Route::get('tracking-events/offers', [TrackingEventController::class, 'getOffers']);
    Route::get('tracking-events/stats', [TrackingEventController::class, 'getStats']);
    Route::get('tracking-events/timeseries', [TrackingEventController::class, 'getTimeseries']);
    Route::get('tracking-events/sources', [TrackingEventController::class, 'getSources']);

    // Audience Growth: per-platform follower series + engagement-ranked posts.
    Route::get('analytics/performance', [\App\Http\Controllers\AnalyticsPerformanceController::class, 'index']);
    Route::get('goal-types', [GoalTypeController::class, 'index']); // Seeded conversion event types
    Route::apiResource('tracking-events', TrackingEventController::class);
    Route::apiResource('tracking-links', TrackingLinkController::class)->except(['index']); // Standard CRUD
    Route::get('/tracking-events/{event}/links', [TrackingLinkController::class, 'index']); // Nested List

    // Content (long-form body + optional media file), attachable to an Offer
    Route::get('contents/{id}/media', [ContentController::class, 'media']);
    Route::apiResource('contents', ContentController::class)->parameters(['contents' => 'id']);

    // Brands: named groups of connected accounts for one-click composer selection.
    Route::apiResource('brands', BrandController::class)->only(['index', 'store', 'update', 'destroy']);

    // Reviewers a post can be assigned to: every agency role.
    Route::get('/agency/assignees', [\App\Http\Controllers\Agency\AgencyMemberController::class, 'assignees']);

    // Agency management (owner of a live agency plan, or its agency admins).
    Route::prefix('agency')->middleware('agency.admin')->group(function () {
        Route::get('/members', [\App\Http\Controllers\Agency\AgencyMemberController::class, 'index']);
        Route::get('/members/suggest', [\App\Http\Controllers\Agency\AgencyMemberController::class, 'suggest']);
        Route::post('/members', [\App\Http\Controllers\Agency\AgencyMemberController::class, 'store'])->middleware('throttle:auth-mail');
        Route::patch('/members/{id}', [\App\Http\Controllers\Agency\AgencyMemberController::class, 'update'])->whereNumber('id');
        Route::delete('/members/{id}', [\App\Http\Controllers\Agency\AgencyMemberController::class, 'destroy'])->whereNumber('id');
        Route::post('/members/{id}/resend-invite', [\App\Http\Controllers\Agency\AgencyMemberController::class, 'resend'])->whereNumber('id')->middleware('throttle:auth-mail');

        // A brand's no-login client review link.
        Route::get('/brands/{brand}/review-link', [\App\Http\Controllers\Agency\BrandReviewLinkController::class, 'show'])->whereNumber('brand');
        Route::post('/brands/{brand}/review-link', [\App\Http\Controllers\Agency\BrandReviewLinkController::class, 'store'])->whereNumber('brand');
        Route::delete('/brands/{brand}/review-link', [\App\Http\Controllers\Agency\BrandReviewLinkController::class, 'destroy'])->whereNumber('brand');

        // Report branding and scheduled PDF reports (Settings).
        Route::get('/branding', [\App\Http\Controllers\Agency\AgencyReportController::class, 'branding']);
        Route::post('/branding', [\App\Http\Controllers\Agency\AgencyReportController::class, 'saveBranding']);
        Route::delete('/branding/logo', [\App\Http\Controllers\Agency\AgencyReportController::class, 'deleteLogoAction']);
        Route::get('/report-schedules', [\App\Http\Controllers\Agency\AgencyReportController::class, 'index']);
        Route::post('/report-schedules', [\App\Http\Controllers\Agency\AgencyReportController::class, 'store']);
        Route::patch('/report-schedules/{id}', [\App\Http\Controllers\Agency\AgencyReportController::class, 'update'])->whereNumber('id');
        Route::delete('/report-schedules/{id}', [\App\Http\Controllers\Agency\AgencyReportController::class, 'destroy'])->whereNumber('id');
        Route::post('/report-schedules/{id}/send', [\App\Http\Controllers\Agency\AgencyReportController::class, 'send'])->whereNumber('id')->middleware('throttle:10,1');
        Route::get('/reports/preview', [\App\Http\Controllers\Agency\AgencyReportController::class, 'preview'])->middleware('throttle:20,1');
    });

    // Multi-platform Posts (compose + schedule)
    Route::post('/posts/media', [PostMediaController::class, 'store']);
    // Presigned direct-to-R2 media uploads (browser → bucket, no server relay).
    Route::post('/posts/media/direct', [\App\Http\Controllers\PostMediaDirectUploadController::class, 'store']);
    Route::post('/posts/media/direct/complete', [\App\Http\Controllers\PostMediaDirectUploadController::class, 'complete']);
    Route::post('/posts/media/direct/abort', [\App\Http\Controllers\PostMediaDirectUploadController::class, 'abort']);
    // Retry publishing for a single failed platform target (leaves siblings alone).
    Route::post('/posts/{post}/targets/{target}/retry', [PostController::class, 'retryTarget']);
    // Media library (per brand).
    Route::get('/media', [\App\Http\Controllers\MediaAssetController::class, 'index']);
    Route::patch('/media/{id}', [\App\Http\Controllers\MediaAssetController::class, 'update'])->whereNumber('id');
    Route::delete('/media/{id}', [\App\Http\Controllers\MediaAssetController::class, 'destroy'])->whereNumber('id');
    // Review workflow: internal comments and approve / request changes.
    Route::get('/posts/{post}/review-comments', [\App\Http\Controllers\PostReviewController::class, 'index']);
    Route::post('/posts/{post}/review-comments', [\App\Http\Controllers\PostReviewController::class, 'store']);
    Route::delete('/posts/{post}/review-comments/{comment}', [\App\Http\Controllers\PostReviewController::class, 'destroy'])->whereNumber('comment');
    Route::post('/posts/{post}/review', [\App\Http\Controllers\PostReviewController::class, 'decide']);
    Route::apiResource('posts', PostController::class);
});
