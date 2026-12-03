<?php

namespace App\Mcp\Tools;

use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Mcp\Tools\Concerns\RequiresMonetization;
use App\Mcp\Tools\Concerns\SerializesOffers;
use Illuminate\Support\Facades\Validator;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('List offers')]
#[IsReadOnly(true)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class ListOffers extends ViewsMaxTool
{
    use RequiresMonetization;
    use SerializesOffers;

    protected function requiresWrite(): bool
    {
        return false;
    }

    public function name(): string
    {
        return 'list_offers';
    }

    public function description(): string
    {
        return 'List the user\'s offers (tracked promotions): one summary per offer with its '
            . 'link count, clicks, visitors, conversions and revenue. For the tracking links of an '
            . 'offer and their numbers, call get_offer. Optional from/to date filter. '
            . 'Returns one page at a time (' . self::PAGE_SIZE . ' by default); when has_more is true, '
            . 'ask for the next page.'
            . self::PLAN_NOTE;
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->string('from')->description('Earliest created_at (ISO-8601 date).')->optional()
            ->string('to')->description('Latest created_at (ISO-8601 date).')->optional()
            ->integer('limit')->description('Offers per page (1-' . self::MAX_PAGE_SIZE . ', default ' . self::PAGE_SIZE . ').')->optional()
            ->integer('page')->description('Page number, starting at 1. Check has_more in the reply for further pages.')->optional();
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = Validator::validate($arguments, [
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            ...self::pageRules(),
        ]);

        // The controller has no limit concept (the web app lists everything),
        // so page afterwards. One summary per offer: the links live in get_offer.
        $offers = $this->offersWithStats(array_intersect_key($validated, array_flip(['from', 'to'])));

        return self::pageOf($offers, $validated, 'offers', fn ($offer) => self::offerSummary($offer))
            + ['next_steps' => $offers->isEmpty() ? NextSteps::NO_OFFERS : NextSteps::OFFERS_LISTED];
    }
}
