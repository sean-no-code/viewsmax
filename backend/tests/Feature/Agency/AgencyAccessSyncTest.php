<?php

namespace Tests\Feature\Agency;

use App\Models\User;
use App\Support\AgencyAccess;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Finder\Finder;
use Tests\TestCase;

/**
 * The agency_admin role follows the agency plan: held while it is active or
 * trialing (a cancel runs to the end of the paid period), gone when it lapses.
 */
class AgencyAccessSyncTest extends TestCase
{
    use AgencyTestHelpers;
    use RefreshDatabase;

    public function test_a_live_agency_plan_grants_the_role_and_a_lapse_removes_it(): void
    {
        $owner = $this->agencyOwner();
        AgencyAccess::sync($owner);
        $this->assertTrue($owner->hasRole('agency_admin'));

        // Cancelled but inside the paid period: still live.
        DB::table('user_plans')->where('user_id', $owner->id)->update(['cancelled_at' => now()]);
        AgencyAccess::sync($owner);
        $this->assertTrue($owner->hasRole('agency_admin'));

        DB::table('user_plans')->where('user_id', $owner->id)->update(['status' => 'expired']);
        AgencyAccess::sync($owner);
        $this->assertFalse($owner->hasRole('agency_admin'));
    }

    public function test_a_trialing_agency_plan_is_live(): void
    {
        $owner = $this->agencyOwner('trialing');
        AgencyAccess::sync($owner);

        $this->assertTrue($owner->hasRole('agency_admin'));
    }

    public function test_other_plans_never_get_the_role(): void
    {
        $user = User::factory()->withPlan('active', $this->planNamed('creator'))->create();
        AgencyAccess::sync($user);

        $this->assertFalse($user->hasRole('agency_admin'));
    }

    public function test_the_role_shows_in_the_profile_roles(): void
    {
        $owner = $this->agencyOwner();
        AgencyAccess::sync($owner);

        $this->as($owner)->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('data.user.roles.0.name', 'agency_admin');
    }

    public function test_the_expiry_run_reconciles_a_missed_sync(): void
    {
        $owner = $this->agencyOwner();
        AgencyAccess::sync($owner);
        // A write that forgot to sync: the plan ended but the role stayed.
        DB::table('user_plans')->where('user_id', $owner->id)->update(['status' => 'expired']);

        $live = $this->agencyOwner();

        $this->assertSame(2, AgencyAccess::reconcile());
        $this->assertFalse($owner->fresh()->hasRole('agency_admin'));
        $this->assertTrue($live->fresh()->hasRole('agency_admin'));
    }

    /**
     * The pivot fires no model events, so every file that writes user_plans
     * must call AgencyAccess::sync. A new writer that forgets fails here.
     */
    public function test_every_user_plans_writer_syncs_the_agency_role(): void
    {
        // Writes a column unrelated to the plan's status or plan id.
        $exempt = ['Services/Billing/BillingEmails.php'];

        $missing = [];
        foreach ((new Finder)->files()->in(app_path())->name('*.php') as $file) {
            $relative = str_replace('\\', '/', $file->getRelativePathname());
            $code = $file->getContents();

            $writes = preg_match("/table\\('user_plans'\\)[^;]*->update\\(|updateExistingPivot\\(|plans\\(\\)->(attach|syncWithoutDetaching|sync)\\(/s", $code);

            if ($writes && ! in_array($relative, $exempt, true) && ! str_contains($code, 'AgencyAccess::sync(')) {
                $missing[] = $relative;
            }
        }

        $this->assertSame([], $missing, 'These files write user_plans without AgencyAccess::sync: '.implode(', ', $missing));
    }
}
