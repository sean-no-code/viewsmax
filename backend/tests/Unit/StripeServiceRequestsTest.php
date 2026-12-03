<?php

namespace Tests\Unit;

use App\Models\User;
use App\Services\StripeService;
use Carbon\Carbon;
use Illuminate\Support\Facades\Exceptions;
use Stripe\Exception\InvalidRequestException;
use Stripe\Exception\UnknownApiErrorException;
use Tests\Support\FakeStripeClient;
use Tests\TestCase;

/**
 * What StripeService sends to Stripe, and how it reacts to Stripe errors,
 * with Stripe's HTTP transport replaced by FakeStripeClient (no network).
 */
class StripeServiceRequestsTest extends TestCase
{
    private FakeStripeClient $stripe;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.stripe.secret' => 'sk_test_fake']);
        $this->stripe = FakeStripeClient::install();
    }

    protected function tearDown(): void
    {
        FakeStripeClient::uninstall();
        parent::tearDown();
    }

    private function service(): StripeService
    {
        return new StripeService;
    }

    private function subscription(string $id, array $extra = []): array
    {
        return array_merge([
            'id' => $id,
            'object' => 'subscription',
            'status' => 'active',
            'cancel_at_period_end' => false,
            'items' => ['object' => 'list', 'data' => [['id' => 'si_1', 'object' => 'subscription_item']]],
        ], $extra);
    }

    // --- Item 2: a plan change keeps a pending cancellation ------------------

    public function test_price_change_does_not_touch_cancel_at_period_end(): void
    {
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1', ['cancel_at_period_end' => true]))
            ->on('POST', '/v1/subscriptions/sub_1', $this->subscription('sub_1', ['cancel_at_period_end' => true]));

        $result = $this->service()->changeSubscriptionPrice('sub_1', 'price_new');

        $params = $this->stripe->requestsTo('POST', '/v1/subscriptions/sub_1')[0]['params'];
        $this->assertArrayNotHasKey('cancel_at_period_end', $params);
        $this->assertSame([['id' => 'si_1', 'price' => 'price_new']], $params['items']);
        $this->assertTrue($result['cancel_at_period_end']);
    }

    // --- Per-channel pricing: the item quantity is the channel count ---------

    public function test_price_change_sends_the_quantity_when_given(): void
    {
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1'))
            ->on('POST', '/v1/subscriptions/sub_1', $this->subscription('sub_1'));

        $this->service()->changeSubscriptionPrice('sub_1', 'price_new', 3);

        $params = $this->stripe->requestsTo('POST', '/v1/subscriptions/sub_1')[0]['params'];
        $this->assertSame([['id' => 'si_1', 'price' => 'price_new', 'quantity' => 3]], $params['items']);
        $this->assertSame('create_prorations', $params['proration_behavior']);
    }

    public function test_quantity_change_prorates_and_touches_only_the_quantity(): void
    {
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1', ['cancel_at_period_end' => true]))
            ->on('POST', '/v1/subscriptions/sub_1', $this->subscription('sub_1', ['items' => ['object' => 'list', 'data' => [['id' => 'si_1', 'object' => 'subscription_item', 'quantity' => 4]]]]));

        $result = $this->service()->updateSubscriptionQuantity('sub_1', 4);

        $params = $this->stripe->requestsTo('POST', '/v1/subscriptions/sub_1')[0]['params'];
        $this->assertSame([['id' => 'si_1', 'quantity' => 4]], $params['items']);
        $this->assertSame('create_prorations', $params['proration_behavior']);
        $this->assertArrayNotHasKey('cancel_at_period_end', $params);
        $this->assertSame(4, $result['items']['data'][0]['quantity']);
    }

    public function test_quantity_change_throws_when_stripe_refuses(): void
    {
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1'))
            ->failOn('POST', '/v1/subscriptions/sub_1', 400, 'No such subscription item');

        $this->expectException(\Exception::class);
        $this->expectExceptionMessage('No such subscription item');

        $this->service()->updateSubscriptionQuantity('sub_1', 2);
    }

    public function test_retrieve_price_describes_a_tiered_price(): void
    {
        $this->stripe->on('GET', '/v1/prices/price_tiered', [
            'id' => 'price_tiered',
            'object' => 'price',
            'currency' => 'usd',
            'unit_amount' => null,
            'billing_scheme' => 'tiered',
            'tiers_mode' => 'graduated',
            'recurring' => ['interval' => 'year', 'interval_count' => 1],
            'tiers' => [
                ['up_to' => 1, 'unit_amount' => 7000, 'flat_amount' => null],
                ['up_to' => 10, 'unit_amount' => 2500, 'flat_amount' => null],
                ['up_to' => null, 'unit_amount' => 400, 'flat_amount' => null],
            ],
        ]);

        $price = $this->service()->retrievePrice('price_tiered');

        $this->assertSame('tiered', $price['billing_scheme']);
        $this->assertSame('graduated', $price['tiers_mode']);
        $this->assertSame('year', $price['interval']);
        $this->assertSame('USD', $price['currency']);
        $this->assertSame(70.0, $price['amount'], 'the first band stands in for the amount');
        $this->assertSame([
            ['up_to' => 1, 'unit_amount' => 7000],
            ['up_to' => 10, 'unit_amount' => 2500],
            ['up_to' => null, 'unit_amount' => 400],
        ], $price['tiers']);
        $this->assertSame(['tiers'], $this->stripe->requestsTo('GET', '/v1/prices/price_tiered')[0]['params']['expand']);
    }

    public function test_retrieve_price_describes_a_flat_price_as_before(): void
    {
        $this->stripe->on('GET', '/v1/prices/price_flat', [
            'id' => 'price_flat', 'object' => 'price', 'currency' => 'usd', 'unit_amount' => 3900,
            'billing_scheme' => 'per_unit', 'recurring' => ['interval' => 'month', 'interval_count' => 1],
        ]);

        $price = $this->service()->retrievePrice('price_flat');

        $this->assertSame(39.0, $price['amount']);
        $this->assertSame('per_unit', $price['billing_scheme']);
        $this->assertSame('month', $price['interval']);
        $this->assertNull($price['tiers']);
    }

    public function test_checkout_session_carries_the_quantity(): void
    {
        $this->stripe
            ->on('GET', '/v1/customers/cus_1', ['id' => 'cus_1', 'object' => 'customer'])
            ->on('POST', '/v1/checkout/sessions', ['id' => 'cs_1', 'object' => 'checkout.session']);
        $user = new User(['email' => 'five@example.com', 'stripe_customer_id' => 'cus_1']);
        $user->id = 5;

        $this->service()->createCheckoutSession($user, 'price_m', null, null, null, 5);

        $params = $this->stripe->requestsTo('POST', '/v1/checkout/sessions')[0]['params'];
        $this->assertSame([['price' => 'price_m', 'quantity' => 5]], $params['line_items']);
    }

    // --- Item 3: voiding a dead subscription's open invoices ----------------

    private function invoiceList(array $ids): array
    {
        return [
            'object' => 'list',
            'url' => '/v1/invoices',
            'has_more' => false,
            'data' => array_map(fn ($id) => ['id' => $id, 'object' => 'invoice', 'status' => 'open'], $ids),
        ];
    }

    public function test_void_open_invoices_voids_each_open_invoice_of_the_subscription(): void
    {
        $this->stripe
            ->on('GET', '/v1/invoices', $this->invoiceList(['in_1', 'in_2']))
            ->on('POST', '/v1/invoices/in_1/void', ['id' => 'in_1', 'object' => 'invoice', 'status' => 'void'])
            ->on('POST', '/v1/invoices/in_2/void', ['id' => 'in_2', 'object' => 'invoice', 'status' => 'void']);

        $this->assertSame(2, $this->service()->voidOpenInvoices('sub_1'));

        $list = $this->stripe->requestsTo('GET', '/v1/invoices')[0]['params'];
        $this->assertSame('sub_1', $list['subscription']);
        $this->assertSame('open', $list['status']);
    }

    public function test_void_open_invoices_reports_a_failure_and_carries_on(): void
    {
        Exceptions::fake();
        $this->stripe
            ->on('GET', '/v1/invoices', $this->invoiceList(['in_1', 'in_2']))
            ->failOn('POST', '/v1/invoices/in_1/void', 400, 'This invoice can no longer be voided.')
            ->on('POST', '/v1/invoices/in_2/void', ['id' => 'in_2', 'object' => 'invoice', 'status' => 'void']);

        $this->assertSame(1, $this->service()->voidOpenInvoices('sub_1'));

        Exceptions::assertReported(
            fn (InvalidRequestException $e) => str_contains($e->getMessage(), 'can no longer be voided')
        );
    }

    public function test_void_open_invoices_never_throws_when_the_listing_fails(): void
    {
        Exceptions::fake();
        $this->stripe->failOn('GET', '/v1/invoices', 500, 'Stripe is down');

        $this->assertSame(0, $this->service()->voidOpenInvoices('sub_1'));

        Exceptions::assertReported(
            fn (UnknownApiErrorException $e) => str_contains($e->getMessage(), 'Stripe is down')
        );
    }

    // --- Item 12: re-subscribe after a late payment --------------------------

    private function cancelledSubscription(array $extra = []): array
    {
        return array_merge([
            'id' => 'sub_old',
            'customer' => 'cus_1',
            'status' => 'canceled',
            'metadata' => ['user_id' => '7'],
            'items' => ['data' => [[
                'quantity' => 1,
                'price' => ['id' => 'price_pro', 'recurring' => ['interval' => 'month', 'interval_count' => 1]],
            ]]],
        ], $extra);
    }

    private function invoiceWithPayment(string $intentStatus, ?string $paymentMethod, array $intentExtra = []): array
    {
        return [
            'id' => 'in_late',
            'object' => 'invoice',
            'payments' => ['object' => 'list', 'data' => [[
                'payment' => ['payment_intent' => array_merge([
                    'id' => 'pi_1',
                    'object' => 'payment_intent',
                    'status' => $intentStatus,
                    'payment_method' => $paymentMethod,
                ], $intentExtra)],
            ]]],
        ];
    }

    public function test_resubscribe_starts_the_same_price_one_period_after_the_payment_on_the_paying_card(): void
    {
        $paidAt = Carbon::parse('2026-01-31 10:00:00', 'UTC')->getTimestamp();
        $this->stripe
            ->on('GET', '/v1/invoices/in_late', $this->invoiceWithPayment('succeeded', 'pm_1'))
            ->on('GET', '/v1/payment_methods/pm_1', ['id' => 'pm_1', 'object' => 'payment_method', 'customer' => 'cus_1'])
            ->on('POST', '/v1/subscriptions', $this->subscription('sub_new'));

        $new = $this->service()->resubscribeAfterLatePayment($this->cancelledSubscription(), 'in_late', $paidAt);

        $this->assertSame('sub_new', $new['id']);
        $request = $this->stripe->requestsTo('POST', '/v1/subscriptions')[0];
        $params = $request['params'];
        $this->assertSame('cus_1', $params['customer']);
        $this->assertSame([['price' => 'price_pro', 'quantity' => 1]], $params['items']);
        $this->assertSame('none', $params['proration_behavior']);
        $this->assertSame('pm_1', $params['default_payment_method']);
        // Jan 31 + 1 month clamps to Feb 28: Stripe refuses an anchor past one period.
        $this->assertSame(Carbon::parse('2026-02-28 10:00:00', 'UTC')->getTimestamp(), $params['billing_cycle_anchor']);
        $this->assertSame(['user_id' => '7', 'late_payment_invoice' => 'in_late', 'resubscribed_from' => 'sub_old'], $params['metadata']);
        $this->assertArrayNotHasKey('trial_end', $params);
        $this->assertContains('Idempotency-Key: resubscribe_in_late', $request['headers']);
        $this->assertSame(['payments.data.payment.payment_intent'], $this->stripe->requestsTo('GET', '/v1/invoices/in_late')[0]['params']['expand']);
    }

    public function test_resubscribe_leaves_the_card_to_the_customer_default_when_the_paying_card_was_not_kept(): void
    {
        $this->stripe
            ->on('GET', '/v1/invoices/in_late', $this->invoiceWithPayment('succeeded', 'pm_1'))
            ->on('GET', '/v1/payment_methods/pm_1', ['id' => 'pm_1', 'object' => 'payment_method', 'customer' => null])
            ->on('POST', '/v1/subscriptions', $this->subscription('sub_new'));

        $this->service()->resubscribeAfterLatePayment($this->cancelledSubscription(), 'in_late', 1_794_000_000);

        $this->assertArrayNotHasKey('default_payment_method', $this->stripe->requestsTo('POST', '/v1/subscriptions')[0]['params']);
    }

    public function test_resubscribe_still_happens_when_the_card_lookup_fails(): void
    {
        Exceptions::fake();
        $this->stripe
            ->failOn('GET', '/v1/invoices/in_late', 500, 'Stripe is down')
            ->on('POST', '/v1/subscriptions', $this->subscription('sub_new'));

        $new = $this->service()->resubscribeAfterLatePayment($this->cancelledSubscription(), 'in_late', 1_794_000_000);

        $this->assertSame('sub_new', $new['id']);
    }

    public function test_resubscribe_throws_when_stripe_refuses_the_subscription(): void
    {
        $this->stripe
            ->on('GET', '/v1/invoices/in_late', $this->invoiceWithPayment('succeeded', null))
            ->failOn('POST', '/v1/subscriptions', 400, 'No such price');

        $this->expectException(InvalidRequestException::class);

        $this->service()->resubscribeAfterLatePayment($this->cancelledSubscription(), 'in_late', 1_794_000_000);
    }

    public function test_one_period_after_follows_the_price_interval(): void
    {
        $from = Carbon::parse('2024-02-29 08:00:00', 'UTC');

        $this->assertSame($from->copy()->addDays(3)->getTimestamp(), StripeService::onePeriodAfter($from->getTimestamp(), 'day', 3));
        $this->assertSame($from->copy()->addWeeks(2)->getTimestamp(), StripeService::onePeriodAfter($from->getTimestamp(), 'week', 2));
        $this->assertSame(Carbon::parse('2024-03-29 08:00:00', 'UTC')->getTimestamp(), StripeService::onePeriodAfter($from->getTimestamp(), 'month', 1));
        $this->assertSame(Carbon::parse('2025-02-28 08:00:00', 'UTC')->getTimestamp(), StripeService::onePeriodAfter($from->getTimestamp(), 'year', 1));
    }

    public function test_list_subscriptions_asks_for_every_status(): void
    {
        $this->stripe->on('GET', '/v1/subscriptions', [
            'object' => 'list', 'url' => '/v1/subscriptions', 'has_more' => false,
            'data' => [$this->subscription('sub_a'), $this->subscription('sub_b', ['status' => 'canceled'])],
        ]);

        $subscriptions = $this->service()->listSubscriptions('cus_1');

        $this->assertSame(['sub_a', 'sub_b'], array_column($subscriptions, 'id'));
        $params = $this->stripe->requestsTo('GET', '/v1/subscriptions')[0]['params'];
        $this->assertSame('cus_1', $params['customer']);
        $this->assertSame('all', $params['status']);
    }

    public function test_keep_card_flags_the_unpaid_invoice_so_the_paying_card_is_saved(): void
    {
        $this->stripe
            ->on('GET', '/v1/invoices', $this->invoiceList(['in_late']))
            ->on('GET', '/v1/invoices/in_late', $this->invoiceWithPayment('requires_payment_method', null))
            ->on('POST', '/v1/payment_intents/pi_1', ['id' => 'pi_1', 'object' => 'payment_intent']);

        $this->service()->keepCardOfUnpaidInvoices('sub_old');

        $this->assertSame('off_session', $this->stripe->requestsTo('POST', '/v1/payment_intents/pi_1')[0]['params']['setup_future_usage']);
        $list = $this->stripe->requestsTo('GET', '/v1/invoices')[0]['params'];
        $this->assertSame('sub_old', $list['subscription']);
        $this->assertSame('open', $list['status']);
    }

    public function test_keep_card_skips_an_intent_that_is_already_flagged_or_past_the_card_step(): void
    {
        $this->stripe
            ->on('GET', '/v1/invoices', $this->invoiceList(['in_a', 'in_b']))
            ->on('GET', '/v1/invoices/in_a', $this->invoiceWithPayment('requires_payment_method', null, ['setup_future_usage' => 'off_session']))
            ->on('GET', '/v1/invoices/in_b', $this->invoiceWithPayment('processing', null));

        $this->service()->keepCardOfUnpaidInvoices('sub_old');

        $this->assertSame([], $this->stripe->requestsTo('POST', '/v1/payment_intents/pi_1'));
    }

    public function test_keep_card_never_throws(): void
    {
        Exceptions::fake();
        $this->stripe->failOn('GET', '/v1/invoices', 500, 'Stripe is down');

        $this->service()->keepCardOfUnpaidInvoices('sub_old');

        Exceptions::assertReported(
            fn (UnknownApiErrorException $e) => str_contains($e->getMessage(), 'Stripe is down')
        );
    }

    // --- Item 7: immediate cancel is safe to repeat --------------------------

    public function test_immediate_cancel_of_an_already_cancelled_subscription_sends_no_cancel(): void
    {
        $this->stripe->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1', ['status' => 'canceled']));

        $result = $this->service()->cancelSubscription('sub_1', 'GDPR erasure', true);

        $this->assertSame('canceled', $result['status']);
        $this->assertSame([], $this->stripe->requestsTo('DELETE', '/v1/subscriptions/sub_1'));
    }

    public function test_immediate_cancel_cancels_a_live_subscription(): void
    {
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1'))
            ->on('DELETE', '/v1/subscriptions/sub_1', $this->subscription('sub_1', ['status' => 'canceled']));

        $this->assertSame('canceled', $this->service()->cancelSubscription('sub_1', null, true)['status']);
    }

    public function test_immediate_cancel_lost_to_a_concurrent_cancel_returns_the_cancelled_subscription(): void
    {
        // Two cancels at once (a double-submitted form, or the app's cancel racing
        // the portal webhook): both read the subscription live, the other cancels
        // first, Stripe refuses ours. Re-reading shows it cancelled: that is the
        // outcome we wanted, not an error.
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1'))
            ->failOn('DELETE', '/v1/subscriptions/sub_1', 400, 'A canceled subscription can only update its cancellation_details.')
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1', ['status' => 'canceled']));

        $result = $this->service()->cancelSubscription('sub_1', 'Too expensive', true, 'too_expensive');

        $this->assertSame('canceled', $result['status']);
        $this->assertCount(2, $this->stripe->requestsTo('GET', '/v1/subscriptions/sub_1'));
    }

    public function test_immediate_cancel_refused_for_another_reason_still_throws(): void
    {
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1'))
            ->failOn('DELETE', '/v1/subscriptions/sub_1', 400, 'Invalid cancellation_details[feedback].')
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription('sub_1'));

        $this->expectException(\Exception::class);
        $this->expectExceptionMessage('Invalid cancellation_details[feedback].');

        $this->service()->cancelSubscription('sub_1', null, true, 'too_expensive');
    }

    // --- The invoice behind a payment intent ----------------------------------

    public function test_invoice_of_payment_intent_asks_for_the_invoice_payment_and_returns_its_invoice(): void
    {
        $this->stripe->on('GET', '/v1/invoice_payments', [
            'object' => 'list',
            'url' => '/v1/invoice_payments',
            'has_more' => false,
            'data' => [[
                'id' => 'inpay_1',
                'object' => 'invoice_payment',
                'invoice' => ['id' => 'in_1', 'object' => 'invoice', 'status' => 'open', 'amount_due' => 7900],
            ]],
        ]);

        $invoice = $this->service()->invoiceOfPaymentIntent('pi_1');

        $this->assertSame('in_1', $invoice['id']);
        $this->assertSame(7900, $invoice['amount_due']);
        $params = $this->stripe->requestsTo('GET', '/v1/invoice_payments')[0]['params'];
        $this->assertSame(['type' => 'payment_intent', 'payment_intent' => 'pi_1'], $params['payment']);
        $this->assertSame(['data.invoice'], $params['expand']);
    }

    public function test_invoice_of_payment_intent_is_null_when_the_payment_was_not_for_an_invoice(): void
    {
        $this->stripe->on('GET', '/v1/invoice_payments', [
            'object' => 'list', 'url' => '/v1/invoice_payments', 'has_more' => false, 'data' => [],
        ]);

        $this->assertNull($this->service()->invoiceOfPaymentIntent('pi_1'));
    }

    public function test_invoice_of_payment_intent_throws_when_stripe_fails(): void
    {
        $this->stripe->failOn('GET', '/v1/invoice_payments', 500, 'Stripe is down');

        $this->expectException(\Exception::class);
        $this->service()->invoiceOfPaymentIntent('pi_1');
    }

    public function test_cancel_keeps_the_stripe_error_as_the_previous_exception(): void
    {
        $this->stripe->failOn('GET', '/v1/subscriptions/sub_gone', 404, 'No such subscription', 'resource_missing');

        try {
            $this->service()->cancelSubscription('sub_gone', null, true);
            $this->fail('Expected an exception');
        } catch (\Exception $e) {
            $this->assertInstanceOf(InvalidRequestException::class, $e->getPrevious());
            $this->assertSame(404, $e->getPrevious()->getHttpStatus());
        }
    }

    // --- Checkout: let businesses give their tax ID -------------------------

    /**
     * Stripe's "I'm purchasing as a business" checkbox (business name + tax
     * ID on the invoice) is tax_id_collection. With an existing customer
     * Stripe insists on customer_update[name]=auto so the business name can
     * be written back; address goes with it so Stripe can pick the tax ID
     * types for the customer's country.
     */
    public function test_checkout_session_lets_a_business_enter_its_tax_id(): void
    {
        $this->stripe
            ->on('GET', '/v1/customers/cus_1', ['id' => 'cus_1', 'object' => 'customer'])
            ->on('POST', '/v1/checkout/sessions', ['id' => 'cs_1', 'object' => 'checkout.session', 'url' => 'https://checkout.stripe.com/c/cs_1']);

        $user = new User(['email' => 'biz@example.com', 'stripe_customer_id' => 'cus_1']);
        $user->id = 7;

        $this->service()->createCheckoutSession($user, 'price_1');

        $params = $this->stripe->requestsTo('POST', '/v1/checkout/sessions')[0]['params'];
        // Stripe's SDK encodes booleans as strings on the wire.
        $this->assertSame(['enabled' => 'true'], $params['tax_id_collection']);
        $this->assertSame(['name' => 'auto', 'address' => 'auto'], $params['customer_update']);
        $this->assertSame('cus_1', $params['customer']);
    }

    public function test_naming_the_customer_puts_the_business_on_its_stripe_invoices(): void
    {
        $this->stripe
            ->on('GET', '/v1/customers/cus_1', ['id' => 'cus_1', 'object' => 'customer'])
            ->on('POST', '/v1/customers/cus_1', ['id' => 'cus_1', 'object' => 'customer', 'name' => 'Acme Ltd']);
        $user = new User(['email' => 'biz@example.com', 'stripe_customer_id' => 'cus_1']);
        $user->id = 7;

        $this->service()->nameCustomer($user, 'Acme Ltd');

        $this->assertSame([['name' => 'Acme Ltd']], array_column($this->stripe->requestsTo('POST', '/v1/customers/cus_1'), 'params'));
    }
}
