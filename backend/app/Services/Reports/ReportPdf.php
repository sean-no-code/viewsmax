<?php

namespace App\Services\Reports;

use App\Models\AgencyBranding;
use App\Models\Brand;
use App\Models\User;
use App\Support\AgencyAccess;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Carbon;

/**
 * Renders a branded PDF report: the agency's name, logo and colour, the brand
 * (or "All brands") and period, then one section per chosen analytics page.
 */
class ReportPdf
{
    public function __construct(private ReportBuilder $builder) {}

    /** @param  list<string>  $reports */
    public function render(User $owner, ?int $brandId, array $reports, Carbon $from, Carbon $to): string
    {
        $branding = $owner->agencyBranding ?? new AgencyBranding(['accent_color' => AgencyBranding::DEFAULT_COLOR]);
        $brand = $brandId ? Brand::where('user_id', $owner->id)->find($brandId) : null;

        return Pdf::loadView('reports.agency', [
            'agencyName' => AgencyAccess::displayName($owner),
            'logo' => $branding->logoDataUri(),
            'accent' => $branding->accent_color ?: AgencyBranding::DEFAULT_COLOR,
            'brandName' => $brand?->name,
            'from' => $from,
            'to' => $to,
            'sections' => $this->builder->build($owner, $brandId, $reports, $from, $to),
        ])->setPaper('a4')->output();
    }

    /** "acme-weekly-report-2026-11-30.pdf" */
    public static function filename(?string $brandName, Carbon $from): string
    {
        return \Illuminate\Support\Str::slug(($brandName ?: 'all-brands').' report '.$from->toDateString()).'.pdf';
    }
}
