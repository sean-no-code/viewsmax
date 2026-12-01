<?php

namespace Tests\Feature\Agency;

use App\Jobs\SendPostAssignedEmailJob;
use App\Mail\PostAssignedMail;
use App\Models\AgencyMember;
use App\Models\Post;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

/**
 * Posts go through review: staff and clients save drafts and send posts for
 * review (assigning a reviewer); agency admins approve, schedule, post now or
 * reassign. Posts in review or approved are never published by the scheduler
 * and never take a trial post slot.
 */
class PostReviewWorkflowTest extends TestCase
{
    use AgencyTestHelpers;
    use RefreshDatabase;

    private User $owner;

    private SocialAccount $x;

    private \App\Models\Brand $brand;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->owner = $this->agencyOwner('trialing');
        $this->x = $this->owner->socialAccounts()->create([
            'platform' => 'x', 'platform_account_id' => 'x1', 'name' => 'X', 'username' => 'x1',
            'access_token' => 't', 'token_expires_at' => now()->addDay(), 'scopes' => [], 'status' => SocialAccount::STATUS_CONNECTED,
        ]);
        $this->brand = $this->brandFor($this->owner);
        $this->brand->socialAccounts()->attach($this->x->id);
    }

    private function payload(array $extra = []): array
    {
        return ['caption' => 'Hello', 'targets' => [['platform' => 'x', 'social_account_id' => $this->x->id]]] + $extra;
    }

    public function test_staff_send_a_post_for_review_to_an_admin(): void
    {
        $staff = $this->agencyMember($this->owner, AgencyMember::ROLE_STAFF, [$this->brand]);
        $admin = $this->agencyMember($this->owner, AgencyMember::ROLE_ADMIN);

        $id = $this->as($staff)->postJson('/api/posts', $this->payload(['status' => 'review', 'assigned_to_user_id' => $admin->id]))
            ->assertCreated()
            ->assertJsonPath('status', 'review')
            ->assertJsonPath('assignee.id', $admin->id)
            ->json('id');

        $this->assertSame(0, $this->owner->fresh()->posts_published_count);
        Mail::assertSent(PostAssignedMail::class, fn (PostAssignedMail $m) => $m->hasTo($admin->email) && $m->post->id === $id);
    }

    public function test_staff_cannot_schedule_post_or_approve(): void
    {
        $staff = $this->agencyMember($this->owner, AgencyMember::ROLE_CLIENT, [$this->brand]);

        foreach (['scheduled', 'posted', 'approved'] as $status) {
            $this->as($staff)->postJson('/api/posts', $this->payload(['status' => $status, 'scheduled_at' => now()->addDay()->toIso8601String()]))
                ->assertForbidden();
        }
    }

    public function test_staff_editing_an_approved_post_sends_it_back_to_review(): void
    {
        $post = Post::create(['user_id' => $this->owner->id, 'caption' => 'Approved', 'status' => Post::STATUS_APPROVED, 'brand_id' => $this->brand->id]);
        $staff = $this->agencyMember($this->owner, AgencyMember::ROLE_STAFF, [$this->brand]);

        $this->as($staff)->putJson("/api/posts/{$post->id}", ['caption' => 'Changed'])->assertForbidden();
        $this->as($staff)->putJson("/api/posts/{$post->id}", ['caption' => 'Changed', 'status' => 'review'])->assertOk();
    }

    public function test_an_admin_approves_then_schedules(): void
    {
        $admin = $this->agencyMember($this->owner, AgencyMember::ROLE_ADMIN);
        $post = Post::create(['user_id' => $this->owner->id, 'caption' => 'For review', 'status' => Post::STATUS_REVIEW]);
        $post->targets()->create(['platform' => 'x', 'social_account_id' => $this->x->id, 'status' => 'pending']);

        $this->as($admin)->postJson("/api/posts/{$post->id}/review", ['decision' => 'approved', 'body' => 'Looks great'])
            ->assertOk()
            ->assertJsonPath('status', 'approved')
            ->assertJsonPath('latest_review_decision.kind', 'approved');

        $this->as($admin)->putJson("/api/posts/{$post->id}", ['status' => 'scheduled', 'scheduled_at' => now()->addHour()->toIso8601String()])
            ->assertOk()->assertJsonPath('status', 'scheduled');
    }

    public function test_requesting_changes_keeps_it_in_review_and_can_reassign(): void
    {
        $admin = $this->agencyMember($this->owner, AgencyMember::ROLE_ADMIN);
        $staff = $this->agencyMember($this->owner, AgencyMember::ROLE_STAFF);
        $post = Post::create(['user_id' => $this->owner->id, 'caption' => 'Draft', 'status' => Post::STATUS_REVIEW]);

        $this->as($admin)->postJson("/api/posts/{$post->id}/review", ['decision' => 'changes_requested', 'body' => 'Shorter', 'assigned_to_user_id' => $staff->id])
            ->assertOk()
            ->assertJsonPath('status', 'review')
            ->assertJsonPath('assignee.id', $staff->id);

        Mail::assertSent(PostAssignedMail::class, fn (PostAssignedMail $m) => $m->hasTo($staff->email));
    }

    public function test_only_admins_record_decisions(): void
    {
        $staff = $this->agencyMember($this->owner, AgencyMember::ROLE_STAFF);
        $post = Post::create(['user_id' => $this->owner->id, 'caption' => 'x', 'status' => Post::STATUS_REVIEW]);

        $this->as($staff)->postJson("/api/posts/{$post->id}/review", ['decision' => 'approved'])->assertForbidden();
    }

    public function test_the_assignee_must_be_in_the_agency(): void
    {
        $stranger = User::factory()->create();

        $this->as($this->owner)->postJson('/api/posts', $this->payload(['status' => 'review', 'assigned_to_user_id' => $stranger->id]))
            ->assertUnprocessable()->assertJsonValidationErrors('assigned_to_user_id');
    }

    public function test_review_and_approved_posts_are_never_published_by_the_scheduler(): void
    {
        foreach ([Post::STATUS_REVIEW, Post::STATUS_APPROVED] as $status) {
            $post = Post::create(['user_id' => $this->owner->id, 'caption' => $status, 'status' => $status, 'scheduled_at' => now()->subHour()]);
            $post->targets()->create(['platform' => 'x', 'social_account_id' => $this->x->id, 'status' => 'pending']);
        }

        Artisan::call('posts:publish-due');

        $this->assertSame(0, Post::where('status', Post::STATUS_POSTED)->count());
    }

    public function test_approvals_list_filters_by_statuses_and_assignee(): void
    {
        $admin = $this->agencyMember($this->owner, AgencyMember::ROLE_ADMIN);
        Post::create(['user_id' => $this->owner->id, 'caption' => 'mine', 'status' => Post::STATUS_REVIEW])->forceFill(['assigned_to_user_id' => $admin->id])->save();
        Post::create(['user_id' => $this->owner->id, 'caption' => 'approved', 'status' => Post::STATUS_APPROVED]);
        Post::create(['user_id' => $this->owner->id, 'caption' => 'draft', 'status' => Post::STATUS_DRAFT]);

        $this->as($admin)->getJson('/api/posts?status=review,approved')->assertJsonCount(2, 'data');
        $this->as($admin)->getJson('/api/posts?status=review,approved&assigned_to=me')
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.caption', 'mine');
    }

    public function test_comments_are_written_by_the_member_not_the_owner(): void
    {
        $admin = $this->agencyMember($this->owner, AgencyMember::ROLE_ADMIN);
        $post = Post::create(['user_id' => $this->owner->id, 'caption' => 'x', 'status' => Post::STATUS_REVIEW]);

        $commentId = $this->as($admin)->postJson("/api/posts/{$post->id}/review-comments", ['body' => 'Swap the image'])
            ->assertCreated()
            ->assertJsonPath('data.author.id', $admin->id)
            ->json('data.id');

        $this->as($this->owner)->getJson("/api/posts/{$post->id}/review-comments")
            ->assertOk()->assertJsonPath('data.0.body', 'Swap the image')->assertJsonPath('data.0.kind', 'comment');

        $other = $this->agencyMember($this->owner, AgencyMember::ROLE_ADMIN);
        $this->as($other)->deleteJson("/api/posts/{$post->id}/review-comments/{$commentId}")->assertOk();
    }

    public function test_staff_cannot_delete_someone_elses_comment(): void
    {
        $owner = $this->owner;
        $brand = $this->brand;
        $staff = $this->agencyMember($owner, AgencyMember::ROLE_STAFF, [$brand]);
        $post = Post::create(['user_id' => $owner->id, 'caption' => 'x', 'status' => Post::STATUS_REVIEW, 'brand_id' => $brand->id]);

        $commentId = $this->as($owner)->postJson("/api/posts/{$post->id}/review-comments", ['body' => 'Owner note'])->json('data.id');

        $this->as($staff)->deleteJson("/api/posts/{$post->id}/review-comments/{$commentId}")->assertForbidden();
        $this->as($staff)->postJson("/api/posts/{$post->id}/review-comments", ['body' => 'Fixed'])->assertCreated();
    }
}
