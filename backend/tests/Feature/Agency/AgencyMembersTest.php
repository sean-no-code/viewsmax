<?php

namespace Tests\Feature\Agency;

use App\Mail\AgencyInviteMail;
use App\Models\AgencyMember;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

/**
 * Agency admins manage who works in the agency: invite by email with one role
 * and the brands they may see, change role/brands, remove. Invitees set a
 * password from the emailed link, which accepts the invite.
 */
class AgencyMembersTest extends TestCase
{
    use AgencyTestHelpers;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
    }

    public function test_an_admin_invites_a_staff_member_with_brands(): void
    {
        $owner = $this->agencyOwner();
        $brand = $this->brandFor($owner, 'Client A');

        $this->as($owner)->postJson('/api/agency/members', [
            'name' => 'Sam Staff',
            'email' => 'Sam@Example.com',
            'role' => 'agency_staff',
            'brand_ids' => [$brand->id],
        ])->assertCreated()
            ->assertJsonPath('data.user.email', 'sam@example.com')
            ->assertJsonPath('data.role', 'agency_staff')
            ->assertJsonPath('data.status', 'invited')
            ->assertJsonPath('data.brands.0.name', 'Client A');

        $member = User::where('email', 'sam@example.com')->firstOrFail();
        $this->assertNull($member->email_verified_at);
        $this->assertSame($owner->id, $member->agencyMembership->owner_user_id);
        Mail::assertSent(AgencyInviteMail::class, fn (AgencyInviteMail $m) => $m->hasTo('sam@example.com'));
    }

    public function test_brands_must_belong_to_the_agency(): void
    {
        $owner = $this->agencyOwner();
        $foreign = $this->brandFor(User::factory()->create(), 'Not yours');

        $this->as($owner)->postJson('/api/agency/members', [
            'name' => 'X', 'email' => 'x@example.com', 'role' => 'client', 'brand_ids' => [$foreign->id],
        ])->assertUnprocessable()->assertJsonValidationErrors('brand_ids.0');
    }

    public function test_the_role_must_be_one_of_the_three(): void
    {
        $owner = $this->agencyOwner();

        $this->as($owner)->postJson('/api/agency/members', ['name' => 'X', 'email' => 'x@example.com', 'role' => 'admin'])
            ->assertUnprocessable()->assertJsonValidationErrors('role');
    }

    public function test_an_email_with_its_own_account_cannot_be_invited(): void
    {
        $owner = $this->agencyOwner();
        User::factory()->withPlan()->create(['email' => 'paying@example.com']);

        $this->as($owner)->postJson('/api/agency/members', ['name' => 'P', 'email' => 'paying@example.com', 'role' => 'client'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_a_removed_member_can_be_invited_again(): void
    {
        $owner = $this->agencyOwner();
        $member = $this->agencyMember($owner);
        $this->as($owner)->deleteJson('/api/agency/members/'.$member->agencyMembership->id)->assertOk();

        $this->as($owner)->postJson('/api/agency/members', ['name' => 'Back', 'email' => $member->email, 'role' => 'client'])
            ->assertCreated();
        $this->assertSame(1, AgencyMember::where('user_id', $member->id)->count());
    }

    public function test_the_list_has_the_owner_and_filters_sorts_and_pages(): void
    {
        $owner = $this->agencyOwner(attributes: ['name' => 'Olive Owner']);
        $brand = $this->brandFor($owner);
        $this->agencyMember($owner, AgencyMember::ROLE_STAFF, [$brand])->update(['name' => 'Bob']);
        $this->agencyMember($owner, AgencyMember::ROLE_CLIENT)->update(['name' => 'Alice']);
        $this->agencyMember($owner, AgencyMember::ROLE_ADMIN, accepted: false)->update(['name' => 'Carl']);

        $this->as($owner)->getJson('/api/agency/members?sort=name&dir=asc')
            ->assertOk()
            ->assertJsonPath('owner.name', 'Olive Owner')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0.user.name', 'Alice')
            ->assertJsonPath('data.2.status', 'invited');

        $this->as($owner)->getJson('/api/agency/members?role[]=agency_staff&role[]=client&status[]=active&sort=name&dir=desc')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.user.name', 'Bob');

        $this->as($owner)->getJson('/api/agency/members?brand_id[]='.$brand->id)
            ->assertJsonPath('meta.total', 1);

        $this->as($owner)->getJson('/api/agency/members?name=car')->assertJsonPath('meta.total', 1);

        $this->as($owner)->getJson('/api/agency/members/suggest?field=name&q=a')
            ->assertOk()
            ->assertJsonPath('data', ['Alice', 'Carl']);
    }

    public function test_an_admin_changes_role_and_brands(): void
    {
        $owner = $this->agencyOwner();
        $a = $this->brandFor($owner, 'A');
        $b = $this->brandFor($owner, 'B');
        $member = $this->agencyMember($owner, AgencyMember::ROLE_STAFF, [$a]);
        $admin = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN);

        $this->as($admin)->patchJson('/api/agency/members/'.$member->agencyMembership->id, ['role' => 'client', 'brand_ids' => [$b->id]])
            ->assertOk()
            ->assertJsonPath('data.role', 'client')
            ->assertJsonPath('data.brands.0.name', 'B');
    }

    public function test_nobody_changes_their_own_access(): void
    {
        $owner = $this->agencyOwner();
        $admin = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN);

        $this->as($admin)->patchJson('/api/agency/members/'.$admin->agencyMembership->id, ['role' => 'client'])
            ->assertUnprocessable();
    }

    public function test_every_agency_role_lists_who_a_post_can_be_assigned_to(): void
    {
        $owner = $this->agencyOwner(attributes: ['name' => 'Olive']);
        $staff = $this->agencyMember($owner, AgencyMember::ROLE_STAFF);
        $this->agencyMember($owner, AgencyMember::ROLE_ADMIN, accepted: false);

        $this->as($staff)->getJson('/api/agency/assignees')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.name', 'Olive')
            ->assertJsonPath('data.1.id', $staff->id);

        $this->as(User::factory()->create())->getJson('/api/agency/assignees')->assertForbidden();
    }

    public function test_staff_and_clients_cannot_manage_members(): void
    {
        $owner = $this->agencyOwner();
        $staff = $this->agencyMember($owner, AgencyMember::ROLE_STAFF);

        $this->as($staff)->getJson('/api/agency/members')->assertForbidden();
        $this->as($staff)->postJson('/api/agency/members', ['name' => 'X', 'email' => 'x@example.com', 'role' => 'client'])->assertForbidden();
    }

    public function test_a_customer_without_an_agency_plan_cannot_manage_members(): void
    {
        $user = User::factory()->withPlan('active', $this->planNamed('creator'))->create();

        $this->as($user)->getJson('/api/agency/members')->assertForbidden();
    }

    public function test_members_of_another_agency_are_out_of_reach(): void
    {
        $owner = $this->agencyOwner();
        $other = $this->agencyMember($this->agencyOwner());

        $this->as($owner)->patchJson('/api/agency/members/'.$other->agencyMembership->id, ['role' => 'client'])->assertNotFound();
        $this->as($owner)->deleteJson('/api/agency/members/'.$other->agencyMembership->id)->assertNotFound();
    }

    public function test_removing_a_member_revokes_their_sessions(): void
    {
        $owner = $this->agencyOwner();
        $member = $this->agencyMember($owner);
        $member->createToken('session');

        $this->as($owner)->deleteJson('/api/agency/members/'.$member->agencyMembership->id)->assertOk();

        $this->assertSame(0, DB::table('personal_access_tokens')->where('tokenable_id', $member->id)->count());
        $this->assertNull($member->fresh()->agencyMembership);
    }

    public function test_setting_a_password_from_the_invite_accepts_it(): void
    {
        $owner = $this->agencyOwner();
        $this->as($owner)->postJson('/api/agency/members', ['name' => 'New', 'email' => 'new@example.com', 'role' => 'client'])->assertCreated();

        $token = null;
        Mail::assertSent(AgencyInviteMail::class, function (AgencyInviteMail $m) use (&$token) {
            $token = $m->token;

            return true;
        });

        // An invite link stays good for days, not the 60 minutes of a reset.
        $this->travel(3)->days();

        $this->flushHeaders();
        $this->postJson('/api/reset-password', [
            'email' => 'new@example.com', 'token' => $token, 'password' => 'secret-pass-1', 'password_confirmation' => 'secret-pass-1',
        ])->assertOk();

        $member = User::where('email', 'new@example.com')->first();
        $this->assertNotNull($member->agencyMembership->accepted_at);
        $this->assertNotNull($member->email_verified_at);
        $this->assertNotNull($member->onboarding_completed_at);

        $this->postJson('/api/login', ['email' => 'new@example.com', 'password' => 'secret-pass-1'])->assertOk();
    }

    public function test_resend_issues_a_fresh_invite_only_while_pending(): void
    {
        $owner = $this->agencyOwner();
        $pending = $this->agencyMember($owner, accepted: false);
        $active = $this->agencyMember($owner);

        $this->as($owner)->postJson('/api/agency/members/'.$pending->agencyMembership->id.'/resend-invite')->assertOk();
        Mail::assertSent(AgencyInviteMail::class, 1);

        $this->as($owner)->postJson('/api/agency/members/'.$active->agencyMembership->id.'/resend-invite')->assertUnprocessable();
    }
}
