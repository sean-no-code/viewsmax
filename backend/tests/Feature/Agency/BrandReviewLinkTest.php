<?php

namespace Tests\Feature\Agency;

use App\Mail\PostAssignedMail;
use App\Models\AgencyMember;
use App\Models\Brand;
use App\Models\BrandReviewLink;
use App\Models\Post;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

/**
 * A lasting per-brand review link: a client opens it with no account (and an
 * optional password), sees the brand's posts waiting for approval, comments,
 * approves or asks for changes. Approving only marks the post approved;
 * someone in the agency still schedules it.
 */
class BrandReviewLinkTest extends TestCase
{
    use AgencyTestHelpers;
    use RefreshDatabase;

    private User $owner;

    private Brand $brand;

    private SocialAccount $x;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->owner = $this->agencyOwner(attributes: ['name' => 'Northwind']);
        $this->x = $this->owner->socialAccounts()->create([
            'platform' => 'x', 'platform_account_id' => 'x1', 'name' => 'Acme on X', 'username' => 'acme',
            'access_token' => 't', 'token_expires_at' => now()->addDay(), 'scopes' => [], 'status' => SocialAccount::STATUS_CONNECTED,
        ]);
        $this->brand = $this->brandFor($this->owner, 'Acme');
        $this->brand->socialAccounts()->attach($this->x->id);
    }

    private function makePost(string $status, ?Brand $brand = null, string $caption = 'Hello'): Post
    {
        $account = $this->x;
        if ($brand) {
            // Another brand posts through its own account.
            $account = $this->owner->socialAccounts()->create([
                'platform' => 'x', 'platform_account_id' => 'other-'.$brand->id, 'name' => 'Other', 'username' => 'other'.$brand->id,
                'access_token' => 't', 'token_expires_at' => now()->addDay(), 'scopes' => [], 'status' => SocialAccount::STATUS_CONNECTED,
            ]);
            $brand->socialAccounts()->attach($account->id);
        }
        $post = Post::create(['user_id' => $this->owner->id, 'caption' => $caption, 'status' => $status, 'brand_id' => ($brand ?? $this->brand)->id]);
        $post->targets()->create(['platform' => 'x', 'social_account_id' => $account->id, 'status' => 'pending']);

        return $post;
    }

    private function link(?string $password = null): string
    {
        $url = $this->as($this->owner)->postJson("/api/agency/brands/{$this->brand->id}/review-link", array_filter(['password' => $password]))
            ->assertCreated()->json('data.url');
        $this->flushHeaders();

        return basename(parse_url($url, PHP_URL_PATH));
    }

    public function test_an_admin_creates_reads_and_revokes_the_link(): void
    {
        $token = $this->link();

        $this->as($this->owner)->getJson("/api/agency/brands/{$this->brand->id}/review-link")
            ->assertOk()->assertJsonPath('data.has_password', false)->assertJsonPath('data.url', fn ($url) => str_ends_with($url, $token));

        $this->as($this->owner)->deleteJson("/api/agency/brands/{$this->brand->id}/review-link")->assertOk();
        $this->flushHeaders();
        $this->getJson("/api/review/{$token}")->assertStatus(410);
    }

    public function test_making_a_new_link_retires_the_old_one(): void
    {
        $old = $this->link();
        $new = $this->link();

        $this->assertNotSame($old, $new);
        $this->getJson("/api/review/{$old}")->assertStatus(410);
        $this->getJson("/api/review/{$new}")->assertOk();
    }

    public function test_staff_cannot_manage_links(): void
    {
        $staff = $this->agencyMember($this->owner, AgencyMember::ROLE_STAFF, [$this->brand]);

        $this->as($staff)->postJson("/api/agency/brands/{$this->brand->id}/review-link")->assertForbidden();
    }

    public function test_the_page_lists_only_this_brands_posts_waiting_for_approval(): void
    {
        $this->makePost(Post::STATUS_REVIEW, caption: 'Needs a look');
        $this->makePost(Post::STATUS_APPROVED, caption: 'Already approved');
        $this->makePost(Post::STATUS_DRAFT, caption: 'Draft');
        $this->makePost(Post::STATUS_SCHEDULED, caption: 'Scheduled');
        $this->makePost(Post::STATUS_REVIEW, $this->brandFor($this->owner, 'Other'), 'Other brand');
        $token = $this->link();

        $response = $this->getJson("/api/review/{$token}")->assertOk()
            ->assertJsonPath('data.brand.name', 'Acme')
            ->assertJsonPath('data.agency.name', 'Northwind');

        $this->assertEqualsCanonicalizing(['Needs a look', 'Already approved'], array_column($response->json('data.posts'), 'caption'));
        $this->assertSame('Acme on X', $response->json('data.posts.0.targets.0.account'));
        $this->assertArrayNotHasKey('user_id', $response->json('data.posts.0'));
    }

    public function test_a_password_protects_the_link(): void
    {
        $token = $this->link('open sesame');

        $this->getJson("/api/review/{$token}")->assertStatus(401)->assertJsonPath('code', 'password_required')->assertJsonPath('data.brand.name', 'Acme');
        $this->postJson("/api/review/{$token}/unlock", ['password' => 'wrong'])->assertStatus(401);

        $pass = $this->postJson("/api/review/{$token}/unlock", ['password' => 'open sesame'])->assertOk()->json('data.pass');

        $this->withHeaders(['X-Review-Pass' => $pass])->getJson("/api/review/{$token}")->assertOk();
    }

    public function test_a_client_approves_and_the_assignee_is_told(): void
    {
        $admin = $this->agencyMember($this->owner, AgencyMember::ROLE_ADMIN);
        $post = $this->makePost(Post::STATUS_REVIEW);
        $post->forceFill(['assigned_to_user_id' => $admin->id])->save();
        $token = $this->link();

        $this->postJson("/api/review/{$token}/posts/{$post->id}/decision", ['name' => 'Cleo (Acme)', 'decision' => 'approved', 'body' => 'Love it'])
            ->assertOk()->assertJsonPath('data.status', 'approved');

        $this->assertSame(Post::STATUS_APPROVED, $post->fresh()->status, 'approved, not scheduled: the agency schedules it');
        $this->assertDatabaseHas('post_review_comments', ['post_id' => $post->id, 'user_id' => null, 'author_name' => 'Cleo (Acme)', 'kind' => 'approved', 'body' => 'Love it']);
        Mail::assertSent(PostAssignedMail::class, fn (PostAssignedMail $m) => $m->hasTo($admin->email) && $m->decision === 'approved');
    }

    public function test_requesting_changes_keeps_it_in_review_and_tells_the_owner_when_unassigned(): void
    {
        $post = $this->makePost(Post::STATUS_REVIEW);
        $token = $this->link();

        $this->postJson("/api/review/{$token}/posts/{$post->id}/decision", ['name' => 'Cleo', 'decision' => 'changes_requested', 'body' => 'Shorter please'])
            ->assertOk()->assertJsonPath('data.status', 'review');

        Mail::assertSent(PostAssignedMail::class, fn (PostAssignedMail $m) => $m->hasTo($this->owner->email) && $m->decision === 'changes_requested');
    }

    public function test_a_client_comments(): void
    {
        $post = $this->makePost(Post::STATUS_REVIEW);
        $token = $this->link();

        $this->postJson("/api/review/{$token}/posts/{$post->id}/comments", ['name' => 'Cleo', 'body' => 'Can we use the blue logo?'])
            ->assertCreated()->assertJsonPath('data.author.name', 'Cleo')->assertJsonPath('data.author.external', true);

        $this->getJson("/api/review/{$token}")->assertJsonPath('data.posts.0.comments.0.body', 'Can we use the blue logo?');
    }

    public function test_posts_of_other_brands_or_not_waiting_are_out_of_reach(): void
    {
        $other = $this->makePost(Post::STATUS_REVIEW, $this->brandFor($this->owner, 'Other'));
        $scheduled = $this->makePost(Post::STATUS_SCHEDULED);
        $token = $this->link();

        $this->postJson("/api/review/{$token}/posts/{$other->id}/decision", ['name' => 'C', 'decision' => 'approved'])->assertNotFound();
        $this->postJson("/api/review/{$token}/posts/{$scheduled->id}/comments", ['name' => 'C', 'body' => 'x'])->assertNotFound();
    }

    public function test_a_lapsed_agency_or_unknown_token_gets_nothing(): void
    {
        $token = $this->link();
        $this->getJson('/api/review/1-notarealtoken')->assertNotFound();

        $this->owner->plans()->updateExistingPivot($this->planNamed('agency')->id, ['status' => 'expired']);
        $this->getJson("/api/review/{$token}")->assertStatus(410);
    }

    public function test_the_name_is_required_to_decide(): void
    {
        $post = $this->makePost(Post::STATUS_REVIEW);
        $token = $this->link();

        $this->postJson("/api/review/{$token}/posts/{$post->id}/decision", ['decision' => 'approved'])->assertUnprocessable()->assertJsonValidationErrors('name');
    }

    public function test_opening_the_link_is_recorded(): void
    {
        $token = $this->link();
        $this->getJson("/api/review/{$token}")->assertOk();

        $this->assertNotNull(BrandReviewLink::first()->last_viewed_at);
    }
}
