<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Per-channel pricing (2026-12-02). A plan on sale now has a monthly and a
 * yearly tiered Stripe price (`stripe_price_id` stays the monthly one), and
 * remembers the flat prices it used to be sold at, with their amounts, in
 * `legacy_prices` ({price id: amount}) so a grandfathered subscriber still
 * resolves to the plan and sees what they pay. `user_plans.quantity` mirrors
 * the Stripe item quantity: the connected channels being billed.
 * The data move is the next migration.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->string('stripe_price_id_yearly')->nullable()->after('stripe_price_id');
            $table->json('legacy_prices')->nullable()->after('stripe_price_id_yearly');
        });

        Schema::table('user_plans', function (Blueprint $table) {
            $table->unsignedInteger('quantity')->default(1)->after('stripe_price_id');
        });
    }

    public function down(): void
    {
        Schema::table('user_plans', function (Blueprint $table) {
            $table->dropColumn('quantity');
        });

        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn(['stripe_price_id_yearly', 'legacy_prices']);
        });
    }
};
