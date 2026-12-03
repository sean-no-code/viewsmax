<?php

namespace App\Services\Billing;

use RuntimeException;

/** Stripe refused to move a subscription's channel quantity (ChannelBilling::sync). */
class ChannelBillingException extends RuntimeException {}
