<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The business the customer said they were buying for when they added their
 * card ("I'm purchasing as a business" on the payment step). It is written to
 * the Stripe customer, so Stripe's invoice PDF carries it, and it decides who
 * gets our invoice email (App\Services\Billing\BillingEmails): only a
 * customer with a business name. Null = a personal purchase.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('business_name', 120)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('business_name');
        });
    }
};
