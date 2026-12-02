<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\AutomationController;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;
use Laravel\Mcp\Server\Tools\ToolResult;

#[Title('Update an automation')]
#[IsReadOnly(false)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class UpdateAutomation extends ViewsMaxTool
{
    use AutomationTriggerArguments;

    public function name(): string
    {
        return 'update_automation';
    }

    public function description(): string
    {
        return 'Update an automation\'s name, triggers or DM. Same fields as create_automation; only the '
            . 'provided fields change. When triggers[] is given it REPLACES the trigger list: include each '
            . 'existing trigger\'s id to keep it (and its stats), omit it to delete it.';
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        $schema = $schema
            ->integer('id')->description('Automation id.')
            ->string('dm_text')->description('The DM (<= 1000 chars; <= 80 when a button is set).')->optional()
            ->string('name')->description('Display name.')->optional()
            ->integer('cooldown_hours')->description('Per-person re-fire guard in hours across every trigger (0 = off, default 24).')->optional()
            ->string('dm_subtitle')->description('Card subtitle (<= 80 chars) when a button is set.')->optional()
            ->string('dm_image_url')->description('https image for the card.')->optional()
            ->string('dm_button_label')->description('Button label (<= 20 chars).')->optional()
            ->string('dm_button_url')->description('Button destination; sent as a tracked link.')->optional();

        return $this->triggerSchema($schema);
    }

    public function handle(array $arguments): ToolResult
    {
        $id = (int) ($arguments['id'] ?? 0);
        unset($arguments['id']);

        return $this->callController(
            fn ($request) => app(AutomationController::class)->update($request, $id),
            $this->foldLegacyTrigger($arguments)
        );
    }
}
