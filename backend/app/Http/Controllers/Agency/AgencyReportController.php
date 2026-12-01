<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Jobs\SendAgencyReportJob;
use App\Models\AgencyBranding;
use App\Models\AgencyReportSchedule;
use App\Models\User;
use App\Services\Reports\ReportPdf;
use App\Support\AgencyAccess;
use App\Support\AgencyContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

/**
 * Settings → Report branding and Scheduled reports. Agency admins only
 * (agency.admin); everything belongs to the agency owner.
 */
class AgencyReportController extends Controller
{
    public function branding(Request $request): JsonResponse
    {
        $branding = $this->owner($request)->agencyBranding ?? new AgencyBranding;

        return response()->json(['success' => true, 'data' => $branding->toApiArray()]);
    }

    /** POST /api/agency/branding (multipart): agency_name, accent_color, logo. */
    public function saveBranding(Request $request): JsonResponse
    {
        $owner = $this->owner($request);
        $data = $request->validate([
            'agency_name' => ['nullable', 'string', 'max:120'],
            'accent_color' => ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
        ]);

        $branding = $owner->agencyBranding()->firstOrNew();
        if ($request->has('agency_name')) {
            $branding->agency_name = $data['agency_name'] ?: null;
        }
        if (! empty($data['accent_color'])) {
            $branding->accent_color = strtoupper($data['accent_color']);
        }
        if ($request->hasFile('logo')) {
            $this->deleteLogo($branding);
            $branding->logo_path = $request->file('logo')->store("agency/{$owner->id}", AgencyBranding::disk());
        }
        $branding->save();

        return response()->json(['success' => true, 'data' => $branding->toApiArray()]);
    }

    public function deleteLogoAction(Request $request): JsonResponse
    {
        $branding = $this->owner($request)->agencyBranding;
        if ($branding) {
            $this->deleteLogo($branding);
            $branding->save();
        }

        return response()->json(['success' => true, 'data' => ($branding ?? new AgencyBranding)->toApiArray()]);
    }

    public function index(Request $request): JsonResponse
    {
        $schedules = AgencyReportSchedule::where('user_id', $this->owner($request)->id)->with('brand')->orderBy('id')->get();

        return response()->json(['success' => true, 'data' => $schedules->map->toApiArray()->values()]);
    }

    public function store(Request $request): JsonResponse
    {
        $owner = $this->owner($request);
        $schedule = AgencyReportSchedule::create(['user_id' => $owner->id] + $this->validated($request, $owner));

        return response()->json(['success' => true, 'data' => $schedule->load('brand')->toApiArray()], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $owner = $this->owner($request);
        $schedule = $this->find($owner, $id);
        $schedule->update($this->validated($request, $owner, partial: true));

        return response()->json(['success' => true, 'data' => $schedule->fresh('brand')->toApiArray()]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->find($this->owner($request), $id)->delete();

        return response()->json(['success' => true, 'message' => 'Schedule deleted']);
    }

    /** Send the last full period now, to the schedule's recipients. Doesn't move the schedule. */
    public function send(Request $request, int $id): JsonResponse
    {
        $schedule = $this->find($this->owner($request), $id);
        [$from, $to] = $schedule->lastPeriod();
        SendAgencyReportJob::dispatch($schedule->id, $from->toDateString(), $to->toDateString(), stamp: false);

        return response()->json(['success' => true, 'message' => 'Report on its way']);
    }

    /** GET /api/agency/reports/preview?brand_id&reports[]&from&to — the PDF, inline. Defaults: every report, last 28 days. */
    public function preview(Request $request, ReportPdf $pdf): Response
    {
        $owner = $this->owner($request);
        $data = $request->validate([
            'brand_id' => ['nullable', 'integer', Rule::exists('brands', 'id')->where('user_id', $owner->id)],
            'reports' => ['nullable', 'array'],
            'reports.*' => [Rule::in(AgencyReportSchedule::REPORTS)],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $to = isset($data['to']) ? Carbon::parse($data['to']) : today();
        $from = isset($data['from']) ? Carbon::parse($data['from']) : $to->copy()->subDays(27);
        $brandId = isset($data['brand_id']) ? (int) $data['brand_id'] : null;
        $bytes = $pdf->render($owner, $brandId, $data['reports'] ?? AgencyReportSchedule::REPORTS, $from, $to);

        return response($bytes, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="'.ReportPdf::filename(null, $from).'"',
        ]);
    }

    private function validated(Request $request, User $owner, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'brand_id' => ['nullable', 'integer', Rule::exists('brands', 'id')->where('user_id', $owner->id)],
            'frequency' => [$required, Rule::in(AgencyReportSchedule::FREQUENCIES)],
            'recipients' => [$required, 'array', 'min:1', 'max:20'],
            'recipients.*' => ['email:rfc', 'max:255'],
            'reports' => [$required, 'array', 'min:1'],
            'reports.*' => [Rule::in(AgencyReportSchedule::REPORTS)],
        ]);
    }

    private function owner(Request $request): User
    {
        return AgencyAccess::workspaceOf(AgencyContext::actor($request));
    }

    private function find(User $owner, int $id): AgencyReportSchedule
    {
        return AgencyReportSchedule::where('user_id', $owner->id)->findOrFail($id);
    }

    private function deleteLogo(AgencyBranding $branding): void
    {
        if ($branding->logo_path) {
            Storage::disk(AgencyBranding::disk())->delete($branding->logo_path);
            $branding->logo_path = null;
        }
    }
}
