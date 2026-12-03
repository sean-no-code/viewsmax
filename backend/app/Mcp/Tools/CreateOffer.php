<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\TrackingEventController;
use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Mcp\Tools\Concerns\RequiresMonetization;
use App\Mcp\Tools\Concerns\SerializesOffers;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Create an offer')]
#[IsReadOnly(false)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class CreateOffer extends ViewsMaxTool
{
    use RequiresMonetization;
    use SerializesOffers;

    public function name(): string
    {
        return 'create_offer';
    }

    public function description(): string
    {
        return 'Create an offer (a promotion to track). Requires offer_url; optional '
            . 'name and goals (conversion events with a conversion_url and value). '
            . 'Subject to the user\'s plan offer limit. '
            . "Each call creates a new offer, so don't repeat a call that already succeeded."
            . self::PLAN_NOTE;
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->string('offer_url')->description('The landing page URL of the offer.')->required()
            ->string('name')->description('Display name.')->optional()
            ->raw('goals', [
                'type' => 'array',
                'items' => [
                    'type' => 'object',
                    'properties' => [
                        'event_type' => ['type' => 'string', 'description' => 'e.g. conversion, call booked, email-signup'],
                        'conversion_url' => ['type' => 'string'],
                        'conversion_value' => ['type' => 'number'],
                    ],
                    'required' => ['event_type', 'conversion_url'],
                ],
                'description' => 'Optional conversion goals.',
            ]);
    }

    protected function run(array $arguments): array|Reply
    {
        // A plan's offer limit comes back from the controller as a
        // "limit_reached" state (see ViewsMaxTool::refusal), not an error.
        $created = $this->callController(
            fn ($request) => app(TrackingEventController::class)->store($request),
            $arguments,
            fn (array $offer) => ['id' => (int) $offer['id']],
        );

        return $created instanceof Reply
            ? $created
            : $this->offerDetail($created['id'], [], NextSteps::OFFER_CREATED);
    }
}
