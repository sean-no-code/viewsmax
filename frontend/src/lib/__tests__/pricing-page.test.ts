import { describe, expect, it } from "vitest";
import { buildPricingMarkdown, fillPricingPlaceholders, formatPrice, lowestPaidPrice, pricingSummary, type PublicPlan } from "../pricing-page";

const plan = (name: string, price: number, extra: Partial<PublicPlan> = {}): PublicPlan => ({
  name,
  display_name: name[0].toUpperCase() + name.slice(1),
  description: `For ${name} people`,
  price,
  currency: "USD",
  billing_cycle: "monthly",
  max_channels: 5,
  max_offers: 1,
  max_posts_per_month: 400,
  ...extra,
});

const PLANS = [
  plan("free", 0, { display_name: "Free Plan", billing_cycle: null, max_channels: 0, max_offers: 0, max_posts_per_month: 0 }),
  plan("starter", 23),
  plan("creator", 41, { max_channels: 30, max_offers: 5, max_posts_per_month: null }),
  plan("agency", 97.5, { max_channels: null, max_offers: null, max_posts_per_month: null }),
];

describe("formatPrice", () => {
  it("keeps whole prices whole and shows cents otherwise", () => {
    expect(formatPrice(23, "USD")).toBe("$23");
    expect(formatPrice(97.5, "USD")).toBe("$97.50");
  });
});

describe("pricingSummary", () => {
  it("lists the paid plans with the prices it was given", () => {
    expect(pricingSummary(PLANS)).toBe("free to start; Starter $23, Creator $41, Agency $97.50 per month");
  });
});

describe("lowestPaidPrice", () => {
  it("skips the free plan", () => {
    expect(lowestPaidPrice(PLANS)).toBe("$23");
    expect(lowestPaidPrice([])).toBeNull();
  });
});

describe("buildPricingMarkdown", () => {
  const md = buildPricingMarkdown(PLANS);

  it("has one table row per plan, from the plan data", () => {
    expect(md).toContain("| Free Plan | $0 | — | — | — |");
    expect(md).toContain("| Starter | $23/mo | 5 | 1 | 400 |");
    expect(md).toContain("| Creator (most popular) | $41/mo | 30 | 5 | Unlimited |");
    expect(md).toContain("| Agency | $97.50/mo | Unlimited | Unlimited | Unlimited |");
  });

  it("describes each paid plan from its description", () => {
    expect(md).toContain("- **Starter** — For starter people");
    expect(md).not.toContain("- **Free Plan**");
  });

  it("has no price that isn't in the data", () => {
    const prices = md.match(/\$\d+(\.\d+)?/g) ?? [];
    expect(new Set(prices)).toEqual(new Set(["$0", "$23", "$41", "$97.50"]));
  });

  it("refuses to build without plans rather than publish an empty table", () => {
    expect(() => buildPricingMarkdown([])).toThrow(/no plans/i);
  });
});

describe("fillPricingPlaceholders", () => {
  it("swaps both placeholders", () => {
    const out = fillPricingPlaceholders("- Pricing: {{pricing.summary}}\n\n---\n\n{{pricing.md}}", PLANS);
    expect(out).toContain("- Pricing: free to start; Starter $23");
    expect(out).toContain("# ViewsMax Pricing");
    expect(out).not.toContain("{{pricing.");
  });
});
