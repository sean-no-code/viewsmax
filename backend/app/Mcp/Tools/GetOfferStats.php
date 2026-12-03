<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\TrackingEventController;
use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Mcp\Tools\Concerns\RequiresMonetization;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Get offer stats')]
#[IsReadOnly(true)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class GetOfferStats extends ViewsMaxTool
{
    use RequiresMonetization;

    protected function requiresWrite(): bool
    {
        return false;
    }

    public function name(): string
    {
        return 'get_offer_stats';
    }

    public function description(): string
    {
        return 'Totals across the user\'s offers: video views, tracked-link clicks, conversions, '
            . 'calls booked, email signups and revenue. site_visitors is different in kind: everyone '
            . 'the ViewsMax tracker saw on the user\'s pages, whatever brought them there, so it is '
            . 'usually far above clicks (people who came through a tracked link are link_visitors in '
            . 'list_offers and get_offer). from/to choose which offers are counted, by when they or '
            . 'their links were created; the totals are all-time for those offers. For activity in a '
            . 'date range use get_stats_timeseries.'
            . self::PLAN_NOTE;
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->string('from')->description('Window start (ISO-8601 date).')->optional()
            ->string('to')->description('Window end (ISO-8601 date).')->optional();
    }

    protected function run(array $arguments): array|Reply
    {
        // Validated here: the controller hands the dates to Carbon as they
        // come, and a date it can't read used to surface as a server crash.
        $validated = $this->validate($arguments, [
            'from' => 'nullable|date',
            'to' => 'nullable|date',
        ]);

        return $this->callController(
            fn ($request) => app(TrackingEventController::class)->getStats($request),
            array_filter($validated, fn ($value) => $value !== null),
            function (array $data) {
                $totals = $data['data'] ?? $data;

                // The web app's names and types, in the MCP's: snake_case, numbers as numbers.
                return [
                    'offers' => (int) ($totals['eventCount'] ?? 0),
                    'video_views' => (int) ($totals['views'] ?? 0),
                    'site_visitors' => (int) ($totals['visitors'] ?? 0),
                    'clicks' => (int) ($totals['clicks'] ?? 0),
                    'conversions' => (int) ($totals['conversions'] ?? 0),
                    'calls_booked' => (int) ($totals['callsBooked'] ?? 0),
                    'email_signups' => (int) ($totals['emailSignups'] ?? 0),
                    'revenue' => (float) ($totals['sales'] ?? 0),
                    'view_conversion_rate' => $totals['view_conversion_rate'] ?? null,
                    'next_steps' => NextSteps::STATS,
                ];
            },
        );
    }
}
