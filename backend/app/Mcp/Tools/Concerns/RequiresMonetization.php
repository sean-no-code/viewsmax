<?php

namespace App\Mcp\Tools\Concerns;

use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Support\MonetizationAccess;

/**
 * For the tools that are part of Monetization (offers, tracked links, their
 * statistics), which only the Agency plan includes. On another plan the tool
 * stays listed and answers "not on your plan" instead of running: a normal
 * result, so the AI can tell the user, and without naming a plan or price
 * (plugin directories allow saying a feature isn't in the user's plan, not
 * promoting an upgrade).
 */
trait RequiresMonetization
{
    /** Added to each tool's description, so what it says matches what it does. */
    protected const PLAN_NOTE = ' Part of Monetization, which not every plan includes: on a plan without it this '
        . 'returns status "not_on_plan" and does nothing.';

    protected function gate(): ?Reply
    {
        if (MonetizationAccess::allows($this->user())) {
            return null;
        }

        return Reply::state(
            'not_on_plan',
            'Offers, tracked links and their statistics are not included in your current ViewsMax plan.',
            NextSteps::NOT_ON_PLAN,
        );
    }
}
