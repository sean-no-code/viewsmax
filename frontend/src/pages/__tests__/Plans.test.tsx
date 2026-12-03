import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

const navigateMock = vi.hoisted(() => vi.fn());
vi.mock("react-router-dom", async (original) => ({
  ...(await original<typeof import("react-router-dom")>()),
  useNavigate: () => navigateMock,
}));

// The billing page's recovery paths: a past-due customer can cancel from the
// banner (the backend ends it now), and anyone with a Stripe customer, even
// with no live subscription, gets a link to invoices and their card.
const authState = vi.hoisted(() => ({ user: null as null | Record<string, unknown>, refreshUser: vi.fn(async () => {}) }));
const api = vi.hoisted(() => ({
  getPlans: vi.fn(),
  getCurrentPlan: vi.fn(),
  getBillingStatus: vi.fn(),
  cancelSubscription: vi.fn(),
  getRetentionOffer: vi.fn(),
  acceptRetentionOffer: vi.fn(),
  createBillingPortalSession: vi.fn(),
  changePlan: vi.fn(),
  getSocialAccounts: vi.fn(),
}));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: authState.user, loading: false, refreshUser: authState.refreshUser }) }));
vi.mock("@/lib/api-service", async (original) => ({
  ...(await original<typeof import("@/lib/api-service")>()),
  viewsMaxApi: api,
}));

import Plans from "@/pages/Plans";

const renderPlans = () => render(<MemoryRouter><Plans /></MemoryRouter>);

describe("Plans billing recovery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() - 86_400_000).toISOString() };
    api.getPlans.mockResolvedValue({ success: true, data: [] });
    api.getCurrentPlan.mockResolvedValue({ success: false, error: "No active plan found" });
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [] });
  });

  it("lets a past-due customer cancel from the banner", async () => {
    api.getBillingStatus.mockResolvedValue({
      success: true,
      data: { has_subscription: true, status: "past_due", subscription_id: "sub_pd", has_billing_account: true },
    });
    api.cancelSubscription.mockResolvedValue({ success: true, data: { message: "ok" } });
    const user = userEvent.setup();
    renderPlans();

    await user.click(await screen.findByRole("button", { name: "Cancel subscription" }));
    expect(screen.getByText(/there's no paid time left/)).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "It's too expensive" }));
    await user.click(screen.getByRole("button", { name: "Yes, Cancel" }));

    await waitFor(() => expect(api.cancelSubscription).toHaveBeenCalledWith("sub_pd", "too_expensive", ""));
    // The banner has its own portal button; no second billing link.
    expect(screen.queryByRole("button", { name: /Billing history/ })).toBeNull();
  });

  it("links an expired customer to billing history", async () => {
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: false, has_billing_account: true } });
    api.createBillingPortalSession.mockResolvedValue({ success: false, error: "nope" });
    const user = userEvent.setup();
    renderPlans();

    await user.click(await screen.findByRole("button", { name: /Billing history & payment method/ }));

    expect(api.createBillingPortalSession).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Cancel subscription" })).toBeNull();
  });

  it("says the plan price is charged when the trial ends", async () => {
    const creator = { id: 1, name: "creator", display_name: "Creator", price: "29", currency: "USD", billing_cycle: "monthly", is_active: true, stripe_price_id: "price_creator", max_channels: 5, max_posts_per_month: 100 };
    api.getPlans.mockResolvedValue({ success: true, data: [creator] });
    api.getCurrentPlan.mockResolvedValue({
      success: true,
      data: { plan: creator, pivot: { stripe_subscription_id: "sub_t", status: "trialing", stripe_price_id: "price_creator", expires_at: "2030-01-15T12:00:00Z", cancelled_at: null } },
    });
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: true, status: "trialing", has_billing_account: true } });
    renderPlans();

    // Creator is sold per channel ($7 for the first): the flat "29" on the row is not what a trial charges.
    expect(await screen.findByText(/then \$7\/mo is charged/)).toBeInTheDocument();
  });

  // Nothing has been charged during the trial, so the backend ends it (and
  // access) at once: the dialog says so, and the user is re-read so the app
  // locks to billing without waiting for the next page load.
  it("warns a trial customer that cancelling ends access now", async () => {
    const creator = { id: 1, name: "creator", display_name: "Creator", price: "29", currency: "USD", billing_cycle: "monthly", is_active: true, stripe_price_id: "price_creator", max_channels: 5, max_posts_per_month: 100 };
    api.getPlans.mockResolvedValue({ success: true, data: [creator] });
    api.getCurrentPlan.mockResolvedValue({
      success: true,
      data: { plan: creator, pivot: { stripe_subscription_id: "sub_t", status: "trialing", stripe_price_id: "price_creator", expires_at: "2030-01-15T12:00:00Z", cancelled_at: null } },
    });
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: true, status: "trialing", has_billing_account: true } });
    api.cancelSubscription.mockResolvedValue({ success: true, data: { message: "ok" } });
    const user = userEvent.setup();
    renderPlans();

    await user.click(await screen.findByRole("button", { name: "Cancel Subscription" }));
    expect(screen.getByText(/ends your free trial now/)).toBeInTheDocument();
    expect(screen.queryByText(/until your billing period ends/)).toBeNull();
    await user.click(screen.getByRole("radio", { name: "It's too expensive" }));
    await user.click(screen.getByRole("button", { name: "Yes, Cancel" }));

    await waitFor(() => expect(api.cancelSubscription).toHaveBeenCalledWith("sub_t", "too_expensive", ""));
    await waitFor(() => expect(authState.refreshUser).toHaveBeenCalled());
    // Nothing has been paid on a trial, so no stay offer is looked up.
    expect(api.getRetentionOffer).not.toHaveBeenCalled();
  });

  // --- The stay offer in the cancel dialog (paid subscriptions only) --------

  const creatorPlan = { id: 1, name: "creator", display_name: "Creator", price: "39", currency: "USD", billing_cycle: "monthly", is_active: true, stripe_price_id: "price_creator", max_channels: 5, max_posts_per_month: 100 };
  const offer = { type: "discount", percent_off: 35, months: 3, price: 39, discounted_price: 25.35, currency: "USD" };

  const payingCustomer = () => {
    api.getPlans.mockResolvedValue({ success: true, data: [creatorPlan] });
    api.getCurrentPlan.mockResolvedValue({
      success: true,
      data: { plan: creatorPlan, pivot: { stripe_subscription_id: "sub_a", status: "active", stripe_price_id: "price_creator", expires_at: "2030-01-15T12:00:00Z", cancelled_at: null } },
    });
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: true, status: "active", has_billing_account: true } });
    api.cancelSubscription.mockResolvedValue({ success: true, data: { message: "ok" } });
  };

  const startCancelling = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(await screen.findByRole("button", { name: "Cancel Subscription" }));
    await user.click(screen.getByRole("radio", { name: "It's too expensive" }));
    await user.click(screen.getByRole("button", { name: "Yes, Cancel" }));
  };

  it("offers a paying customer the discount and keeps the subscription when they take it", async () => {
    payingCustomer();
    api.getRetentionOffer.mockResolvedValue({ success: true, data: { offer, reason: null } });
    api.acceptRetentionOffer.mockResolvedValue({ success: true, data: { offer, ends_at: "2027-03-01T00:00:00Z" }, message: "ok" });
    const user = userEvent.setup();
    renderPlans();

    await startCancelling(user);

    await waitFor(() => expect(api.getRetentionOffer).toHaveBeenCalledWith("sub_a", "too_expensive"));
    expect(await screen.findByText("Before you go: 35% off for 3 months")).toBeInTheDocument();
    expect(screen.getByText(/\$25\.35\/mo instead of \$39\/mo/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Take 35% off" }));

    await waitFor(() => expect(api.acceptRetentionOffer).toHaveBeenCalledWith("sub_a", "too_expensive"));
    expect(api.cancelSubscription).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText("Before you go: 35% off for 3 months")).toBeNull());
  });

  it("cancels anyway when the offer is declined", async () => {
    payingCustomer();
    api.getRetentionOffer.mockResolvedValue({ success: true, data: { offer, reason: null } });
    const user = userEvent.setup();
    renderPlans();

    await startCancelling(user);
    await user.click(await screen.findByRole("button", { name: "No thanks, cancel" }));

    await waitFor(() => expect(api.cancelSubscription).toHaveBeenCalledWith("sub_a", "too_expensive", ""));
    expect(api.acceptRetentionOffer).not.toHaveBeenCalled();
  });

  it("cancels straight away when there is no offer, and when the offer lookup fails", async () => {
    payingCustomer();
    api.getRetentionOffer.mockResolvedValueOnce({ success: true, data: { offer: null, reason: "reason_not_eligible" } });
    const user = userEvent.setup();
    renderPlans();

    await startCancelling(user);

    await waitFor(() => expect(api.cancelSubscription).toHaveBeenCalledWith("sub_a", "too_expensive", ""));
    expect(screen.queryByText(/Before you go/)).toBeNull();
  });

  it("never blocks cancelling on a failed offer lookup", async () => {
    payingCustomer();
    api.getRetentionOffer.mockRejectedValue(new Error("network"));
    const user = userEvent.setup();
    renderPlans();

    await startCancelling(user);

    await waitFor(() => expect(api.cancelSubscription).toHaveBeenCalledWith("sub_a", "too_expensive", ""));
  });

  it("shows no billing link without a Stripe customer", async () => {
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: false, has_billing_account: false } });
    renderPlans();

    await waitFor(() => expect(api.getBillingStatus).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: /Billing history/ })).toBeNull();
  });
});

// --- Per-channel pricing ------------------------------------------------------

const perChannel = (over: Record<string, unknown>) => ({
  description: null, currency: "USD", billing_cycle: "monthly", is_active: true, max_channels: null, max_posts_per_month: null, max_offers: null, features: null,
  ...over,
});
const starterPC = perChannel({ id: 1, name: "starter", display_name: "Starter", price: "4.00", stripe_price_id: "price_starter_m", stripe_price_id_yearly: "price_starter_y", max_posts_per_month: 400 });
const creatorPC = perChannel({ id: 2, name: "creator", display_name: "Creator", price: "7.00", stripe_price_id: "price_creator_m", stripe_price_id_yearly: "price_creator_y", legacy_prices: { price_creator_flat: 39 } });
const agencyPC = perChannel({ id: 3, name: "agency", display_name: "Agency", price: "10.00", stripe_price_id: "price_agency_m", stripe_price_id_yearly: "price_agency_y" });

const subscribed = (plan: Record<string, unknown>, priceId: string, billing: Record<string, unknown>, quantity = 1) => {
  api.getPlans.mockResolvedValue({ success: true, data: [starterPC, creatorPC, agencyPC] });
  api.getCurrentPlan.mockResolvedValue({
    success: true,
    data: {
      plan,
      pivot: { stripe_subscription_id: "sub_pc", status: "active", stripe_price_id: priceId, quantity, expires_at: "2030-01-15T12:00:00Z", cancelled_at: null },
      billing: { currency: "USD", ...billing },
    },
  });
  api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: true, status: "active", has_billing_account: true } });
};

describe("Plans per-channel pricing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() - 86_400_000).toISOString() };
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [] });
  });

  it("prices every card for the channels connected, and the totals follow the interval toggle", async () => {
    api.getPlans.mockResolvedValue({ success: true, data: [starterPC, creatorPC, agencyPC] });
    api.getCurrentPlan.mockResolvedValue({ success: false, error: "No active plan found" });
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: false, has_billing_account: false } });
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [{ id: 1 }, { id: 2 }, { id: 3 }] });
    const user = userEvent.setup();
    renderPlans();

    // Creator, 3 channels: 7 + 2 × 2.50 = $12/mo
    expect(await screen.findByTestId("plan-price-creator")).toHaveTextContent("$12/mo for 3 channels");
    expect(screen.getByTestId("plan-price-starter")).toHaveTextContent("$7/mo for 3 channels");
    expect(screen.getByTestId("plan-price-agency")).toHaveTextContent("$21/mo for 3 channels");

    await user.click(screen.getByRole("radio", { name: /Yearly/ }));
    expect(screen.getByTestId("plan-price-creator")).toHaveTextContent("$120/yr for 3 channels");
  });

  it("shows a per-channel subscriber their plan at the billed quantity", async () => {
    subscribed(creatorPC, "price_creator_m", { per_channel: true, interval: "month", quantity: 4, amount_cents: 1450, next_channel_delta_cents: 250, legacy_amount: null }, 4);
    renderPlans();

    expect(await screen.findByTestId("plan-price-creator")).toHaveTextContent("$14.50/mo for 4 channels");
    expect(screen.getByText("Current Plan", { selector: "div" })).toBeInTheDocument();
    expect(screen.queryByText(/legacy pricing/)).toBeNull();
  });

  it("shows a grandfathered flat subscriber their price and lets them switch to per-channel yearly", async () => {
    subscribed(creatorPC, "price_creator_flat", { per_channel: false, interval: null, quantity: 1, amount_cents: 3900, next_channel_delta_cents: 0, legacy_amount: 39 });
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [{ id: 1 }, { id: 2 }] });
    api.changePlan.mockResolvedValue({ success: true, data: { subscription_id: "sub_pc", new_price_id: "price_creator_y", status: "active" } });
    const user = userEvent.setup();
    renderPlans();

    expect(await screen.findByText("Creator · $39/mo (legacy pricing)")).toBeInTheDocument();
    // Their own plan's card offers the move; the others are up/downgrades.
    const switchButton = screen.getByRole("button", { name: /Switch to per-channel pricing/ });
    expect(screen.getByRole("button", { name: /Upgrade/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Downgrade/ })).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /Yearly/ }));
    await user.click(switchButton);
    expect(screen.getByText(/You.ll pay \$95\/yr for your 2 connected channels/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Yes, switch" }));

    await waitFor(() => expect(api.changePlan).toHaveBeenCalledWith("price_creator_y"));
  });

  it("shows a retired-plan subscriber the plan they hold even though it is no longer sold", async () => {
    const pro = perChannel({ id: 9, name: "pro", display_name: "Pro", price: "59.00", stripe_price_id: "price_pro", is_active: false, max_channels: 50, max_posts_per_month: null });
    subscribed(pro, "price_pro", { per_channel: false, interval: null, quantity: 1, amount_cents: 5900, next_channel_delta_cents: 0, legacy_amount: 59 });
    renderPlans();

    expect(await screen.findByText("Pro · $59/mo (legacy pricing)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel Subscription" })).toBeInTheDocument();
    // Agency is the tier above Pro, Creator and Starter below.
    expect(screen.getAllByRole("button", { name: /Upgrade/ })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /Downgrade/ })).toHaveLength(2);
  });

  it("quotes the retention offer in the subscription's own interval", async () => {
    subscribed(creatorPC, "price_creator_y", { per_channel: true, interval: "year", quantity: 3, amount_cents: 12000, next_channel_delta_cents: 2500, legacy_amount: null }, 3);
    api.getRetentionOffer.mockResolvedValue({ success: true, data: { offer: { type: "discount", percent_off: 35, months: 3, price: 120, discounted_price: 78, currency: "USD", interval: "year", quantity: 3 }, reason: null } });
    const user = userEvent.setup();
    renderPlans();

    await user.click(await screen.findByRole("button", { name: "Cancel Subscription" }));
    await user.click(screen.getByRole("radio", { name: "It's too expensive" }));
    await user.click(screen.getByRole("button", { name: "Yes, Cancel" }));

    expect(await screen.findByText(/\$78\/yr instead of \$120\/yr/)).toBeInTheDocument();
  });

  it("sends a new subscriber to checkout with the chosen interval, total and channel count", async () => {
    api.getPlans.mockResolvedValue({ success: true, data: [starterPC, creatorPC, agencyPC] });
    api.getCurrentPlan.mockResolvedValue({ success: false, error: "No active plan found" });
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: false, has_billing_account: false } });
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [{ id: 1 }, { id: 2 }] });
    const user = userEvent.setup();
    renderPlans();

    await screen.findByTestId("plan-price-creator");
    await user.click(screen.getByRole("radio", { name: /Yearly/ }));
    await user.click(screen.getAllByRole("button", { name: /Subscribe/ })[1]);

    expect(navigateMock).toHaveBeenCalledTimes(1);
    const url = new URL(`http://x${navigateMock.mock.calls[0][0]}`);
    expect(url.pathname).toBe("/checkout");
    expect(url.searchParams.get("price_id")).toBe("price_creator_y");
    expect(url.searchParams.get("period")).toBe("year");
    expect(url.searchParams.get("channels")).toBe("2");
    expect(url.searchParams.get("price")).toBe("95"); // 70 + 25
  });
});
