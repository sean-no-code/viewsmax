<?php

use App\Http\Controllers\Auth\WebConnectController;
use App\Http\Controllers\Auth\WebBillingController;
use App\Http\Controllers\Auth\WebRegisterController;
use App\Http\Controllers\Oauth\McpClientRegistrationController;
use App\Http\Controllers\Oauth\McpOAuthMetadataController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

// API host root: send people to the app. (This replaced Laravel's stock
// welcome page, the only thing the backend ever used Vite/npm for.)
Route::get('/', fn () => redirect()->away(rtrim((string) config('app.frontend_url'), '/')));

// OAuth 2.1 discovery for the MCP server: protected-resource metadata,
// authorization-server metadata, and Dynamic Client Registration. Well-known
// URIs must live at the true root, not under /api's prefix — that's why these
// are here rather than in routes/api.php. RFC 9728: for a resource at /api/mcp,
// clients try the path-suffixed document first, then the root one; both
// describe /api/mcp.
Route::get('/.well-known/oauth-protected-resource', [McpOAuthMetadataController::class, 'protectedResource']);
Route::get('/.well-known/oauth-protected-resource/api/mcp', [McpOAuthMetadataController::class, 'protectedResource']);
Route::get('/.well-known/oauth-authorization-server', [McpOAuthMetadataController::class, 'authorizationServer']);
Route::post('/oauth/register', [McpClientRegistrationController::class, 'store']);

// OpenAI plugin domain verification: returns the submission token as plain
// text, and nothing else, so their portal can confirm we control this domain.
Route::get('/.well-known/openai-apps-challenge', function () {
    abort_unless($token = config('mcp.openai_apps_challenge_token'), 404);

    return response((string) $token, 200, ['Content-Type' => 'text/plain']);
});

// Google Connected Apps domain verification: their console fetches this JSON
// and looks for the token it issued among verification_tokens.
Route::get('/.well-known/google-connected-apps', function () {
    $tokens = array_values(array_filter(array_map('trim', explode(',', (string) config('services.google.connected_apps_verification_tokens')))));

    abort_if($tokens === [], 404);

    return response()->json(['verification_tokens' => $tokens]);
});

// This app is otherwise API-only (the SPA does its own token-based login),
// but Passport's OAuth authorize/consent screen needs a real browser session
// (the 'web' guard) — this is the one place a session-based login is needed,
// so unauthenticated browser hits to /oauth/authorize land here instead of
// the SPA's token-based login.
Route::get('/login', function (Request $request) {
    if ($request->expectsJson()) {
        return response()->json([
            'message' => 'Authentication required. Please use the API login endpoint.',
            'api_login_url' => url('/api/login'),
        ], 401);
    }

    return view('auth.login');
})->name('login');

Route::post('/login', function (Request $request) {
    $credentials = $request->validate([
        'email' => 'required|email',
        'password' => 'required|string',
    ]);

    if (! \Illuminate\Support\Facades\Auth::guard('web')->attempt($credentials)) {
        return back()->withErrors(['email' => 'Those credentials don\'t match an account.'])->onlyInput('email');
    }

    $request->session()->regenerate();

    return redirect()->intended('/');
})->middleware('throttle:auth');

// End the browser session (the consent screen and setup pages run on the
// 'web' guard; the SPA's own sign-out doesn't touch it).
Route::post('/logout', function (Request $request) {
    \Illuminate\Support\Facades\Auth::guard('web')->logout();
    $request->session()->invalidate();
    $request->session()->regenerateToken();

    return redirect()->route('login');
})->name('web.logout');

// Signup on the API host for the agent flow (see WebRegisterController).
Route::get('/register', [WebRegisterController::class, 'create'])->name('register');
Route::post('/register', [WebRegisterController::class, 'store'])->middleware('throttle:6,1');
// The emailed magic link for agent signups lands here (public: the user may
// open it in a fresh browser), verifies, logs into the web guard and continues.
Route::get('/verify-email', [WebRegisterController::class, 'verifyEmail'])->name('verify-email.web');

Route::middleware('auth:web')->group(function () {
    Route::get('/register/verify', [WebRegisterController::class, 'verify'])->name('register.verify');
    Route::post('/register/resend-verification', [WebRegisterController::class, 'resendVerification'])->name('register.resend')->middleware('throttle:3,1');

    Route::middleware('access.web')->group(function () {
        // The goals step (same questions as the SPA wizard's first step).
        Route::get('/register/goals', [WebRegisterController::class, 'goals'])->name('register.goals');
        Route::post('/register/goals', [WebRegisterController::class, 'storeGoals'])->name('register.goals.store')->middleware('throttle:10,1');
        Route::get('/register/setup', [WebRegisterController::class, 'setup'])->name('register.setup');
        // The card step. EnsureWebAccess lets a user without a card reach
        // this page (it is where the denial sends them) and nothing past it.
        Route::get('/register/billing', [WebBillingController::class, 'show'])->name('register.billing');
        Route::post('/register/billing', [WebBillingController::class, 'store'])->middleware('throttle:10,1');
        Route::get('/register/continue', [WebRegisterController::class, 'continue'])->name('register.continue');
        Route::get('/connect/{platform}', [WebConnectController::class, 'start'])->name('connect.start');
        Route::get('/connect/{platform}/callback', [WebConnectController::class, 'callback'])->name('connect.callback');
        Route::post('/connect/{platform}/credentials', [WebConnectController::class, 'credentials'])->name('connect.credentials')->middleware('throttle:10,1');
    });
});

Route::get('/oauth/callback', function (Request $request) {
    $code = $request->get('code');
    $error = $request->get('error');
    $state = $request->get('state');

    $frontendUrl = env('FRONTEND_URL', '<localhost:5173>');

    if ($error) {
        return redirect("{$frontendUrl}/oauth/callback?error=" . urlencode($error));
    }

    if ($code) {
        return redirect("{$frontendUrl}/oauth/callback?code=" . urlencode($code) . "&state=" . urlencode($state));
    }

    return redirect("{$frontendUrl}/oauth/callback");
});

// Tracked shortlink redirect — public, no auth (links live in social captions).
Route::get('/l/{slug}', \App\Http\Controllers\ShortLinkRedirectController::class)
    ->where('slug', '[A-Za-z0-9]+');

// Signed proxy that streams post media from R2 through our verified domain, so
// TikTok/Instagram PULL_FROM_URL can fetch it. The signature is the access
// control — external platforms fetch server-side and can't authenticate.
Route::get('/media/download/{ref}', \App\Http\Controllers\MediaDownloadController::class)
    ->middleware('signed')
    ->name('media.download');

// Public route to serve thumbnail images
Route::get('/thumbnails/{userId}/{thumbnailId}/{filename}', function ($userId, $thumbnailId, $filename) {
    $filePath = "thumbnails/{$userId}/{$thumbnailId}/{$filename}";
    
    if (!Storage::disk('public')->exists($filePath)) {
        abort(404, 'Thumbnail not found');
    }
    
    $file = Storage::disk('public')->get($filePath);
    $mimeType = Storage::disk('public')->mimeType($filePath);
    
    return response($file, 200)
        ->header('Content-Type', $mimeType)
        ->header('Cache-Control', 'public, max-age=3600');
})->name('thumbnails.public');

// Public route to serve AI model images
Route::get('/ai-models/{userId}/{filename}', function ($userId, $filename) {
    $filePath = "ai-models/{$userId}/{$filename}";
    
    if (!Storage::disk('public')->exists($filePath)) {
        abort(404, 'AI model image not found');
    }
    
    $file = Storage::disk('public')->get($filePath);
    $mimeType = Storage::disk('public')->mimeType($filePath);
    
    return response($file, 200)
        ->header('Content-Type', $mimeType)
        ->header('Cache-Control', 'public, max-age=3600');
})->name('ai-models.public');

// Public route to serve temporary zip files (for Replicate training)
Route::get('/storage/temp/{filename}', function ($filename) {
    $filePath = "temp/{$filename}";
    
    if (!Storage::disk('public')->exists($filePath)) {
        abort(404, 'Zip file not found');
    }
    
    $file = Storage::disk('public')->get($filePath);
    
    return response($file, 200)
        ->header('Content-Type', 'application/zip')
        ->header('Content-Disposition', 'attachment; filename="' . $filename . '"')
        ->header('Cache-Control', 'public, max-age=3600');
})->name('temp.zip.public');


