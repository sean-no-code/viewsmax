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

#[Title('Delete an offer')]
#[IsReadOnly(false)]
#[IsDestructive(true)]
#[IsOpenWorld(false)]
class DeleteOffer extends ViewsMaxTool
{
    use RequiresMonetization;
    use SerializesOffers;

    public function name(): string
    {
        return 'delete_offer';
    }

    public function description(): string
    {
        return 'Delete an offer and stop tracking it.'
            . self::PLAN_NOTE;
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema->integer('id')->description('The offer id.')->required();
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = Validator::validate($arguments, ['id' => 'required|integer']);
        $id = (int) $validated['id'];

        return $this->callController(
            fn () => app(TrackingEventController::class)->destroy((string) $id),
            [],
            fn () => [
                'deleted' => true,
                'id' => $id,
                'next_steps' => 'Tell the user the offer is deleted and its tracking links no longer count clicks.',
            ],
            (string) self::offerNotFound($id)->message,
        );
    }
}
