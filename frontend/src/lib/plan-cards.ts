// What each plan card lists, for the public /pricing page and the in-app
// Billing page alike: one table, so the two can't drift. A card shows every
// feature its plan has; the ones the plan below does not have come first,
// marked with a plus instead of a tick.
import type { TFunction } from "i18next";
import { PRICING_PLANS, type PricingPlanName } from "@/lib/pricing-tiers";

export interface CardFeature {
  label: string;
  /** Not in the plan below: shown with a plus, ahead of the rest. */
  added: boolean;
}

const EVERY_PLAN: PricingPlanName[] = PRICING_PLANS.map((p) => p.name);

/** English, for the prerendered /pricing page: every t() default as written. */
const english = ((_key: string, fallback: string) => fallback) as unknown as TFunction;

// Each label is a literal t() call so the string extractor finds it.
const ROWS: { label: (t: TFunction) => string; plans: PricingPlanName[] }[] = [
  { label: (t) => t("billing.cards.starterPosts", "400 posts/mo"), plans: ["starter"] },
  { label: (t) => t("billing.limits.unlimitedPosts", "Unlimited posts"), plans: ["creator", "agency"] },
  { label: (t) => t("billing.includes.analytics", "Advanced Analytics"), plans: ["creator", "agency"] },
  { label: (t) => t("billing.cards.offers", "Offers, tracked links & revenue attribution"), plans: ["agency"] },
  { label: (t) => t("billing.cards.everyPlatform", "Every platform, multiple accounts"), plans: EVERY_PLAN },
  { label: (t) => t("billing.cards.scheduling", "Scheduling, calendar & drafts"), plans: EVERY_PLAN },
  { label: (t) => t("billing.cards.commentChains", "Comment chains, X threads & custom thumbnails"), plans: EVERY_PLAN },
  { label: (t) => t("billing.includes.boosts", "Boosts: auto-repost & auto-promo"), plans: EVERY_PLAN },
  { label: (t) => t("billing.includes.outliers", "Outlier research with AI breakdowns"), plans: EVERY_PLAN },
  { label: (t) => t("billing.includes.mcp", "MCP server & API for AI agents"), plans: EVERY_PLAN },
  { label: (t) => t("billing.cards.brands", "Brands: one-click posting to account groups"), plans: EVERY_PLAN },
  { label: (t) => t("billing.includes.beehiiv", "Beehiiv reach tracking"), plans: EVERY_PLAN },
  { label: (t) => t("billing.includes.humanSupport", "Human support"), plans: EVERY_PLAN },
];

/**
 * The feature list for a plan's card, in the UI language (English without `t`):
 * what it adds over the plan below, then everything else it has. Null for a
 * plan that is not one of the three on sale.
 */
export function cardFeatures(planName: string | null | undefined, t: TFunction = english): CardFeature[] | null {
  const plan = planName?.toLowerCase() as PricingPlanName;
  const at = EVERY_PLAN.indexOf(plan);
  if (at < 0) return null;
  const below = EVERY_PLAN[at - 1];
  const features = ROWS.filter((row) => row.plans.includes(plan)).map((row) => ({
    label: row.label(t),
    added: below !== undefined && !row.plans.includes(below),
  }));
  return [...features.filter((f) => f.added), ...features.filter((f) => !f.added)];
}
