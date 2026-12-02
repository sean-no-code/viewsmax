// /pricing.md and the pricing lines of /llms.txt and /llms-full.txt, built
// from the plans the backend sells (GET /api/public/plans) instead of prices
// typed into each file. scripts/fetch-plans.ts saves those plans before the
// build, scripts/prerender-pricing.ts writes the files after it, and the
// landing page reads the same data (lib/public-plans.ts), so every place shows
// the same price. Pure functions of the plans they're given, so plain tsx can
// load this too.

/** A plan on sale, as GET /api/public/plans returns it. NULL limit = unlimited. */
export interface PublicPlan {
  name: string;
  display_name: string;
  description: string | null;
  price: number;
  currency: string;
  billing_cycle: string | null;
  max_channels: number | null;
  max_offers: number | null;
  max_posts_per_month: number | null;
}

/** The tier the landing page and pricing.md mark as most popular. */
export const POPULAR_PLAN = "creator";

const CYCLE_SUFFIX: Record<string, string> = { monthly: "/mo", yearly: "/yr" };
const CYCLE_WORD: Record<string, string> = { monthly: "per month", yearly: "per year" };

/** $29, $19.50: whole prices stay whole. */
export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
  }).format(price);
}

const paidPlans = (plans: PublicPlan[]) => plans.filter((p) => p.price > 0);

/** "$19", the cheapest paid plan's price, or null when there are no plans. */
export function lowestPaidPrice(plans: PublicPlan[]): string | null {
  const [cheapest] = [...paidPlans(plans)].sort((a, b) => a.price - b.price);
  return cheapest ? formatPrice(cheapest.price, cheapest.currency) : null;
}

/** "free to start; Starter $19, Creator $39, Agency $79 per month" — the llms.txt line. */
export function pricingSummary(plans: PublicPlan[]): string {
  const paid = paidPlans(plans);
  const cycle = CYCLE_WORD[paid[0]?.billing_cycle ?? ""] ?? "";
  const list = paid.map((p) => `${p.display_name} ${formatPrice(p.price, p.currency)}`).join(", ");
  return `free to start; ${list} ${cycle}`.trim();
}

// 0 means the plan doesn't include it (the free plan), NULL means unlimited.
const limit = (n: number | null) => (n === null ? "Unlimited" : n === 0 ? "—" : String(n));

function row(p: PublicPlan): string {
  const name = p.name === POPULAR_PLAN ? `${p.display_name} (most popular)` : p.display_name;
  const price = formatPrice(p.price, p.currency) + (p.price > 0 ? (CYCLE_SUFFIX[p.billing_cycle ?? ""] ?? "") : "");
  return `| ${name} | ${price} | ${limit(p.max_channels)} | ${limit(p.max_offers)} | ${limit(p.max_posts_per_month)} |`;
}

export function buildPricingMarkdown(plans: PublicPlan[]): string {
  if (plans.length === 0) throw new Error("No plans to build pricing.md from.");
  const paid = paidPlans(plans);
  const cycle = paid[0]?.billing_cycle ?? "monthly";
  const currency = paid[0]?.currency ?? "USD";

  return `# ViewsMax Pricing

Free to start (no card required). Paid plans are billed ${cycle}, in ${currency}.
Sign up at https://viewsmax.com/auth — plan checkout at https://viewsmax.com/checkout.

| Plan | Price | Channels | Offers | Posts / month |
|---|---|---|---|---|
${plans.map(row).join("\n")}

${paid.map((p) => `- **${p.display_name}** — ${p.description ?? ""}`.trimEnd()).join("\n")}

Every paid plan includes:

- Post and schedule to YouTube, TikTok, Instagram, X, LinkedIn, Facebook, Threads and Bluesky
- Multiple accounts per platform, grouped into brands
- Tracked links with click, conversion and revenue attribution
- Outlier research on YouTube, TikTok and Instagram, with AI breakdowns
- Boosts: auto-repost and auto-promo when a post takes off (X)
- MCP server and API keys for Claude, ChatGPT and other agents (see https://viewsmax.com/ai.md)
- Comment chains, X threads and custom thumbnails
- Beehiiv newsletter reach tracking
- Human support

The offer limit is enforced per account; channel and post limits are shown on
each plan. Current plans and prices: https://api.viewsmax.com/api/public/plans
`;
}

/** Fills {{pricing.summary}} and {{pricing.md}} in public/llms.txt and public/llms-full.txt. */
export function fillPricingPlaceholders(text: string, plans: PublicPlan[]): string {
  return text
    .replace(/\{\{pricing\.summary\}\}/g, () => pricingSummary(plans))
    .replace(/\{\{pricing\.md\}\}/g, () => buildPricingMarkdown(plans).trimEnd());
}
