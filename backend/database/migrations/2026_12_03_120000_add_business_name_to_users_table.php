<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The business name a customer gave when they ticked "I'm purchasing as a
 * business" on the payment step (App\Services\SubscriptionStarter). It is
 * also written to the Stripe customer, so it appears on invoices; here it
 * decides who gets the invoice email (User::isBusiness). Null = personal.
 *
 * The code used the column before it had a migration, so an environment
 * that added it by hand is left alone.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('users', 'business_name')) {
            return;
        }

        Schema::table('users', function (Blueprint $table) {
            $table->string('business_name', 120)->nullable()->after('stripe_customer_id');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('business_name');
        });
    }
};
