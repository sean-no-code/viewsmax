<?php

/*
|--------------------------------------------------------------------------
| Per-channel pricing
|--------------------------------------------------------------------------
|
| A paid plan costs a graduated per-channel amount: the first connected
| channel at one rate, channels 2-10 at a lower one, and so on, summed over
| the user's connected channels (App\Support\ChannelPricing::amount). The
| Stripe prices behind the plans (services.stripe.prices) are tiered /
| graduated prices with exactly these tiers; plans:sync-stripe-prices
| verifies they match. Amounts are cents. `up_to` null = the last band.
|
| The SPA holds a copy of this table (frontend/src/lib/pricing-tiers.json)
| because the public /pricing page is prerendered without an API; a test
| keeps the two equal (tests/Unit/ChannelPricingTest).
|
*/

$graduated = fn (int $first, int $to10, int $to50, int $beyond): array => [
    ['up_to' => 1, 'unit_amount' => $first],
    ['up_to' => 10, 'unit_amount' => $to10],
    ['up_to' => 50, 'unit_amount' => $to50],
    ['up_to' => null, 'unit_amount' => $beyond],
];

$yearlyMultiplier = 10; // twelve months for the price of ten

$monthly = [
    'starter' => $graduated(400, 150, 100, 25),
    'creator' => $graduated(700, 250, 175, 40),
    'agency' => $graduated(1000, 550, 225, 50),
];

$tiers = [];
foreach ($monthly as $plan => $bands) {
    $tiers[$plan] = [
        'month' => $bands,
        'year' => array_map(fn (array $b) => ['up_to' => $b['up_to'], 'unit_amount' => $b['unit_amount'] * $yearlyMultiplier], $bands),
    ];
}

return [

    'yearly_multiplier' => $yearlyMultiplier,

    // A subscription always bills at least one channel.
    'min_quantity' => 1,

    'tiers' => $tiers,

];
