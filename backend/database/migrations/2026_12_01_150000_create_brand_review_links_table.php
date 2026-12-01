<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * No-login client review: a lasting link per brand that a client opens without
 * an account (optionally with a password) to comment on, approve or ask for
 * changes to the brand's posts waiting for approval. Approving only marks a
 * post approved; someone in the agency still schedules it.
 *
 * The URL's token is an HMAC of the row (id + salt) under the app key, so no
 * usable secret is stored and admins can copy the same link again later. A
 * new link revokes the old one (revoked_at). last_viewed_at is shown to the
 * agency ("last opened"). user_id is the owner, swept by UserErasure.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('brand_review_links', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('brand_id')->constrained('brands')->cascadeOnDelete();
            $table->string('salt', 40);
            $table->string('password_hash')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamp('last_viewed_at')->nullable();
            $table->timestamps();

            $table->index(['brand_id', 'revoked_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('brand_review_links');
    }
};
