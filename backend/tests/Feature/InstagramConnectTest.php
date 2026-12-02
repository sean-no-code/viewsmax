<?php

namespace Tests\Feature;

use App\Models\SocialAccount;
use App\Models\User;
use App\Services\Social\Providers\InstagramProvider;
use App\Services\Social\SocialConnectException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

/**
 * Regression (real prod failure): connectFromCode silently fell back to the
 * 1-hour SHORT-LIVED token (with token_expires_at = null → treated as valid
 * forever, never refreshed) when the long-lived exchange failed. A "successful"
 * reconnect then died within the hour with OAuthException 190 at publish time,
 * looping the user through reconnect → expired → reconnect.
 */
class InstagramConnectTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['social.platforms.instagram.client_id' => 'id', 'social.platforms.instagram.client_secret' => 'secret']);
    }

    public function test_failed_long_lived_exchange_fails_loudly_instead_of_storing_the_short_token(): void
    {
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response(['access_token' => 'short-lived', 'user_id' => 'ig-1'], 200),
            'graph.instagram.com/access_token*' => Http::response(['error' => ['message' => 'bad secret']], 400),
            'graph.instagram.com/*' => Http::response([], 200),
        ]);

        $this->expectException(RuntimeException::class);

        (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');

        // Nothing half-connected may be stored — the popup shows the real error.
        $this->assertSame(0, SocialAccount::count());
    }

    public function test_failed_long_lived_exchange_looks_up_the_account_with_the_short_token(): void
    {
        // Graph rejected a non-empty short token in production for one account while
        // another connected fine, so the failure path must identify the account
        // (account_type) using the still-valid short-lived token.
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response(['access_token' => 'short-lived', 'user_id' => 'ig-1'], 200),
            'graph.instagram.com/access_token*' => Http::response(['error' => ['message' => 'Unsupported request - method type: get', 'code' => 100]], 400),
            'graph.instagram.com/*/me*' => Http::response(['user_id' => 'ig-1', 'username' => 'someone', 'account_type' => 'PERSONAL'], 200),
        ]);

        try {
            (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');
            $this->fail('expected the connect to fail');
        } catch (RuntimeException $e) {
            $this->assertStringContainsString('Unsupported request', $e->getMessage());
        }

        Http::assertSent(fn ($request) => str_contains($request->url(), 'graph.instagram.com/')
            && str_contains($request->url(), '/me')
            && $request->hasHeader('Authorization', 'Bearer short-lived'));
        $this->assertSame(0, SocialAccount::count());
    }

    public function test_successful_connect_stores_the_long_lived_token_with_a_real_expiry(): void
    {
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response(['access_token' => 'short-lived', 'user_id' => 'ig-1'], 200),
            'graph.instagram.com/access_token*' => Http::response(['access_token' => 'long-lived', 'expires_in' => 5184000], 200),
            'graph.instagram.com/*/me*' => Http::response(['user_id' => 'ig-1', 'username' => 'viewsmax'], 200),
            'graph.instagram.com/*' => Http::response(['user_id' => 'ig-1', 'username' => 'viewsmax'], 200),
        ]);

        (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');

        $account = SocialAccount::sole();
        $this->assertSame('connected', $account->status);
        $this->assertSame('long-lived', $account->access_token);
        $this->assertNotNull($account->token_expires_at);
        $this->assertTrue($account->token_expires_at->gt(now()->addDays(50)));

        // Profile lookups go through the shared Meta Graph version (config/social.php).
        Http::assertSent(fn ($request) => str_starts_with($request->url(), 'https://graph.instagram.com/v25.0/me'));
    }

    /**
     * Regression (customer-reported): Meta documents the short-lived token
     * response as {"data":[{...}]}. Reading only the flat shape left the token
     * null, and the long-lived exchange went out with an empty access_token —
     * Graph answered "Unsupported request - method type: get" (code 100).
     */
    public function test_data_wrapped_short_lived_response_is_parsed(): void
    {
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response([
                'data' => [['access_token' => 'short-lived', 'user_id' => 'ig-1', 'permissions' => 'instagram_business_basic,instagram_business_content_publish,instagram_business_manage_comments']],
            ], 200),
            'graph.instagram.com/access_token*' => Http::response(['access_token' => 'long-lived', 'expires_in' => 5184000], 200),
            'graph.instagram.com/*' => Http::response(['user_id' => 'ig-1', 'username' => 'viewsmax'], 200),
        ]);

        (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');

        Http::assertSent(fn ($request) => str_contains($request->url(), 'graph.instagram.com/access_token')
            && $request['access_token'] === 'short-lived');

        $account = SocialAccount::sole();
        $this->assertSame('ig-1', $account->platform_account_id);
        $this->assertSame('long-lived', $account->access_token);
    }

    /**
     * A user who unticks "publish content" on the consent screen still gets a
     * token; storing it meant every later post failed with a raw (#200)/190
     * body. The connect itself must fail and name what to re-tick.
     */
    public function test_unticked_publish_permission_fails_the_connect_naming_it(): void
    {
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response([
                'access_token' => 'short-lived',
                'user_id' => 'ig-1',
                'permissions' => ['instagram_business_basic', 'instagram_business_manage_comments'],
            ], 200),
            'graph.instagram.com/*' => Http::response(['access_token' => 'long-lived', 'expires_in' => 5184000], 200),
        ]);

        try {
            (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');
            $this->fail('expected the connect to fail');
        } catch (SocialConnectException $e) {
            $this->assertStringContainsString('instagram_business_content_publish', $e->getMessage());
            $this->assertStringNotContainsString('instagram_business_basic', $e->getMessage());
            $this->assertStringContainsStringIgnoringCase('reconnect', $e->getMessage());
        }

        Http::assertNotSent(fn ($request) => str_contains($request->url(), 'graph.instagram.com/access_token'));
        $this->assertSame(0, SocialAccount::count());
    }

    public function test_declining_the_optional_insights_scope_still_connects(): void
    {
        // The insights scope is only requested behind the reach flag and never
        // blocks publishing, so it must not be treated as required.
        config(['social.platforms.instagram.scopes' => [
            'instagram_business_basic',
            'instagram_business_content_publish',
            'instagram_business_manage_comments',
            'instagram_business_manage_insights',
        ]]);
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response([
                'access_token' => 'short-lived',
                'user_id' => 'ig-1',
                'permissions' => ['instagram_business_basic', 'instagram_business_content_publish', 'instagram_business_manage_comments'],
            ], 200),
            'graph.instagram.com/access_token*' => Http::response(['access_token' => 'long-lived', 'expires_in' => 5184000], 200),
            'graph.instagram.com/*' => Http::response(['user_id' => 'ig-1', 'username' => 'viewsmax'], 200),
        ]);

        (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');

        $this->assertSame('connected', SocialAccount::sole()->status);
    }

    public function test_missing_short_lived_token_fails_before_long_lived_exchange(): void
    {
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response(['user_id' => 'ig-1'], 200),
            'graph.instagram.com/*' => Http::response([], 200),
        ]);

        try {
            (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');
            $this->fail('Expected RuntimeException');
        } catch (RuntimeException $e) {
            $this->assertStringContainsString('no access_token in response', $e->getMessage());
        }

        Http::assertNotSent(fn ($request) => str_contains($request->url(), 'graph.instagram.com/access_token'));
        $this->assertSame(0, SocialAccount::count());
    }

    public function test_token_expiring_soon_is_refreshed_proactively(): void
    {
        Http::fake([
            'graph.instagram.com/refresh_access_token*' => Http::response(['access_token' => 'refreshed', 'expires_in' => 5184000], 200),
        ]);
        $user = User::factory()->create();
        $account = SocialAccount::create([
            'user_id' => $user->id,
            'platform' => 'instagram',
            'platform_account_id' => 'ig-1',
            'access_token' => 'aging',
            'token_expires_at' => now()->addDays(3), // valid, but inside the refresh window
            'status' => SocialAccount::STATUS_CONNECTED,
        ]);

        $fresh = (new InstagramProvider)->ensureFreshToken($account);

        $this->assertSame('refreshed', $fresh->access_token);
        $this->assertTrue($fresh->token_expires_at->gt(now()->addDays(50)));
    }

    public function test_failed_proactive_refresh_keeps_a_still_valid_token_usable(): void
    {
        Http::fake([
            'graph.instagram.com/refresh_access_token*' => Http::response(['error' => ['message' => 'too new']], 400),
        ]);
        $user = User::factory()->create();
        $account = SocialAccount::create([
            'user_id' => $user->id,
            'platform' => 'instagram',
            'platform_account_id' => 'ig-1',
            'access_token' => 'still-good',
            'token_expires_at' => now()->addDays(3),
            'status' => SocialAccount::STATUS_CONNECTED,
        ]);

        $result = (new InstagramProvider)->ensureFreshToken($account);

        // Refresh failed but the token hasn't expired — keep publishing with it.
        $this->assertSame(SocialAccount::STATUS_CONNECTED, $result->status);
        $this->assertSame('still-good', $result->access_token);
    }

    public function test_connect_stores_metas_granted_permissions_as_scopes(): void
    {
        config(['social.platforms.instagram.scopes' => ['instagram_business_basic']]);
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response([
                'access_token' => 'short-lived', 'user_id' => 'ig-1',
                'permissions' => ['instagram_business_basic', 'instagram_business_manage_messages', 'instagram_business_manage_comments'],
            ], 200),
            'graph.instagram.com/access_token*' => Http::response(['access_token' => 'long-lived', 'expires_in' => 5184000], 200),
            'graph.instagram.com/*' => Http::response(['user_id' => 'ig-1', 'username' => 'viewsmax'], 200),
        ]);

        (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');

        $account = SocialAccount::sole();
        $this->assertContains('instagram_business_manage_messages', $account->scopes);
        $this->assertTrue($account->hasScopes(\App\Models\Automation::REQUIRED_IG_SCOPES));
        $this->assertTrue($account->canRunAutomations());
        $this->assertSame([], $account->missingAutomationScopes());
    }

    public function test_connect_without_permissions_in_response_falls_back_to_configured_scopes(): void
    {
        config(['social.platforms.instagram.scopes' => ['instagram_business_basic']]);
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response(['access_token' => 'short-lived', 'user_id' => 'ig-1'], 200),
            'graph.instagram.com/access_token*' => Http::response(['access_token' => 'long-lived', 'expires_in' => 5184000], 200),
            'graph.instagram.com/*' => Http::response(['user_id' => 'ig-1', 'username' => 'viewsmax'], 200),
        ]);

        (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');

        $account = SocialAccount::sole();
        $this->assertSame(['instagram_business_basic'], $account->scopes);
        $this->assertFalse($account->canRunAutomations());
        $this->assertSame(\App\Models\Automation::REQUIRED_IG_SCOPES, $account->missingAutomationScopes());
    }

    public function test_declining_the_messages_permission_does_not_block_the_connect(): void
    {
        config(['social.platforms.instagram.scopes' => ['instagram_business_basic', 'instagram_business_manage_messages']]);
        Http::fake([
            'api.instagram.com/oauth/access_token' => Http::response(['access_token' => 'short-lived', 'user_id' => 'ig-1', 'permissions' => 'instagram_business_basic'], 200),
            'graph.instagram.com/access_token*' => Http::response(['access_token' => 'long-lived', 'expires_in' => 5184000], 200),
            'graph.instagram.com/*' => Http::response(['user_id' => 'ig-1', 'username' => 'viewsmax'], 200),
        ]);

        (new InstagramProvider)->connectFromCode(User::factory()->create(), 'code', 'https://app/cb');

        $account = SocialAccount::sole();
        $this->assertSame(['instagram_business_basic'], $account->scopes);
        $this->assertContains('instagram_business_manage_messages', $account->missingAutomationScopes());
    }
}
