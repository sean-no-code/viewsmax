<?php

namespace Database\Seeders;

use App\Models\Plan;
use App\Models\Role;
use App\Models\User;
use App\Services\CreditService;
use App\Services\StripeService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Stripe\PaymentMethod;
use Stripe\Price;

/**
 * A manual-testing account on a grandfathered flat price: legacy@customer.com
 * / password, subscribed in Stripe test mode to the Starter plan's old flat
 * price and paid with Stripe's test Visa. The subscription is real, so
 * Billing's cancel, retention offer and "Switch to per-channel pricing" all
 * work against Stripe.
 *
 * Every run puts the account back in that state: a live subscription on the
 * legacy price is kept as it is; any other live subscription of this customer
 * (switched to per-channel while testing, or set to cancel) is ended now and
 * a fresh legacy one is started and charged. The local plan rows are then
 * rewritten to match.
 *
 * Calls Stripe, so it is not part of DatabaseSeeder and runs only with a
 * test-mode key, never in production:
 *
 *     php artisan db:seed --class=LegacySubscriberSeeder
 *
 * Starter because its legacy price is the one still active in the test
 * account (Creator's and Agency's are archived, and Stripe refuses a new
 * subscription on an archived price). After `migrate:fresh` the plan has no
 * legacy price at all (there was no old flat price to grandfather), so the
 * seeder makes one: a $29/month price on the Starter product, found again by
 * its lookup key on later fresh databases, and recorded in plans.legacy_prices.
 */
class LegacySubscriberSeeder extends Seeder
{
    public const EMAIL = 'legacy@customer.com';

    public const PASSWORD = 'password';

    public const PLAN = 'starter';

    /** What Starter's flat price was before per-channel pricing, per month. */
    public const LEGACY_AMOUNT = 29;

    /** Finds the legacy price this seeder made in an earlier run. */
    public const LEGACY_LOOKUP_KEY = 'viewsmax_test_legacy_starter_29';

    /** Statuses in which a Stripe subscription still bills, or could. */
    private const LIVE_STATUSES = ['active', 'trialing', 'past_due', 'incomplete', 'unpaid'];

    public function run(): void
    {
        if (app()->environment('production')) {
            $this->command?->info('LegacySubscriberSeeder: skipped in production.');

            return;
        }

        if (! str_starts_with((string) config('services.stripe.secret'), 'sk_test_')) {
            $this->command?->warn('LegacySubscriberSeeder: needs a Stripe test-mode key (sk_test_…). Nothing was created.');

            return;
        }

        $plan = Plan::where('name', self::PLAN)->first();
        if (! $plan) {
            $this->command?->warn('LegacySubscriberSeeder: there is no '.self::PLAN.' plan; run the PlanSeeder first. Nothing was created.');

            return;
        }

        app(StripeService::class); // sets the API key for the calls below
        $legacyPriceId = array_key_first((array) ($plan->legacy_prices ?? [])) ?? $this->makeLegacyPrice($plan);
        if (! $legacyPriceId) {
            $this->command?->warn('LegacySubscriberSeeder: the '.self::PLAN.' plan has no legacy price and no Stripe price to take its product from (STRIPE_PRICE_STARTER_MONTHLY). Nothing was created.');

            return;
        }

        $user = $this->user();
        $stripe = app(StripeService::class);
        $customer = $stripe->findOrCreateCustomer($user);

        $live = collect($stripe->listSubscriptions($customer->id))
            ->filter(fn (array $s) => in_array($s['status'] ?? null, self::LIVE_STATUSES, true));
        $keep = $live->first(fn (array $s) => $this->isLiveLegacy($s, $legacyPriceId));

        foreach ($live as $subscription) {
            if ($subscription['id'] !== ($keep['id'] ?? null)) {
                $stripe->cancelSubscription($subscription['id'], 'Reset by LegacySubscriberSeeder', true);
            }
        }

        $subscription = $keep ?? $this->subscribe($stripe, $user, $plan, $legacyPriceId);
        $periodEnd = $subscription['current_period_end'] ?? ($subscription['items']['data'][0]['current_period_end'] ?? null);

        DB::transaction(function () use ($user, $plan, $legacyPriceId, $subscription, $periodEnd) {
            $user->plans()->detach();
            $user->plans()->attach($plan->id, [
                'stripe_subscription_id' => $subscription['id'],
                'stripe_price_id' => $legacyPriceId,
                'quantity' => 1,
                'status' => $subscription['status'],
                'starts_at' => isset($subscription['start_date']) ? Carbon::createFromTimestamp($subscription['start_date']) : now(),
                'expires_at' => $periodEnd ? Carbon::createFromTimestamp($periodEnd) : now()->addMonth(),
                'cancelled_at' => null,
            ]);
        });

        $amount = $plan->legacy_prices[$legacyPriceId];
        $this->command?->info(sprintf(
            'Legacy subscriber: %s / %s — %s at $%s/mo (legacy), Stripe %s %s (%s)',
            self::EMAIL,
            self::PASSWORD,
            $plan->display_name,
            $amount,
            $subscription['id'],
            $subscription['status'],
            $keep ? 'kept' : 'new, charged to the test card',
        ));
    }

    /**
     * A flat $29/month price on the plan's Stripe product, recorded as the
     * plan's legacy price: the one this seeder made before (by lookup key),
     * or a new one. Null when the plan has no Stripe price to name the product.
     */
    private function makeLegacyPrice(Plan $plan): ?string
    {
        if (! $plan->stripe_price_id) {
            return null;
        }

        $price = Price::all(['lookup_keys' => [self::LEGACY_LOOKUP_KEY], 'active' => true, 'limit' => 1])->data[0] ?? null;
        $price ??= Price::create([
            'product' => Price::retrieve($plan->stripe_price_id)->product,
            'currency' => strtolower($plan->currency ?: 'usd'),
            'unit_amount' => self::LEGACY_AMOUNT * 100,
            'recurring' => ['interval' => 'month'],
            'nickname' => ucfirst(self::PLAN).' legacy flat $'.self::LEGACY_AMOUNT.' (test fixture)',
            'lookup_key' => self::LEGACY_LOOKUP_KEY,
        ]);

        $plan->forceFill(['legacy_prices' => array_merge((array) ($plan->legacy_prices ?? []), [$price->id => self::LEGACY_AMOUNT])])->save();
        $this->command?->info("LegacySubscriberSeeder: {$price->id} recorded as the ".self::PLAN.' plan\'s legacy price.');

        return $price->id;
    }

    /** The account, signed up and onboarded long ago, with its free window closed: the subscription is what gives access. */
    private function user(): User
    {
        $user = User::firstOrCreate(
            ['email' => self::EMAIL],
            ['name' => 'Legacy Customer', 'password' => Hash::make(self::PASSWORD)],
        );
        $user->forceFill([
            'email_verified_at' => $user->email_verified_at ?? now()->subMonths(3),
            'onboarding_completed_at' => $user->onboarding_completed_at ?? now()->subMonths(3),
            'promo_expires_at' => now()->subMonths(3)->addDays(User::CARD_FREE_DAYS),
        ])->save();

        $customerRole = Role::where('name', 'customer')->first();
        if ($customerRole && ! $user->hasRole('customer')) {
            $user->roles()->attach($customerRole->id);
        }

        return $user;
    }

    /** Active on the legacy price alone and not set to cancel: what this account is meant to hold. */
    private function isLiveLegacy(array $subscription, string $legacyPriceId): bool
    {
        $items = $subscription['items']['data'] ?? [];
        $price = $items[0]['price'] ?? null;
        $priceId = is_array($price) ? ($price['id'] ?? null) : $price;

        return ($subscription['status'] ?? null) === 'active'
            && ! ($subscription['cancel_at_period_end'] ?? false)
            && count($items) === 1
            && $priceId === $legacyPriceId;
    }

    /** Put Stripe's test Visa on the customer and start (and pay for) a subscription on the legacy price. */
    private function subscribe(StripeService $stripe, User $user, Plan $plan, string $legacyPriceId): array
    {
        $card = PaymentMethod::create(['type' => 'card', 'card' => ['token' => 'tok_visa']]);
        $stripe->attachPaymentMethod($user, $card->id);

        $subscription = $stripe->createSubscription($user, $legacyPriceId, [], null, 1);

        // The credits the first paid invoice grants, keyed by that invoice so
        // the invoice.paid webhook (when one is forwarded) adds nothing more.
        $invoice = $subscription['latest_invoice'] ?? null;
        $invoiceId = is_array($invoice) ? ($invoice['id'] ?? null) : $invoice;
        if ($invoiceId) {
            $credits = app(CreditService::class);
            $credits->allocateOrResetCredits($user, $credits->getSubscriptionCredits($plan), $invoiceId, $subscription['id']);
        }

        return $subscription;
    }
}
