<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The brand an offer is filed under, so the agency brand switcher can narrow
 * offers and revenue analytics (App\Support\BrandScope). Offers have no link
 * to an account, unlike posts, so the brand is recorded when the offer is
 * created from inside a brand (or picked on the offer). Null = filed under no
 * brand: visible under "All brands" only.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tracking_events', function (Blueprint $table) {
            $table->foreignId('brand_id')->nullable()->constrained('brands')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('tracking_events', function (Blueprint $table) {
            $table->dropConstrainedForeignId('brand_id');
        });
    }
};
