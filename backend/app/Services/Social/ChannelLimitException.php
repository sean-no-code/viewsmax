<?php

namespace App\Services\Social;

/**
 * Connecting this account would take the user past their plan's channel
 * limit (App\Support\ChannelAllowance). The message names the limit and
 * says how to get more: switch to per-channel pricing.
 */
class ChannelLimitException extends SocialConnectException {}
