<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The post review workflow (agency approvals). posts.status gains `review`
 * and `approved` (a plain string column, no schema change needed);
 * posts:publish-due never selects either, so nothing in review is
 * published until an admin schedules it or posts it now.
 *
 *  - posts.assigned_to_user_id   who should act on it next (the reviewer, or
 *                                the author when changes are requested)
 *  - post_review_comments        the internal thread under a post: comments
 *                                and decisions (approved / changes requested).
 *                                user_id is null for a client reviewing through
 *                                the no-login review link, who signs with
 *                                author_name. Not post_comments: those are the
 *                                follow-up comments published to the platforms.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->foreignId('assigned_to_user_id')->nullable()->constrained('users')->nullOnDelete();
        });

        Schema::create('post_review_comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('post_id')->constrained('posts')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->string('author_name', 80)->nullable();
            $table->string('kind', 20)->default('comment');
            $table->text('body')->nullable();
            $table->timestamps();

            $table->index(['post_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('post_review_comments');
        Schema::table('posts', function (Blueprint $table) {
            $table->dropConstrainedForeignId('assigned_to_user_id');
        });
    }
};
