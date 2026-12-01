<?php

namespace App\Console\Commands;

use App\Jobs\SendAgencyReportJob;
use App\Models\AgencyReportSchedule;
use App\Models\User;
use App\Support\AgencyAccess;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

/**
 * Daily: queue every scheduled agency report that is due — weekly ones once a
 * new week has started (covering the previous Monday–Sunday), monthly ones
 * once a new month has (the previous month). Only for agencies whose plan is
 * live and who may use ViewsMax (UserAccess) with analytics.
 */
class SendAgencyReports extends Command
{
    protected $signature = 'agency:send-reports';

    protected $description = 'Queue the scheduled agency PDF reports that are due';

    public function handle(): int
    {
        $queued = 0;

        AgencyReportSchedule::query()
            ->whereHas('user', fn ($q) => $q->withAccess()->withAnalytics())
            ->with('user')
            ->chunkById(200, function ($schedules) use (&$queued) {
                foreach ($schedules as $schedule) {
                    /** @var AgencyReportSchedule $schedule */
                    if (! $schedule->isDue() || ! $schedule->user instanceof User || ! AgencyAccess::isLive($schedule->user)) {
                        continue;
                    }

                    [$from, $to] = $schedule->lastPeriod();
                    SendAgencyReportJob::dispatch($schedule->id, $from->toDateString(), $to->toDateString());
                    $queued++;
                }
            });

        Log::channel('agency')->info('Agency reports run', ['queued' => $queued]);
        $this->info("Queued {$queued} report(s).");

        return self::SUCCESS;
    }
}
