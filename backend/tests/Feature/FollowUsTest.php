<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * "Follow us" on the connect page: when the box is left ticked, connecting a
 * Bluesky account also follows the ViewsMax account configured in
 * social.follow_us. X is not offered: the app never asks X for the
 * follow/unfollow permission (follows.write) and never follows from an X
 * account, whatever is configured or sent.
 */
class FollowUsTest extends TestCase
{
    use RefreshDatabase;

    private array $headers;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'social.platforms.x.client_id' => 'x-client',
            'social.platforms.x.client_secret' => 'x-secret',
            'social.follow_us' => ['x' => 'viewsmax', 'bluesky' => 'viewsmax.bsky.social'],
        ]);

        $user = User::factory()->create();
        $this->headers = [
            'Authorization' => 'Bearer '.$user->createToken('t')->plainTextToken,
            'Accept' => 'application/json',
        ];
    }

    private function fakeX(): void
    {
        Http::fake([
            'api.twitter.com/2/oauth2/token' => Http::response([
                'access_token' => 'tok', 'refresh_token' => 'ref', 'expires_in' => 7200,
                'scope' => 'tweet.read tweet.write users.read offline.access media.write',
            ]),
            'api.twitter.com/2/users/me*' => Http::response(['data' => ['id' => '111', 'name' => 'Jo', 'username' => 'jo']]),
            // The on-connect analytics import lists recent tweets; keep it off the network.
            'api.twitter.com/2/users/111/tweets*' => Http::response(['data' => []]),
            'api.twitter.com/2/users/by/username/viewsmax*' => Http::response(['data' => ['id' => '999', 'name' => 'ViewsMax', 'username' => 'viewsmax']]),
            'api.twitter.com/2/users/111/following' => Http::response(['data' => ['following' => true]]),
        ]);
    }

    /** Run the X auth-url + exchange round trip; returns the exchange response. */
    private function connectX(bool $followUs)
    {
        $auth = $this->withHeaders($this->headers)
            ->getJson('/api/social/x/auth-url?redirect_uri=https://app.test/social/callback'.($followUs ? '&follow_us=1' : ''))
            ->assertOk();

        return $this->withHeaders($this->headers)->postJson('/api/social/x/exchange', [
            'code' => 'abc',
            'state' => $auth->json('data.state'),
        ]);
    }

    private function followRequests(): int
    {
        return Http::recorded(fn (HttpRequest $r) => str_ends_with($r->url(), '/2/users/111/following'))->count();
    }

    public function test_catalog_says_which_platforms_offer_follow_us(): void
    {
        $catalog = collect($this->withHeaders($this->headers)->getJson('/api/social/platforms')->json('data'))
            ->pluck('follow_us', 'platform');

        $this->assertSame('viewsmax.bsky.social', $catalog['bluesky']);
        $this->assertNull($catalog['x'], 'X must not offer "Follow us", even with a handle configured');
        $this->assertNull($catalog['linkedin']);
    }

    public function test_handles_can_be_pasted_as_profile_links(): void
    {
        $handle = fn () => collect($this->withHeaders($this->headers)->getJson('/api/social/platforms')->json('data'))
            ->pluck('follow_us', 'platform')['bluesky'];

        config(['social.follow_us' => ['bluesky' => 'https://bsky.app/profile/viewsmax.bsky.social/']]);
        $this->assertSame('viewsmax.bsky.social', $handle());

        config(['social.follow_us' => ['bluesky' => '@viewsmax.bsky.social']]);
        $this->assertSame('viewsmax.bsky.social', $handle());
    }

    public function test_x_is_never_asked_for_the_follow_permission(): void
    {
        $base = '/api/social/x/auth-url?redirect_uri=https://app.test/social/callback';

        foreach ([$base, $base.'&follow_us=1'] as $url) {
            $scope = urldecode($this->withHeaders($this->headers)->getJson($url)->json('data.authorization_url'));

            $this->assertStringContainsString('tweet.write', $scope);
            $this->assertStringNotContainsString('follows.', $scope);
        }
    }

    public function test_connecting_x_follows_nobody_even_with_the_box_ticked(): void
    {
        $this->fakeX();

        $this->connectX(followUs: true)->assertOk()->assertJsonPath('success', true);

        $this->assertSame(0, $this->followRequests());
        $this->assertDatabaseHas('social_accounts', ['platform' => 'x', 'platform_account_id' => '111']);
    }

    public function test_connecting_bluesky_with_the_box_ticked_follows_our_account(): void
    {
        Http::fake([
            '*/xrpc/com.atproto.server.createSession' => Http::response([
                'did' => 'did:plc:user', 'handle' => 'jo.bsky.social', 'accessJwt' => 'a', 'refreshJwt' => 'r',
            ]),
            '*/xrpc/com.atproto.identity.resolveHandle*' => Http::response(['did' => 'did:plc:viewsmax']),
            '*/xrpc/com.atproto.repo.createRecord' => Http::response(['uri' => 'at://x', 'cid' => 'c']),
        ]);

        $this->withHeaders($this->headers)->postJson('/api/social/bluesky/connect', [
            'identifier' => 'jo.bsky.social', 'password' => 'app-pass', 'follow_us' => true,
        ])->assertOk();

        Http::assertSent(fn (HttpRequest $r) => str_ends_with($r->url(), 'com.atproto.repo.createRecord')
            && $r['repo'] === 'did:plc:user'
            && $r['collection'] === 'app.bsky.graph.follow'
            && $r['record']['subject'] === 'did:plc:viewsmax');
    }

    public function test_connecting_bluesky_with_the_box_unticked_follows_nobody(): void
    {
        Http::fake([
            '*/xrpc/com.atproto.server.createSession' => Http::response([
                'did' => 'did:plc:user', 'handle' => 'jo.bsky.social', 'accessJwt' => 'a', 'refreshJwt' => 'r',
            ]),
        ]);

        $this->withHeaders($this->headers)->postJson('/api/social/bluesky/connect', [
            'identifier' => 'jo.bsky.social', 'password' => 'app-pass',
        ])->assertOk();

        Http::assertNotSent(fn (HttpRequest $r) => str_contains($r->url(), 'createRecord'));
    }
}
