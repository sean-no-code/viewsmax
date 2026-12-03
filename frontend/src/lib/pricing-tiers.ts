// Per-channel pricing: the one calculator the billing page, onboarding checkout,
// Connections notice and the public /pricing page all price from.
//
// A plan is billed per connected channel on graduated tiers (Stripe
// billing_scheme=tiered, tiers_mode=graduated): the first channel at one rate,
// channels 2–10 at a lower one, and so on. Yearly is ten times monthly, so two
// months come free. pricing-tiers.json is a copy of the backend's
// config/pricing.php — needed at build time because /pricing is prerendered
// with no API — and a PHPUnit test (ChannelPricingTest) keeps the two equal.
// At runtime a plan from /api/plans carries the same table as `channel_tiers`;
// tiersOf() prefers it, so a backend price change shows without a deploy here.
import TIERS from "./pricing-tiers.json";
import type { PlanTier } from "@/lib/api-service";

export type Interval = "month" | "year";
/** One graduated band: every channel up to `up_to` (null = no cap) costs `unit_amount` cents. */
export interface TierBand {
  up_to: number | null;
  unit_amount: number;
}
export type ChannelTiers = Record<Interval, TierBand[]>;
export type PricingPlanName = "starter" | "creator" | "agency";

export const PRICING_TIERS = TIERS as Record<PricingPlanName, ChannelTiers>;
export const INTERVALS: Interval[] = ["month", "year"];
/** Yearly = 10 × monthly. */
export const YEARLY_MONTHS_FREE = 2;
/** A subscription always bills at least one channel. */
export const MIN_CHANNELS = 1;
/** The /pricing stepper's range. */
export const MAX_CHANNELS = 100;

/** The three plans on sale, cheapest first, as the marketing pages present them. */
export const PRICING_PLANS: { name: PricingPlanName; display: string; blurb: string; popular: boolean }[] = [
  { name: "starter", display: "Starter", blurb: "Launch your first offer.", popular: false },
  { name: "creator", display: "Creator", blurb: "For brands that sell.", popular: true },
  { name: "agency", display: "Agency", blurb: "For teams & agencies.", popular: false },
];

type PlanLike = Pick<PlanTier, "name"> & Partial<Pick<PlanTier, "channel_tiers">>;

const planName = (plan: PlanLike | string | null | undefined): string | null =>
  (typeof plan === "string" ? plan : plan?.name)?.toLowerCase() ?? null;

/**
 * The tier table for a plan and interval: the API's `channel_tiers` when the
 * plan carries one, else the bundled copy; null for a plan that is not sold
 * per channel (the retired Pro, a legacy row).
 */
export function tiersOf(plan: PlanLike | string | null | undefined, interval: Interval): TierBand[] | null {
  const fromApi = typeof plan === "object" ? plan?.channel_tiers?.[interval] : undefined;
  if (fromApi?.length) return fromApi;
  const name = planName(plan);
  return (name && PRICING_TIERS[name as PricingPlanName]?.[interval]) || null;
}

export const isPerChannelPlan = (plan: PlanLike | string | null | undefined): boolean => tiersOf(plan, "month") !== null;

/** Graduated total in cents for `quantity` channels (never fewer than MIN_CHANNELS). */
export function amountCents(bands: TierBand[], quantity: number): number {
  let remaining = Math.max(MIN_CHANNELS, Math.floor(quantity));
  let total = 0;
  let floor = 0;
  for (const band of bands) {
    if (remaining <= 0) break;
    const size = band.up_to === null ? remaining : Math.max(0, Math.min(remaining, band.up_to - floor));
    total += size * band.unit_amount;
    remaining -= size;
    if (band.up_to !== null) floor = band.up_to;
  }
  return total;
}

/** What `channels` channels cost on a plan per interval, in dollars; null when the plan is not per channel. */
export function channelPrice(plan: PlanLike | string | null | undefined, interval: Interval, channels: number): number | null {
  const bands = tiersOf(plan, interval);
  return bands ? amountCents(bands, channels) / 100 : null;
}

/** What one more channel adds on top of `channels` channels, in dollars. */
export function nextChannelDelta(plan: PlanLike | string | null | undefined, interval: Interval, channels: number): number | null {
  const bands = tiersOf(plan, interval);
  if (!bands) return null;
  const now = Math.max(MIN_CHANNELS, channels);
  return (amountCents(bands, now + 1) - amountCents(bands, now)) / 100;
}

/** The first channel's monthly rate — the "from $7/mo" headline. */
export function perChannelFrom(plan: PlanLike | string | null | undefined): number | null {
  const bands = tiersOf(plan, "month");
  return bands ? bands[0].unit_amount / 100 : null;
}

/** "$29.50", "$7" — whole dollars drop the cents. */
export function money(amount: number, currency = "USD"): string {
  const whole = Number.isInteger(Math.round(amount * 100) / 100) && Number.isInteger(amount);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** "/mo" or "/yr". */
export const intervalSuffix = (interval: Interval): string => (interval === "year" ? "/yr" : "/mo");

/** Which interval a Stripe price id is: the plan's monthly or yearly tiered price; null for a legacy flat id or an unknown one. */
export function intervalOfPrice(plan: Pick<PlanTier, "stripe_price_id" | "stripe_price_id_yearly"> | null | undefined, priceId: string | null | undefined): Interval | null {
  if (!plan || !priceId) return null;
  if (priceId === plan.stripe_price_id) return "month";
  if (priceId === plan.stripe_price_id_yearly) return "year";
  return null;
}

/** The plan's price id for an interval. */
export const priceIdFor = (plan: Pick<PlanTier, "stripe_price_id" | "stripe_price_id_yearly">, interval: Interval): string | null =>
  (interval === "year" ? plan.stripe_price_id_yearly : plan.stripe_price_id) ?? null;

/** Whether a price id is one of this plan's grandfathered flat prices. */
export const isLegacyPrice = (plan: Pick<PlanTier, "legacy_prices"> | null | undefined, priceId: string | null | undefined): boolean =>
  !!priceId && !!plan?.legacy_prices && priceId in plan.legacy_prices;

/** The flat amount a grandfathered price id bills, in dollars. */
export const legacyAmountFor = (plan: Pick<PlanTier, "legacy_prices"> | null | undefined, priceId: string | null | undefined): number | null =>
  priceId && plan?.legacy_prices && priceId in plan.legacy_prices ? Number(plan.legacy_prices[priceId]) : null;

/** One line describing a plan's rates: "First channel $7, then $2.50 each". */
export function rateLine(plan: PlanLike | string | null | undefined, interval: Interval): string | null {
  const bands = tiersOf(plan, interval);
  if (!bands) return null;
  const sfx = intervalSuffix(interval);
  return `First channel ${money(bands[0].unit_amount / 100)}${sfx}, then from ${money(bands[1].unit_amount / 100)}${sfx} each`;
}
