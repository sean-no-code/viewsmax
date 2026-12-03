<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * One row per post that went out, kept after the post is deleted (no foreign
 * key), so App\Support\PostAllowance can count a subscriber's posts per
 * billing period (Starter's monthly allowance) without deleting a published
 * post handing its slot back. Written by Post::booted() alongside
 * users.posts_published_count.
 *
 * Backfills the last 13 months of published posts, dated by their latest
 * published target (else the post's last update), so the allowance holds from
 * the first deploy.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('post_publications', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id')->index();
            $table->unsignedBigInteger('post_id')->nullable(); // no FK: the row outlives the post
            $table->timestamp('published_at')->index();
            $table->timestamps();

            $table->index(['user_id', 'published_at']);
        });

        $since = now()->subMonths(13);
        $now = now();

        DB::table('posts')
            ->where('status', 'posted')
            ->where('updated_at', '>=', $since)
            ->select(['id', 'user_id', 'updated_at'])
            ->orderBy('id')
            ->chunkById(500, function ($posts) use ($now) {
                $targetTimes = DB::table('post_targets')
                    ->whereIn('post_id', $posts->pluck('id'))
                    ->whereNotNull('published_at')
                    ->groupBy('post_id')
                    ->selectRaw('post_id, max(published_at) as published_at')
                    ->pluck('published_at', 'post_id');

                DB::table('post_publications')->insert($posts->map(fn ($post) => [
                    'user_id' => $post->user_id,
                    'post_id' => $post->id,
                    'published_at' => $targetTimes[$post->id] ?? $post->updated_at,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all());
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('post_publications');
    }
};
