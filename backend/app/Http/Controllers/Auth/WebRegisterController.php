<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\OnboardingProfileRequest;
use App\Mcp\Tools\CreatePost;
use App\Models\OnboardingProfile;
use App\Models\User;
use App\Support\UserAccess;
use App\Services\Registration;
use App\Services\Social\SocialProviderManager;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Browser signup on the API host, the companion to the /login bridge in
 * routes/web.php. AI agents (Claude, ChatGPT, ...) send brand-new users to
 * /oauth/authorize → /login → here. Signup logs straight into the 'web' guard
 * (no email-verification gate on this guard; the SPA's own login keeps it) and
 * continues to /register/goals (the same questions as the SPA wizard's first
 * step), then /register/setup, where the user connects channels, and then
 * returns to the intended consent screen to grant the agent access.
 */
class WebRegisterController extends Controller
{
    use Concerns\RemembersAgentSignup;

    /**
     * Session keys holding the agent's /oauth/authorize URL (and client name)
     * for the whole signup → connect → consent chain. Laravel's own
     * `url.intended` is a shared key that any guest redirect (e.g. a provider
     * callback arriving without the session cookie) can overwrite, so the
     * flow keeps its own copy from the first time it sees the authorize URL.
     */
    public const SESSION_AUTHORIZE_URL = 'agent_signup.authorize_url';

    public const SESSION_CLIENT = 'agent_signup.client';

    public function create(Request $request)
    {
        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Use the API register endpoint.',
                'api_register_url' => url('/api/register'),
            ], 401);
        }

        return view('auth.register', [
            'client' => $this->rememberAgent($request),
        ]);
    }

    public function store(Request $request, Registration $registration)
    {
        // unique:users compares as stored (lowercase), so normalise first.
        $request->merge(['email' => User::normalizeEmail($request->input('email'))]);
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email:rfc,filter|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'marketing_consent' => 'nullable|boolean',
        ]);

        $client = $this->rememberAgent($request);

        $user = $registration->register([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'marketing_consent' => $request->boolean('marketing_consent'),
        ], User::SIGNUP_SOURCE_AGENT, $client);

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return redirect()->route('register.verify');
    }

    /** "Check your email": parked here until the magic link is clicked. */
    public function verify(Request $request)
    {
        $user = $request->user();

        if ($user->email_verified_at) {
            return redirect()->route(self::onboardingStep($user));
        }

        return view('auth.verify', [
            'email' => $user->email,
            'client' => $this->rememberAgent($request),
        ]);
    }

    /**
     * The emailed link. Verifies, signs the user into the web guard (the link
     * may be opened in a fresh browser) and continues to the connect step.
     */
    public function verifyEmail(Request $request, Registration $registration)
    {
        $user = $request->filled('token') ? $registration->verifyToken((string) $request->query('token')) : null;

        if (! $user) {
            $target = Auth::guard('web')->check() ? route('register.verify') : route('login');

            return redirect()->to($target)->with('error', 'This verification link is invalid or has expired. Request a new one below.');
        }

        if (Auth::guard('web')->id() !== $user->id) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();
        } else {
            // Same session: swap in the freshly verified instance so the gate
            // doesn't keep seeing the pre-verification copy.
            Auth::guard('web')->setUser($user);
        }

        return redirect()->route(self::onboardingStep($user))->with('status', $user->needsOnboardingGoals()
            ? 'Email verified. Now tell us what you are here to do.'
            : 'Email verified. Now connect your channels.');
    }

    /** Where a verified user picks up: the goals step until it is answered, then setup. */
    public static function onboardingStep(User $user): string
    {
        return $user->needsOnboardingGoals() ? 'register.goals' : 'register.setup';
    }

    /**
     * "What are you here to do?": the goals step, asked once, before channels
     * and the card. Users who answered it (or finished onboarding before it
     * existed) go on to setup.
     */
    public function goals(Request $request)
    {
        $user = $request->user();
        if (! $user->needsOnboardingGoals()) {
            return redirect()->route('register.setup');
        }

        return view('auth.goals', [
            'client' => $this->rememberAgent($request),
            'hasAgent' => $request->session()->has(self::SESSION_AUTHORIZE_URL),
            'needsCard' => UserAccess::denial($user)?->code === UserAccess::PAYMENT_REQUIRED,
            'maxGoals' => OnboardingProfile::MAX_GOALS,
        ]);
    }

    public function storeGoals(OnboardingProfileRequest $request)
    {
        OnboardingProfile::record($request->user(), $request->validated(), User::SIGNUP_SOURCE_AGENT);

        return redirect()->route('register.setup');
    }

    /**
     * "Set up your account": connect channels here on the API host, then add
     * a card (register.billing) and continue to the consent screen. Lists
     * only platforms a user can post to.
     */
    public function setup(Request $request, SocialProviderManager $providers)
    {
        $user = $request->user();
        if ($user->needsOnboardingGoals()) {
            return redirect()->route('register.goals');
        }
        $postable = CreatePost::availablePlatforms();
        $accounts = $user->socialAccounts()->get()->groupBy('platform');

        // YouTube, X, Instagram and Facebook first; the rest keep catalog order.
        $priority = array_flip(['youtube', 'x', 'instagram', 'facebook']);
        $platforms = collect($providers->catalog())
            ->filter(fn (array $p) => in_array($p['platform'], $postable, true))
            ->map(fn (array $p) => $p + ['accounts' => $accounts->get($p['platform'], collect())])
            ->sortBy(fn (array $p, int $i) => ($priority[$p['platform']] ?? 100) * 100 + $i)
            ->values();

        $client = $this->rememberAgent($request);

        return view('auth.setup', [
            'client' => $client,
            // No pending /oauth/authorize (e.g. signup started from the header
            // button): there's nothing to approve, so Continue goes to the app.
            'hasAgent' => $request->session()->has(self::SESSION_AUTHORIZE_URL),
            'platforms' => $platforms,
            // Telegram connects by posting a one-time code in the chat (no OAuth).
            'telegram' => $platforms->contains('platform', 'telegram') ? [
                'code' => app(\App\Services\Social\Telegram\TelegramConnectCodes::class)->currentOrIssue($user)['code'],
                'bot' => app(\App\Services\Social\Telegram\TelegramBotApi::class)->botUsername(),
            ] : null,
            'connectedCount' => $user->socialAccounts()->count(),
            // Step 3 is the card (WebBillingController) while the paywall applies.
            'needsCard' => UserAccess::denial($user)?->code === UserAccess::PAYMENT_REQUIRED,
        ]);
    }

    /** Send the verification link again from the setup page. */
    public function resendVerification(Request $request, Registration $registration)
    {
        $user = $request->user();

        if (is_null($user->email_verified_at)) {
            $registration->sendVerificationEmail($user);
        }

        return redirect()->route('register.verify')->with('status', 'Verification email sent to '.$user->email.'.');
    }

    /**
     * Continue to the consent screen (or the app's sign-in when nothing was
     * pending). This is where the agent flow finishes onboarding, so it stamps
     * onboarding_completed_at the way the SPA's wizard does through
     * OnboardingController; access.web has already held anyone without a card.
     */
    public function continue(Request $request)
    {
        $user = $request->user();
        // Finishing onboarding needs the goals, however the user got here
        // (e.g. the card step reached straight from the consent screen).
        if ($user->needsOnboardingGoals()) {
            return redirect()->route('register.goals');
        }
        if (is_null($user->onboarding_completed_at) && $user->canCompleteOnboarding()) {
            $user->forceFill(['onboarding_completed_at' => now()])->save();
        }

        $this->rememberAgent($request);
        $authorizeUrl = $request->session()->pull(self::SESSION_AUTHORIZE_URL);
        $request->session()->forget([self::SESSION_CLIENT, 'url.intended']);

        return redirect()->to($authorizeUrl ?: rtrim((string) config('app.frontend_url'), '/').'/auth');
    }
}
