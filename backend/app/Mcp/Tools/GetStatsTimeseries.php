<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\TrackingEventController;
use App\Mcp\Reply;
use App\Mcp\Tools\Concerns\RequiresMonetization;
use Illuminate\Support\Carbon;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Get stats over time')]
#[IsReadOnly(true)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class GetStatsTimeseries extends ViewsMaxTool
{
    use RequiresMonetization;

    protected function requiresWrite(): bool
    {
        return false;
    }

    public function name(): string
    {
        return 'get_stats_timeseries';
    }

    public function description(): string
    {
        return 'Daily time-series of tracked-link clicks, conversions and attributed revenue, with '
            . 'video_views gained and site_visitors (everyone the tracker saw on the user\'s pages that '
            . 'day, from any source, so usually far above clicks). One bucket per day, '
            . 'gaps zero-filled. Defaults to the last 28 days; filter with from/to '
            . 'and optionally a single offer via event_id. At most ' . self::MAX_DAYS
            . ' days per call (the latest ones when the range is longer).'
            . self::PLAN_NOTE;
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->string('from')->description('Window start (ISO-8601 date).')->optional()
            ->string('to')->description('Window end (ISO-8601 date).')->optional()
            ->integer('event_id')->description('Limit to one offer id.')->optional();
    }

    /** Most days one call returns: a year of daily rows is about 30,000 characters. */
    public const MAX_DAYS = 366;

    protected function run(array $arguments): array|Reply
    {
        $validated = $this->validate($arguments, [
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            'event_id' => 'nullable|integer',
        ]);

        // Same window the controller would pick, capped: it returns a row per
        // day, so an open-ended range would be thousands of rows.
        $to = isset($validated['to']) ? Carbon::parse($validated['to'])->endOfDay() : now()->endOfDay();
        $from = isset($validated['from']) ? Carbon::parse($validated['from'])->startOfDay() : $to->copy()->subDays(27)->startOfDay();
        $earliest = $to->copy()->subDays(self::MAX_DAYS - 1)->startOfDay();
        $truncated = $from->lt($earliest);

        $params = array_filter([
            'from' => ($truncated ? $earliest : $from)->toDateString(),
            'to' => $to->toDateString(),
            'event_id' => $validated['event_id'] ?? null,
        ], fn ($value) => $value !== null);

        return $this->callController(
            fn ($request) => app(TrackingEventController::class)->getTimeseries($request),
            $params,
            fn (array $data) => [
                'from' => $params['from'],
                'to' => $params['to'],
                'days' => array_map(fn (array $day) => [
                    'date' => $day['date'],
                    'clicks' => $day['clicks'],
                    'site_visitors' => $day['visitors'],
                    'video_views' => $day['views'],
                    'conversions' => $day['conversions'],
                    'revenue' => $day['revenue'],
                ], $data['data'] ?? []),
                'truncated' => $truncated,
                'next_steps' => $truncated
                    ? 'Only the latest ' . self::MAX_DAYS . ' days fit in one result. For earlier days call '
                        . 'again with `to` set to the day before `from`.'
                    : 'Compare the first and second half of the window and name the best and worst days. '
                        . 'Zero-filled days mean no recorded activity, not missing data.',
            ],
        );
    }
}
