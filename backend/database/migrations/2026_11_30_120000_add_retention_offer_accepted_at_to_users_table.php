<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * When the user took the stay-instead-of-cancelling discount
 * (App\Services\Billing\RetentionOffer). One per user, ever: set, the cancel
 * flow makes no second offer, so a customer cannot cancel for a coupon each
 * quarter. Null = never offered or never taken.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('retention_offer_accepted_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('retention_offer_accepted_at');
        });
    }
};
