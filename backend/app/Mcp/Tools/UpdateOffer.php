<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\TrackingEventController;
use App\Mcp\Reply;
use App\Mcp\Tools\Concerns\RequiresMonetization;
use App\Mcp\Tools\Concerns\SerializesOffers;
use Illuminate\Support\Facades\Validator;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Update an offer')]
#[IsReadOnly(false)]
#[IsDestructive(true)]
#[IsOpenWorld(false)]
class UpdateOffer extends ViewsMaxTool
{
    use RequiresMonetization;
    use SerializesOffers;

    public function name(): string
    {
        return 'update_offer';
    }

    public function description(): string
    {
        return 'Update an offer\'s name, offer_url or goals. Passing goals replaces the whole goal '
            . 'list, so include the goals to keep. Tracking links are not changed here: add one '
            . 'with create_tracking_link.'
            . self::PLAN_NOTE;
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->integer('id')->description('The offer id.')->required()
            ->string('name')->description('New display name.')->optional()
            ->string('offer_url')->description('New landing page URL.')->optional()
            ->raw('goals', [
                'type' => 'array',
                'items' => [
                    'type' => 'object',
                    'properties' => [
                        'event_type' => ['type' => 'string'],
                        'conversion_url' => ['type' => 'string'],
                        'conversion_value' => ['type' => 'number'],
                    ],
                    'required' => ['event_type', 'conversion_url'],
                ],
                'description' => 'Replaces the goal list when provided.',
            ]);
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = Validator::validate($arguments, ['id' => 'required|integer']);
        $id = (int) $validated['id'];
        unset($arguments['id']);

        // Only name, offer_url and goals are declared, so only they get here.
        // The controller would also take `links` and replace the offer's whole
        // link list with it — deleting every other link and its clicks.
        $updated = $this->callController(
            fn ($request) => app(TrackingEventController::class)->update($request, (string) $id),
            $arguments,
            fn () => [],
            (string) self::offerNotFound($id)->message,
        );

        return $updated instanceof Reply ? $updated : $this->offerDetail($id);
    }
}
