<?php

namespace App\Mcp\Tools;

use App\Mcp\Reply;
use App\Mcp\Tools\Concerns\RequiresMonetization;
use App\Mcp\Tools\Concerns\SerializesOffers;
use Illuminate\Support\Facades\Validator;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Get an offer')]
#[IsReadOnly(true)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class GetOffer extends ViewsMaxTool
{
    use RequiresMonetization;
    use SerializesOffers;

    protected function requiresWrite(): bool
    {
        return false;
    }

    public function name(): string
    {
        return 'get_offer';
    }

    public function description(): string
    {
        return 'Fetch one offer by id: its totals, its goals, and its tracking links with each '
            . 'link\'s URL, placement, clicks, visitors, conversions and revenue. Links come one page '
            . 'at a time (' . self::PAGE_SIZE . ' by default), most clicked first; when links_has_more '
            . 'is true, ask for the next page.'
            . self::PLAN_NOTE;
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->integer('id')->description('The offer id.')->required()
            ->integer('limit')->description('Links per page (1-' . self::MAX_PAGE_SIZE . ', default ' . self::PAGE_SIZE . ').')->optional()
            ->integer('page')->description('Links page number, starting at 1.')->optional();
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = Validator::validate($arguments, [
            'id' => 'required|integer',
            ...self::pageRules(),
        ]);

        return $this->offerDetail((int) $validated['id'], $validated);
    }
}
