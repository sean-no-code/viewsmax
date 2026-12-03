<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Which social accounts a user has published to, and when last. Keyed by the
 * platform's own account id rather than social_accounts.id (no FK), so the
 * row outlives a disconnect: a channel posted to during the billing period
 * stays billed until renewal even once disconnected (App\Services\Billing\
 * ChannelUsage), and reconnecting the same account finds its row again.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('channel_publications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('platform', 40);
            $table->string('platform_account_id');
            // The account's name when it was last posted to, for the Billing page.
            $table->string('name')->nullable();
            $table->timestamp('last_published_at')->index();
            $table->timestamps();

            $table->unique(['user_id', 'platform', 'platform_account_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('channel_publications');
    }
};
