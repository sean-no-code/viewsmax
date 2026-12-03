// Copy for the public /pricing page (English only; the localized homepages link
// here). Kept apart from src/pages/landing/copy/en.json, whose shape is a
// five-language contract. The numbers come from src/lib/pricing-tiers.ts.
import { PRICING_PLANS, perChannelFrom, type PricingPlanName } from "@/lib/pricing-tiers";

export const PRICING_PATH = "/pricing";

export const PRICING_SEO = {
  title: "Pricing — pay per channel, from $4/month | ViewsMax",
  description:
    "ViewsMax plans are priced per connected social channel: Starter from $4, Creator from $7, Agency from $10 per channel a month, with volume discounts and two months free on yearly. 7-day free trial.",
  keywords:
    "viewsmax pricing, social media scheduler pricing, per channel pricing, buffer alternative pricing, social media management plans",
};

export const PRICING_HERO = {
  eyebrow: "Pricing",
  title: "Simple per-channel pricing",
  sub: "Every plan is priced per connected channel, monthly or yearly. Start with one, add more as you grow — the price per channel drops as you do.",
  trial: "7-day free trial · nothing charged today",
  channelsLabel: "How many channels will you connect?",
  monthly: "Monthly",
  yearly: "Yearly · 2 months free",
  popular: "POPULAR",
  cta: "Start free trial",
  forChannels: (n: number) => `for ${n} ${n === 1 ? "channel" : "channels"}`,
};

export const CHANNEL_NOTE = {
  title: "What counts as a channel?",
  body:
    "A channel is one connected social account: a YouTube channel, a TikTok account, an Instagram account, an X profile, a LinkedIn page, a Facebook Page, a Threads account, a Bluesky account, a Pinterest account or a Telegram channel. Connect three Facebook Pages and that is three channels. Your bill follows the channels you have connected — connect one and it is added, prorated; disconnect one and it comes off.",
};

export const AT_A_GLANCE = {
  title: "Price at a glance",
  sub: "Totals per plan at common channel counts. Each band is charged at its own rate, so the per-channel price falls as you add channels.",
  counts: [1, 3, 5, 10, 25, 50],
  channelsHeader: "Channels",
};

export const COMPARE = {
  eyebrow: "Compare plans",
  title: "Everything in every plan, side by side",
  sub: "All three plans publish to every platform, research outliers and talk to AI agents. Creator adds analytics; Agency adds monetization.",
};

/** A comparison cell: included, not included, or a specific value. */
export type FeatureCell = boolean | string;
export interface FeatureRow {
  label: string;
  cells: Record<PricingPlanName, FeatureCell>;
}
export interface FeatureSection {
  title: string;
  rows: FeatureRow[];
}

const all = (value: FeatureCell = true): Record<PricingPlanName, FeatureCell> => ({ starter: value, creator: value, agency: value });

export const FEATURE_SECTIONS: FeatureSection[] = [
  {
    title: "Publishing",
    rows: [
      { label: "Channels", cells: all("Pay per channel") },
      { label: "Posts per month", cells: { starter: "400", creator: "Unlimited", agency: "Unlimited" } },
      { label: "Platforms: YouTube, TikTok, Instagram, X, LinkedIn, Facebook, Threads, Bluesky, Pinterest, Telegram", cells: all() },
      { label: "Multiple accounts per platform · scheduling & calendar · drafts", cells: all() },
      { label: "Comment chains & X threads · custom thumbnails", cells: all() },
      { label: "Boosts: auto-repost & auto-promo", cells: all() },
    ],
  },
  {
    title: "Research",
    rows: [{ label: "Outlier search (YouTube, TikTok, Instagram) · AI breakdowns · saved library", cells: all() }],
  },
  {
    title: "Analytics",
    rows: [{ label: "Channel & post analytics", cells: { starter: false, creator: true, agency: true } }],
  },
  {
    title: "Monetization",
    rows: [{ label: "Offers, tracked links, click/conversion/revenue attribution · Beehiiv reach", cells: { starter: false, creator: false, agency: true } }],
  },
  {
    title: "AI agents",
    rows: [{ label: "MCP server & API keys (Claude, ChatGPT, Cursor…)", cells: all() }],
  },
  {
    title: "Brands",
    rows: [{ label: "Account groups, one-click posting to a brand", cells: all() }],
  },
  {
    title: "Support",
    rows: [{ label: "Human support", cells: all() }],
  },
  {
    title: "Billing",
    rows: [{ label: "Monthly or yearly (2 months free) · prorated changes · cancel anytime · 7-day trial", cells: all() }],
  },
];

/** The short bullets under each plan card: what sets the tier apart, then what every tier has. */
export const CARD_FEATURES: Record<PricingPlanName, string[]> = {
  starter: ["400 posts/mo", "Every platform, multiple accounts", "Outlier research with AI breakdowns", "MCP server & API for AI agents"],
  creator: ["Unlimited posts", "Channel & post analytics", "Everything in Starter", "Human support"],
  agency: ["Unlimited posts", "Channel & post analytics", "Offers, tracked links & revenue attribution", "Everything in Creator"],
};

export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ: FaqItem[] = [
  {
    q: "What counts as a channel?",
    a: "One connected social account: a YouTube channel, a TikTok account, an Instagram account, an X profile, a LinkedIn page, a Facebook Page, a Threads, Bluesky or Pinterest account, or a Telegram channel. Each one you connect is a channel on your plan.",
  },
  {
    q: "What happens when I connect or disconnect a channel?",
    a: "Your plan bills the channels you have connected. Connect one and it is added to your subscription straight away, prorated for the rest of the billing period. Disconnect one and it comes off the same way. You see the price before you connect.",
  },
  {
    q: "Monthly or yearly?",
    a: "Yearly is ten times the monthly price, so you get two months free. You can switch between monthly and yearly from Billing at any time; Stripe prorates the change.",
  },
  {
    q: "How does volume pricing work?",
    a: "Rates are graduated. Your first channel is charged at the first-channel rate, channels 2–10 at a lower rate, channels 11–50 lower again, and every channel beyond 50 at the lowest rate. On Creator that is $7 for the first channel, then $2.50 each up to ten, $1.75 each up to fifty, and $0.40 each after that — 10 channels cost $29.50 a month, 50 cost $99.50.",
  },
  {
    q: "How does the free trial work?",
    a: "Every plan starts with a 7-day free trial. You add a card at signup but nothing is charged until the trial ends; cancel before then and you pay nothing. There is no free plan.",
  },
  {
    q: "I'm an existing customer. What do I pay?",
    a: "Your current plan and price stay exactly as they are until you choose to change plan. The Billing page shows your plan at the price you pay today next to the per-channel plans, and you can switch whenever per-channel pricing works out better for you.",
  },
  {
    q: "Which payment methods do you accept?",
    a: "Credit and debit cards and the wallets Stripe supports in your country (Apple Pay, Google Pay, Link). Invoices are emailed after each payment and available from Billing.",
  },
  {
    q: "Can I cancel?",
    a: "Yes, any time from Settings → Billing, in one click. A paid subscription runs to the end of the period you have paid for; a trial ends immediately.",
  },
];

export const PRICING_CTA = {
  title: ["Start with one channel.", "Grow from there."],
  body: "Connect a channel, post this week, and only pay for what you connect.",
  cta: "Start free trial",
};

/** The plans in card order with their display copy (from pricing-tiers.ts). */
export const PLANS = PRICING_PLANS;

/**
 * Structured data for /pricing: the three offers at their first-channel rate
 * and the FAQ. Baked into dist/pricing/index.html by scripts/prerender-seo.ts
 * (via STATIC_PAGE_SEO) and set again at runtime by useSeo.
 */
export function buildPricingJsonLd(): Record<string, unknown>[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "ViewsMax",
      url: "https://viewsmax.com/",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      offers: PRICING_PLANS.map((p) => ({
        "@type": "Offer",
        name: p.display,
        price: (perChannelFrom(p.name) ?? 0).toFixed(2),
        priceCurrency: "USD",
        description: "Per channel per month, graduated volume pricing; yearly = 10 months",
        url: `https://viewsmax.com${PRICING_PATH}`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
}
