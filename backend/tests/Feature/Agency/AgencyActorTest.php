<?php

namespace Tests\Feature\Agency;

use App\Models\AgencyMember;
use App\Models\Post;
use App\Models\User;
use App\Support\UserAccess;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * An agency member works in the owner's workspace: data routes run as the
 * owner, their own profile runs as themselves, billing and the like are
 * refused, and a lapsed agency locks them out.
 */
class AgencyActorTest extends TestCase
{
    use AgencyTestHelpers;
    use RefreshDatabase;

    public function test_a_member_reads_the_owners_posts(): void
    {
        $owner = $this->agencyOwner();
        Post::create(['user_id' => $owner->id, 'caption' => 'Owner post', 'status' => Post::STATUS_DRAFT]);
        $admin = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN);

        $this->as($admin)->getJson('/api/posts')
            ->assertOk()
            ->assertJsonPath('data.0.caption', 'Owner post');
    }

    public function test_a_post_created_by_a_member_belongs_to_the_owner(): void
    {
        $owner = $this->agencyOwner();
        $admin = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN);

        $this->as($admin)->postJson('/api/posts', ['caption' => 'Made by member', 'status' => 'draft'])
            ->assertCreated();

        $this->assertSame($owner->id, Post::where('caption', 'Made by member')->value('user_id'));
    }

    public function test_the_profile_is_the_members_own_with_the_agency_object(): void
    {
        $owner = $this->agencyOwner(attributes: ['name' => 'Agency Owner']);
        $brand = $this->brandFor($owner, 'Client A');
        $this->brandFor($owner, 'Client B');
        $staff = $this->agencyMember($owner, AgencyMember::ROLE_STAFF, [$brand]);

        $this->as($staff)->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('data.user.id', $staff->id)
            ->assertJsonPath('data.user.has_active_plan', true)
            ->assertJsonPath('data.user.access_expired', false)
            ->assertJsonPath('data.user.agency.role', 'agency_staff')
            ->assertJsonPath('data.user.agency.owner_id', $owner->id)
            ->assertJsonPath('data.user.agency.owner_name', 'Agency Owner')
            ->assertJsonPath('data.user.agency.is_owner', false)
            ->assertJsonCount(1, 'data.user.agency.brands')
            ->assertJsonPath('data.user.agency.brands.0.name', 'Client A');
    }

    public function test_the_owner_payload_lists_every_brand(): void
    {
        $owner = $this->agencyOwner();
        $this->brandFor($owner, 'B brand');
        $this->brandFor($owner, 'A brand');

        $this->as($owner)->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('data.user.agency.role', 'agency_admin')
            ->assertJsonPath('data.user.agency.is_owner', true)
            ->assertJsonPath('data.user.agency.brands.0.name', 'A brand')
            ->assertJsonCount(2, 'data.user.agency.brands');
    }

    public function test_a_customer_outside_an_agency_has_no_agency_object(): void
    {
        $user = User::factory()->withPlan('active', $this->planNamed('creator'))->create();

        $this->as($user)->getJson('/api/profile')->assertOk()->assertJsonPath('data.user.agency', null);
    }

    public function test_billing_and_account_routes_are_refused_for_members(): void
    {
        $owner = $this->agencyOwner();
        $admin = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN);

        foreach ([['get', '/api/user-plans/current'], ['get', '/api/user/api-key'], ['delete', '/api/user-data'], ['get', '/api/outliers']] as [$method, $url]) {
            $this->as($admin)->json($method, $url)->assertForbidden()->assertJsonPath('code', 'agency_forbidden');
        }
    }

    public function test_staff_cannot_connect_accounts_or_change_brands_but_admins_can(): void
    {
        $owner = $this->agencyOwner();
        $brand = $this->brandFor($owner);
        $staff = $this->agencyMember($owner, AgencyMember::ROLE_STAFF, [$brand]);
        $admin = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN);

        $this->as($staff)->postJson('/api/brands', ['name' => 'New'])->assertForbidden()->assertJsonPath('code', 'agency_admin_only');
        $this->as($staff)->getJson('/api/social/x/auth-url')->assertForbidden()->assertJsonPath('code', 'agency_admin_only');
        $this->as($staff)->deleteJson('/api/brands/'.$brand->id)->assertForbidden();

        $this->as($admin)->postJson('/api/brands', ['name' => 'New'])->assertCreated();
        $this->assertSame($owner->id, \App\Models\Brand::where('name', 'New')->value('user_id'));
    }

    public function test_a_lapsed_agency_locks_its_members_out(): void
    {
        $owner = $this->agencyOwner('expired');
        $admin = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN);

        $this->as($admin)->getJson('/api/posts')->assertForbidden()->assertJsonPath('code', 'agency_inactive');
        $this->as($admin)->getJson('/api/profile')->assertForbidden()->assertJsonPath('code', 'agency_inactive');
    }

    public function test_a_cancelled_plan_still_in_its_paid_period_keeps_the_agency_live(): void
    {
        $owner = $this->agencyOwner();
        $owner->plans()->updateExistingPivot($this->planNamed('agency')->id, ['cancelled_at' => now()]);
        $admin = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN);

        $this->as($admin)->getJson('/api/posts')->assertOk();
    }

    public function test_an_invite_not_yet_accepted_is_not_membership(): void
    {
        $owner = $this->agencyOwner();
        $invited = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN, accepted: false);

        // Not acting as the owner: the invited user is just a user with no access of their own.
        $this->as($invited)->getJson('/api/posts')->assertStatus(402);
    }

    public function test_access_is_delegated_to_the_owner(): void
    {
        $owner = $this->agencyOwner(attributes: ['promo_expires_at' => null]);
        $member = $this->agencyMember($owner);

        $this->assertNull(UserAccess::denial($member->fresh()));

        $owner->plans()->updateExistingPivot($this->planNamed('agency')->id, ['status' => 'expired']);

        $this->assertSame(UserAccess::SUBSCRIPTION_INACTIVE, UserAccess::denial($member->fresh())?->code);
    }

    public function test_a_member_token_cannot_use_mcp(): void
    {
        $owner = $this->agencyOwner();
        $member = $this->agencyMember($owner, AgencyMember::ROLE_ADMIN);
        $token = $member->createToken('mcp', ['mcp'])->plainTextToken;

        $this->withHeaders(['Authorization' => 'Bearer '.$token, 'Accept' => 'application/json'])
            ->postJson('/api/mcp', ['jsonrpc' => '2.0', 'id' => 1, 'method' => 'tools/list'])
            ->assertForbidden();
    }
}
