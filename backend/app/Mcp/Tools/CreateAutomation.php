<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\AutomationController;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;
use Laravel\Mcp\Server\Tools\ToolResult;

#[Title('Create an automation')]
#[IsReadOnly(false)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class CreateAutomation extends ViewsMaxTool
{
    use AutomationTriggerArguments;

    public function name(): string
    {
        return 'create_automation';
    }

    public function description(): string
    {
        return 'Create an Instagram automation (created stopped — call start_automation to go live). '
            . 'Requires social_account_id (a connected Instagram account with the comments + messages '
            . 'permissions). Give it triggers[] (one or more: comment on specific/any posts, story_reply, dm, '
            . 'each with optional keywords and, for comment triggers, an optional public reply) and dm_text — '
            . 'the ONE message everyone who triggers it gets. Optional tracked button (dm_button_label <= 20 '
            . 'chars + dm_button_url; then dm_text <= 80 chars and the DM is sent as a card). Subject to the '
            . 'plan\'s automation limit.';
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        $schema = $schema
            ->integer('social_account_id')->description('Connected Instagram account id (see list_connected_accounts).')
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
        return $this->callController(
            fn ($request) => app(AutomationController::class)->store($request),
            $this->foldLegacyTrigger($arguments)
        );
    }
}
