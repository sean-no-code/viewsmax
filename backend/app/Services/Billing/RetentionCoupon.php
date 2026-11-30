<?php

namespace App\Services\Billing;

use Carbon\Carbon;
use RuntimeException;
use Stripe\Coupon;
use Stripe\Exception\ApiErrorException;
use Stripe\Exception\InvalidRequestException;
use Stripe\Stripe;
use Stripe\Subscription;

/**
 * Puts the RetentionOffer discount on a Stripe subscription. The coupon is
 * RetentionOffer::couponId(): one made in the dashboard
 * (STRIPE_RETENTION_COUPON_ID), or else created the first time it is needed
 * (same id in test and live mode), so nothing has to be set up in the dashboard.
 */
class RetentionCoupon
{
    public function __construct()
    {
        Stripe::setApiKey(config('services.stripe.secret'));
    }

    /**
     * Apply the coupon to the subscription's next RetentionOffer::MONTHS
     * invoices. Refuses a subscription that already carries a discount (the
     * offer must not stack with one Stripe or support gave by hand).
     *
     * @return array{ends_at: Carbon|null} when Stripe says the discount ends
     *
     * @throws RuntimeException when the subscription is already discounted
     * @throws ApiErrorException
     */
    public function apply(string $subscriptionId): array
    {
        $subscription = Subscription::retrieve(['id' => $subscriptionId, 'expand' => ['discounts']]);
        if (count($subscription->discounts ?? []) > 0) {
            throw new RuntimeException('Subscription already has a discount');
        }

        $this->ensureCouponExists();

        $updated = Subscription::update($subscriptionId, [
            'discounts' => [['coupon' => RetentionOffer::couponId()]],
            'expand' => ['discounts'],
        ]);

        $end = $updated->discounts[0]->end ?? null;

        return ['ends_at' => $end ? Carbon::createFromTimestamp($end) : null];
    }

    /** Create the coupon unless it is there already; a concurrent create is fine. */
    private function ensureCouponExists(): void
    {
        try {
            Coupon::retrieve(RetentionOffer::couponId());

            return;
        } catch (InvalidRequestException $e) {
            if ($e->getHttpStatus() !== 404) {
                throw $e;
            }
        }

        try {
            Coupon::create([
                'id' => RetentionOffer::couponId(),
                'name' => sprintf('%d%% off for %d months (stayed instead of cancelling)', RetentionOffer::PERCENT_OFF, RetentionOffer::MONTHS),
                'percent_off' => RetentionOffer::PERCENT_OFF,
                'duration' => 'repeating',
                'duration_in_months' => RetentionOffer::MONTHS,
            ]);
        } catch (InvalidRequestException $e) {
            if ($e->getStripeCode() !== 'resource_already_exists') {
                throw $e;
            }
        }
    }
}
