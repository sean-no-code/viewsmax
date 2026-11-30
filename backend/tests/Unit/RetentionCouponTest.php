<?php

namespace Tests\Unit;

use App\Services\Billing\RetentionCoupon;
use App\Services\Billing\RetentionOffer;
use RuntimeException;
use Tests\Support\FakeStripeClient;
use Tests\TestCase;

/** What RetentionCoupon sends to Stripe, with the HTTP transport faked. */
class RetentionCouponTest extends TestCase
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

    private function subscription(array $discounts = []): array
    {
        return ['id' => 'sub_1', 'object' => 'subscription', 'status' => 'active', 'discounts' => $discounts];
    }

    private function discount(): array
    {
        return ['id' => 'di_1', 'object' => 'discount', 'end' => 1_800_000_000, 'coupon' => ['id' => RetentionOffer::COUPON_ID, 'object' => 'coupon']];
    }

    public function test_creates_the_coupon_on_first_use_then_applies_it(): void
    {
        $coupon = '/v1/coupons/'.RetentionOffer::COUPON_ID;
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription())
            ->failOn('GET', $coupon, 404, 'No such coupon', 'resource_missing')
            ->on('POST', '/v1/coupons', ['id' => RetentionOffer::COUPON_ID, 'object' => 'coupon'])
            ->on('POST', '/v1/subscriptions/sub_1', $this->subscription([$this->discount()]));

        $result = (new RetentionCoupon)->apply('sub_1');

        $this->assertSame(1_800_000_000, $result['ends_at']->getTimestamp());

        $created = $this->stripe->requestsTo('POST', '/v1/coupons')[0]['params'];
        $this->assertSame(RetentionOffer::COUPON_ID, $created['id']);
        $this->assertSame(35, $created['percent_off']);
        $this->assertSame('repeating', $created['duration']);
        $this->assertSame(3, $created['duration_in_months']);

        $update = $this->stripe->requestsTo('POST', '/v1/subscriptions/sub_1')[0]['params'];
        $this->assertSame([['coupon' => RetentionOffer::COUPON_ID]], $update['discounts']);
    }

    public function test_reuses_an_existing_coupon(): void
    {
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription())
            ->on('GET', '/v1/coupons/'.RetentionOffer::COUPON_ID, ['id' => RetentionOffer::COUPON_ID, 'object' => 'coupon'])
            ->on('POST', '/v1/subscriptions/sub_1', $this->subscription([$this->discount()]));

        (new RetentionCoupon)->apply('sub_1');

        $this->assertCount(0, $this->stripe->requestsTo('POST', '/v1/coupons'));
        $this->assertCount(1, $this->stripe->requestsTo('POST', '/v1/subscriptions/sub_1'));
    }

    public function test_uses_the_coupon_named_in_config_as_it_is(): void
    {
        // A coupon made in the Stripe dashboard (STRIPE_RETENTION_COUPON_ID):
        // applied by that id, never created or altered here.
        config(['services.stripe.retention_coupon_id' => 'SAVE35']);
        $this->stripe
            ->on('GET', '/v1/subscriptions/sub_1', $this->subscription())
            ->on('GET', '/v1/coupons/SAVE35', ['id' => 'SAVE35', 'object' => 'coupon'])
            ->on('POST', '/v1/subscriptions/sub_1', $this->subscription([$this->discount()]));

        (new RetentionCoupon)->apply('sub_1');

        $this->assertCount(0, $this->stripe->requestsTo('POST', '/v1/coupons'));
        $update = $this->stripe->requestsTo('POST', '/v1/subscriptions/sub_1')[0]['params'];
        $this->assertSame([['coupon' => 'SAVE35']], $update['discounts']);
    }

    public function test_refuses_a_subscription_that_already_has_a_discount(): void
    {
        $this->stripe->on('GET', '/v1/subscriptions/sub_1', $this->subscription([$this->discount()]));

        $this->expectException(RuntimeException::class);
        try {
            (new RetentionCoupon)->apply('sub_1');
        } finally {
            $this->assertCount(0, $this->stripe->requestsTo('POST', '/v1/subscriptions/sub_1'));
        }
    }
}
