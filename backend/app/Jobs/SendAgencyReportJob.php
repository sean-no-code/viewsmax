<?php

namespace App\Jobs;

use App\Mail\AgencyReportMail;
use App\Models\AgencyReportSchedule;
use App\Services\Reports\ReportPdf;
use App\Support\AgencyAccess;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/**
 * Builds one scheduled report and emails it, one message per recipient (a
 * client never sees who else gets it). Stamps last_sent_at after the sends,
 * so a failed run is retried by the next agency:send-reports.
 */
class SendAgencyReportJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 2;

    public int $timeout = 300;

    public function __construct(
        public int $scheduleId,
        public string $from,
        public string $to,
        public bool $stamp = true,
    ) {}

    public function handle(ReportPdf $pdf): void
    {
        $schedule = AgencyReportSchedule::with(['user', 'brand'])->find($this->scheduleId);
        $owner = $schedule?->user;

        if (! $schedule || ! $owner || ! AgencyAccess::isLive($owner)) {
            return;
        }

        $from = Carbon::parse($this->from)->startOfDay();
        $to = Carbon::parse($this->to)->startOfDay();
        $brandName = $schedule->brand?->name;
        $bytes = $pdf->render($owner, $schedule->brand_id, $schedule->reports, $from, $to);
        $filename = ReportPdf::filename($brandName, $from);
        $agencyName = AgencyAccess::displayName($owner);

        foreach ($schedule->recipients as $recipient) {
            Mail::to($recipient)->send(new AgencyReportMail($agencyName, $brandName, $from, $to, $bytes, $filename));
        }

        if ($this->stamp) {
            $schedule->forceFill(['last_sent_at' => now()])->save();
        }

        Log::channel('agency')->info('Agency report sent', [
            'owner_id' => $owner->id,
            'schedule_id' => $schedule->id,
            'brand_id' => $schedule->brand_id,
            'recipients' => count($schedule->recipients),
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
        ]);
    }
}
