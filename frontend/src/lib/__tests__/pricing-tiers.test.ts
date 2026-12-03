import { describe, it, expect } from "vitest";
import {
  PRICING_PLANS,
  PRICING_TIERS,
  amountCents,
  channelPrice,
  intervalOfPrice,
  isLegacyPrice,
  isPerChannelPlan,
  legacyAmountFor,
  money,
  nextChannelDelta,
  perChannelFrom,
  priceIdFor,
  rateLine,
  tiersOf,
} from "@/lib/pricing-tiers";

// The same table the backend's ChannelPricingTest pins (config/pricing.php);
// a PHPUnit test asserts pricing-tiers.json equals that config.
describe("per-channel pricing table", () => {
  it.each([
    ["starter", "month", 1, 4],
    ["starter", "month", 10, 17.5],
    ["starter", "month", 50, 57.5],
    ["starter", "month", 100, 70],
    ["creator", "month", 1, 7],
    ["creator", "month", 2, 9.5],
    ["creator", "month", 10, 29.5],
    ["creator", "month", 50, 99.5],
    ["creator", "month", 100, 119.5],
    ["agency", "month", 1, 10],
    ["agency", "month", 10, 59.5],
    ["agency", "month", 50, 149.5],
    ["agency", "month", 100, 174.5],
    ["creator", "year", 1, 70],
    ["creator", "year", 10, 295],
    ["agency", "year", 100, 1745],
  ] as const)("%s %s × %i channels = $%d", (plan, interval, channels, total) => {
    expect(channelPrice(plan, interval, channels)).toBe(total);
  });

  it("bills at least one channel", () => {
    expect(channelPrice("creator", "month", 0)).toBe(7);
    expect(amountCents(PRICING_TIERS.creator.month, -3)).toBe(700);
  });

  it("says what the next channel adds at each band", () => {
    expect(nextChannelDelta("creator", "month", 1)).toBe(2.5);
    expect(nextChannelDelta("creator", "month", 10)).toBe(1.75);
    expect(nextChannelDelta("creator", "month", 50)).toBe(0.4);
    expect(nextChannelDelta("creator", "year", 1)).toBe(25);
    expect(nextChannelDelta("creator", "month", 0)).toBe(2.5); // from the one channel always billed
  });

  it("headlines the first channel's monthly rate", () => {
    expect(PRICING_PLANS.map((p) => perChannelFrom(p.name))).toEqual([4, 7, 10]);
  });

  it("yearly is ten times monthly for every band", () => {
    for (const { name } of PRICING_PLANS) {
      PRICING_TIERS[name].year.forEach((band, i) => {
        expect(band.up_to).toBe(PRICING_TIERS[name].month[i].up_to);
        expect(band.unit_amount).toBe(PRICING_TIERS[name].month[i].unit_amount * 10);
      });
    }
  });
});

describe("tiersOf", () => {
  it("prefers the table the API sends over the bundled copy", () => {
    const fromApi = { name: "creator", channel_tiers: { month: [{ up_to: null, unit_amount: 100 }], year: [{ up_to: null, unit_amount: 1000 }] } };
    expect(channelPrice(fromApi, "month", 3)).toBe(3);
    expect(channelPrice({ name: "creator", channel_tiers: null }, "month", 3)).toBe(12);
  });

  it("knows nothing about a plan that is not sold per channel", () => {
    expect(tiersOf("pro", "month")).toBeNull();
    expect(isPerChannelPlan("pro")).toBe(false);
    expect(isPerChannelPlan("Agency")).toBe(true);
    expect(channelPrice(null, "month", 1)).toBeNull();
    expect(nextChannelDelta(undefined, "month", 1)).toBeNull();
    expect(rateLine("pro", "month")).toBeNull();
  });
});

describe("price ids", () => {
  const plan = { stripe_price_id: "price_m", stripe_price_id_yearly: "price_y", legacy_prices: { price_flat: 39 } };

  it("tells the monthly, yearly and legacy ids apart", () => {
    expect(intervalOfPrice(plan, "price_m")).toBe("month");
    expect(intervalOfPrice(plan, "price_y")).toBe("year");
    expect(intervalOfPrice(plan, "price_flat")).toBeNull();
    expect(intervalOfPrice(plan, null)).toBeNull();
    expect(isLegacyPrice(plan, "price_flat")).toBe(true);
    expect(isLegacyPrice(plan, "price_m")).toBe(false);
    expect(legacyAmountFor(plan, "price_flat")).toBe(39);
    expect(legacyAmountFor(plan, "price_m")).toBeNull();
    expect(priceIdFor(plan, "year")).toBe("price_y");
    expect(priceIdFor({ stripe_price_id: "price_m", stripe_price_id_yearly: null }, "year")).toBeNull();
  });
});

describe("money", () => {
  it("drops the cents on whole dollars only", () => {
    expect(money(7)).toBe("$7");
    expect(money(29.5)).toBe("$29.50");
    expect(money(25.35)).toBe("$25.35");
    expect(money(1745)).toBe("$1,745");
  });

  it("describes the rates in one line", () => {
    expect(rateLine("creator", "month")).toBe("First channel $7/mo, then from $2.50/mo each");
    expect(rateLine("agency", "year")).toBe("First channel $100/yr, then from $55/yr each");
  });
});
