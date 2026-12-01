<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The media library: one row per uploaded image or video (relay upload,
 * direct upload, MCP upload_media), filed under the brand being worked in
 * (App\Support\BrandScope) so each agency brand has its own space. The file
 * itself stays where uploads always went (media_disk, posts/{user_id}/…);
 * posts keep referencing it by url/path in posts.media. user_id is the
 * workspace owner, so UserErasure's user_id sweep removes the rows.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media_assets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('brand_id')->nullable()->constrained('brands')->nullOnDelete();
            $table->string('type', 10);
            $table->string('disk', 40);
            $table->string('path', 512);
            $table->text('url');
            $table->unsignedBigInteger('bytes')->default(0);
            $table->timestamps();

            $table->index(['user_id', 'brand_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media_assets');
    }
};
