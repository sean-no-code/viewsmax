// The plans on sale, baked in at build time: scripts/fetch-plans.ts saves
// GET /api/public/plans to src/generated/plans.json (gitignored) before
// `vite build`, so the landing page, the agent FAQ and the prerendered HTML show
// the same prices as /pricing.md and /llms.txt (lib/pricing-page.ts). Empty
// when the file isn't there (tests, or `npm run dev` with the API down) —
// callers then leave the price out rather than guess one.
import { formatPrice, lowestPaidPrice, type PublicPlan } from "./pricing-page";

const baked = import.meta.glob<PublicPlan[]>("../generated/plans.json", { eager: true, import: "default" });

export const PUBLIC_PLANS: PublicPlan[] = Object.values(baked)[0] ?? [];

/** The plan named `name` ("starter"), if it's on sale. */
export const publicPlan = (name: string, plans: PublicPlan[] = PUBLIC_PLANS) =>
  plans.find((p) => p.name === name.toLowerCase());

/** "$39" for the plan named `name`, or null when it isn't known. */
export function publicPlanPrice(name: string, plans: PublicPlan[] = PUBLIC_PLANS): string | null {
  const plan = publicPlan(name, plans);
  return plan ? formatPrice(plan.price, plan.currency) : null;
}

/** "$19", the cheapest paid plan, or null when the plans aren't known. */
export const startingPrice = (plans: PublicPlan[] = PUBLIC_PLANS) => lowestPaidPrice(plans);
