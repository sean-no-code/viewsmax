<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\SavedOutlierController;
use App\Mcp\Reply;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Remove a saved outlier')]
#[IsReadOnly(false)]
#[IsDestructive(true)]
#[IsOpenWorld(false)]
class RemoveSavedOutlier extends ViewsMaxTool
{
    public function name(): string
    {
        return 'remove_saved_outlier';
    }

    public function description(): string
    {
        return 'Remove a saved video from the user\'s outlier library by its saved id '
            . '(from list_saved_outliers / save_outlier). The video itself stays in the '
            . 'outlier database.';
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema->integer('id')->description('The saved-outlier id.')->required();
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = Validator::validate($arguments, ['id' => 'required|integer']);

        return $this->callController(
            fn (Request $request) => app(SavedOutlierController::class)->destroy($request, $validated['id']),
            [],
            fn () => [
                'removed' => true,
                'id' => (int) $validated['id'],
                'next_steps' => 'Tell the user it is no longer in their library. The video itself is still in list_outliers.',
            ],
            "No saved outlier with id {$validated['id']}. Call list_saved_outliers to see the library and its ids.",
        );
    }
}
