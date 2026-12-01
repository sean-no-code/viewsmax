<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Agency workspaces. The workspace is the agency owner's users row (the
 * customer on the `agency` plan); everything the agency works on stays keyed
 * to that user. Members are their own users rows, linked here:
 *
 *  - agency_members        who belongs to which agency, with one role:
 *                          agency_admin | agency_staff | client. `user_id`
 *                          is the member (so UserErasure's user_id sweep
 *                          removes a member's row), `owner_user_id` the agency.
 *                          A user belongs to at most one agency.
 *  - agency_member_brands  the brands a staff member or client may see.
 *
 * Also adds the `agency_admin` role, held by the owner while their agency
 * plan is live (App\Support\AgencyAccess::sync).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agency_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('role', 20);
            $table->timestamp('invited_at')->nullable();
            $table->timestamp('accepted_at')->nullable();
            $table->timestamps();

            $table->index('owner_user_id');
        });

        Schema::create('agency_member_brands', function (Blueprint $table) {
            $table->id();
            $table->foreignId('agency_member_id')->constrained('agency_members')->cascadeOnDelete();
            $table->foreignId('brand_id')->constrained('brands')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['agency_member_id', 'brand_id']);
        });

        if (! DB::table('roles')->where('name', 'agency_admin')->exists()) {
            DB::table('roles')->insert([
                'name' => 'agency_admin',
                'display_name' => 'Agency admin',
                'description' => 'Owner of a live agency plan: manages the agency users, brands and reports',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('agency_member_brands');
        Schema::dropIfExists('agency_members');
        DB::table('roles')->where('name', 'agency_admin')->delete();
    }
};
