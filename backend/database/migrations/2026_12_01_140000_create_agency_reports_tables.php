<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Agency reports (Settings → Report branding / Scheduled reports).
 *
 *  - agency_branding          how the agency signs its reports and emails:
 *                             name, logo (on media_disk) and accent colour.
 *                             One row per owner.
 *  - agency_report_schedules  a PDF of the chosen analytics pages, emailed
 *                             weekly (the previous Monday–Sunday) or monthly
 *                             (the previous calendar month) to recipients, for
 *                             one brand or every brand (brand_id null). Sent by
 *                             agency:send-reports; last_sent_at stops a period
 *                             being sent twice.
 *
 * user_id is the agency owner on both, so UserErasure's sweep removes them.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agency_branding', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('agency_name', 120)->nullable();
            $table->string('logo_path', 512)->nullable();
            $table->string('accent_color', 7)->default('#E5322D');
            $table->timestamps();
        });

        Schema::create('agency_report_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('brand_id')->nullable()->constrained('brands')->cascadeOnDelete();
            $table->string('frequency', 10);
            $table->json('recipients');
            $table->json('reports');
            $table->timestamp('last_sent_at')->nullable();
            $table->timestamps();

            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agency_report_schedules');
        Schema::dropIfExists('agency_branding');
    }
};
