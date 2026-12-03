<?php

namespace App\Models;

use App\Support\ChannelPricing;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Plan extends Model
{
    protected $fillable = [
        'name',
        'display_name',
        'description',
        'price',
        'currency',
        'billing_cycle',
        'features',
        'is_active',
        'max_channels',
        'max_offers',
        'max_posts_per_month',
        'stripe_price_id',
        'stripe_price_id_yearly',
        'legacy_prices',
    ];

    protected $casts = [
        'features' => 'array',
        'is_active' => 'boolean',
        'price' => 'decimal:2',
        'max_channels' => 'integer',
        'max_offers' => 'integer',
        'max_posts_per_month' => 'integer',
        'legacy_prices' => 'array',
    ];

    /** The per-channel tier table rides along on /api/plans (null for a flat plan). */
    protected $appends = ['channel_tiers'];

    /**
     * Whether this plan permits unlimited offers (null limit = unlimited).
     */
    public function hasUnlimitedOffers(): bool
    {
        return $this->max_offers === null;
    }

    /**
     * The users that belong to the plan.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_plans')
                    ->withPivot(['stripe_subscription_id', 'stripe_price_id', 'quantity', 'status', 'starts_at', 'expires_at', 'cancelled_at'])
                    ->withTimestamps();
    }

    /**
     * Scope a query to only include active plans.
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public const FREE_PLAN = 'free';
    public static function getDefaultPlan()
    {
        return config('services.stripe.default_plan', 'starter');
    }

    // --- Per-channel pricing (config/pricing.php) ---------------------------

    /**
     * The plan a Stripe price belongs to: its monthly or yearly tiered price,
     * or one of the flat prices it was sold at before (legacy_prices), which
     * is how a grandfathered subscriber's renewals still find their plan.
     */
    public static function findByStripePriceId(?string $priceId): ?self
    {
        if (! $priceId) {
            return null;
        }

        $plan = static::where('stripe_price_id', $priceId)
            ->orWhere('stripe_price_id_yearly', $priceId)
            ->first();

        // A handful of rows: scanning the JSON here beats a per-driver JSON query.
        return $plan ?? static::whereNotNull('legacy_prices')->get()
            ->first(fn (self $p) => array_key_exists($priceId, $p->legacy_prices ?? []));
    }

    /** Sold per connected channel (graduated tiers) rather than at one flat price. */
    public function isPerChannel(): bool
    {
        return ChannelPricing::isPerChannel($this->name);
    }

    /** The graduated tier table, by interval; null for a flat plan. */
    protected function channelTiers(): Attribute
    {
        return Attribute::get(fn () => $this->isPerChannel() ? config("pricing.tiers.{$this->name}") : null)->shouldCache();
    }

    /** `month` or `year` for one of this plan's current prices; null for a legacy or foreign id. */
    public function intervalOf(?string $priceId): ?string
    {
        return match (true) {
            $priceId === null => null,
            $priceId === $this->stripe_price_id => ChannelPricing::MONTH,
            $priceId === $this->stripe_price_id_yearly => ChannelPricing::YEAR,
            default => null,
        };
    }

    /** The current price id for `month` or `year`. */
    public function priceIdFor(string $interval): ?string
    {
        return $interval === ChannelPricing::YEAR ? $this->stripe_price_id_yearly : $this->stripe_price_id;
    }

    /**
     * Whether a new subscription may start on this price: the plan is on sale
     * and the id is one of its current prices. A legacy flat id is never sold
     * again, whoever asks.
     */
    public function sellsPrice(?string $priceId): bool
    {
        return $this->is_active && $priceId !== null && $this->intervalOf($priceId) !== null;
    }

    /** What a grandfathered subscriber on a legacy flat price pays per month, or null. */
    public function legacyAmountFor(?string $priceId): ?float
    {
        $amount = $priceId ? ($this->legacy_prices[$priceId] ?? null) : null;

        return $amount === null ? null : (float) $amount;
    }
}
