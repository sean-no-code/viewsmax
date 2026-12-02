<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

/**
 * User::hasRole / hasAnyRole / activePlan / hasActivePlan answer from the
 * roles and plans relations when those are already loaded (profile, login and
 * onboarding load both, then ask a dozen times) and query otherwise.
 */
class UserLoadedRelationsTest extends TestCase
{
    use RefreshDatabase;

    private function countQueries(callable $fn): int
    {
        $count = 0;
        DB::listen(function () use (&$count) {
            $count++;
        });
        $fn();

        return $count;
    }

    public function test_role_checks_use_loaded_roles_without_querying(): void
    {
        $user = User::factory()->admin()->create();

        $this->assertTrue($user->hasRole(User::ADMIN_ROLE));
        $this->assertFalse($user->isPromotional());

        $user->load('roles');

        $queries = $this->countQueries(function () use ($user) {
            $this->assertTrue($user->hasRole(User::ADMIN_ROLE));
            $this->assertTrue($user->hasAnyRole([User::ADMIN_ROLE, User::PROMO_ROLE]));
            $this->assertFalse($user->hasRole(User::PROMO_ROLE));
            $this->assertFalse($user->hasAnyRole(['customer', User::PROMO_ROLE]));
        });

        $this->assertSame(0, $queries);
    }

    public function test_reloading_roles_picks_up_a_new_role(): void
    {
        $user = User::factory()->create();
        $user->load('roles');
        $this->assertFalse($user->isAdmin());

        $user->roles()->attach(Role::firstOrCreate(['name' => User::ADMIN_ROLE], ['display_name' => 'Admin'])->id);
        $user->load('roles');

        $this->assertTrue($user->isAdmin());
    }

    public function test_active_plan_from_loaded_plans_honours_the_pivot_status(): void
    {
        $user = User::factory()->withPlan('cancelled')->create();
        $creator = Plan::firstOrCreate(
            ['name' => 'creator'],
            ['display_name' => 'Creator', 'price' => 49, 'currency' => 'USD', 'is_active' => true, 'stripe_price_id' => 'price_creator'],
        );
        $user->plans()->attach($creator->id, ['status' => 'trialing', 'starts_at' => now(), 'stripe_subscription_id' => 'sub_'.Str::random(8)]);

        $this->assertSame('creator', $user->activePlan()->name);

        $user->load('plans');

        $queries = $this->countQueries(function () use ($user) {
            $this->assertTrue($user->hasActivePlan());
            $this->assertSame('creator', $user->activePlan()->name);
        });

        $this->assertSame(0, $queries);
    }

    public function test_loaded_plans_with_no_live_row_mean_no_active_plan(): void
    {
        $user = User::factory()->withPlan('cancelled')->create();
        $user->load('plans');

        $this->assertFalse($user->hasActivePlan());
        $this->assertNull($user->activePlan());
    }
}
