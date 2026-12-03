<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\TrackingEventController;
use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Mcp\Tools\Concerns\RequiresMonetization;
use Illuminate\Support\Facades\Validator;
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
        return 'Aggregated analytics across the user\'s offers: video views, clicks, '
            . 'calls booked, email signups, and sales revenue. Optional from/to window.'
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
        $validated = Validator::validate($arguments, [
            'from' => 'nullable|date',
            'to' => 'nullable|date',
        ]);

        return $this->callController(
            fn ($request) => app(TrackingEventController::class)->getStats($request),
            array_filter($validated, fn ($value) => $value !== null),
            fn (array $data) => ($data['data'] ?? $data) + ['next_steps' => NextSteps::STATS],
        );
    }
}
