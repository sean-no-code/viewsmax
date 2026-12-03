import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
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

import { toast } from "sonner";
import Plans from "@/pages/Plans";
import { cardFeatures } from "@/lib/plan-cards";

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

const subscribed = (plan: Record<string, unknown>, priceId: string, billing: Record<string, unknown>, quantity = 1, channels?: Record<string, unknown>) => {
  api.getPlans.mockResolvedValue({ success: true, data: [starterPC, creatorPC, agencyPC] });
  api.getCurrentPlan.mockResolvedValue({
    success: true,
    data: {
      plan,
      pivot: { stripe_subscription_id: "sub_pc", status: "active", stripe_price_id: priceId, quantity, expires_at: "2030-01-15T12:00:00Z", cancelled_at: null },
      billing: { currency: "USD", ...billing },
      ...(channels ? { channels } : {}),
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
    expect(screen.getByTestId("plan-badge-creator")).toHaveTextContent("Current Plan");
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

  // --- The same cards as the public pricing page --------------------------------

  const card = (plan: string) => within(document.querySelector<HTMLElement>(`[data-plan="${plan}"]`)!);
  const featuresOf = (plan: string) =>
    [...document.querySelectorAll(`[data-plan="${plan}"] li`)].map((li) => ({ label: li.textContent, added: li.hasAttribute("data-added") }));

  it("lists each plan's features exactly as the public pricing page does, extras marked with a plus", async () => {
    api.getPlans.mockResolvedValue({ success: true, data: [starterPC, creatorPC, agencyPC] });
    api.getCurrentPlan.mockResolvedValue({ success: false, error: "No active plan found" });
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: false, has_billing_account: false } });
    renderPlans();

    await screen.findByTestId("plan-price-creator");
    for (const plan of ["starter", "creator", "agency"]) expect(featuresOf(plan), plan).toEqual(cardFeatures(plan));
    expect(featuresOf("creator").filter((f) => f.added).map((f) => f.label)).toEqual(["Unlimited posts", "Advanced Analytics"]);
    expect(featuresOf("starter").some((f) => f.added)).toBe(false);
    // Nobody subscribed: the popular plan is the one that stands out.
    expect(screen.getByTestId("plan-badge-creator")).toHaveTextContent("POPULAR");
  });

  // --- Upgrade, downgrade, cancel ------------------------------------------------

  const creatorSubscriber = () =>
    subscribed(creatorPC, "price_creator_m", { per_channel: true, interval: "month", quantity: 4, amount_cents: 1450, next_channel_delta_cents: 250, legacy_amount: null }, 4);

  it("upgrades after a confirmation that quotes the new price for the billed channels", async () => {
    creatorSubscriber();
    api.changePlan.mockResolvedValue({ success: true, data: { subscription_id: "sub_pc", new_price_id: "price_agency_m", status: "active" } });
    const user = userEvent.setup();
    renderPlans();

    await screen.findByTestId("plan-price-agency");
    await user.click(card("agency").getByRole("button", { name: "Upgrade" }));
    expect(api.changePlan).not.toHaveBeenCalled(); // billed action: nothing happens on the first click
    expect(screen.getByText("Upgrade to Agency?")).toBeInTheDocument();
    // Agency, 4 channels: 10 + 3 × 5.50 = $26.50/mo
    expect(screen.getByText(/\$26\.50\/mo for your 4 channels/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Yes, upgrade" }));

    await waitFor(() => expect(api.changePlan).toHaveBeenCalledWith("price_agency_m"));
  });

  it("downgrades after a confirmation, and keeping the current plan changes nothing", async () => {
    creatorSubscriber();
    api.changePlan.mockResolvedValue({ success: true, data: { subscription_id: "sub_pc", new_price_id: "price_starter_m", status: "active" } });
    const user = userEvent.setup();
    renderPlans();

    await screen.findByTestId("plan-price-starter");
    await user.click(card("starter").getByRole("button", { name: "Downgrade" }));
    expect(screen.getByText("Downgrade to Starter?")).toBeInTheDocument();
    // Starter, 4 channels: 4 + 3 × 1.50 = $8.50/mo
    expect(screen.getByText(/\$8\.50\/mo for your 4 channels/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep current plan" }));
    expect(api.changePlan).not.toHaveBeenCalled();

    await user.click(card("starter").getByRole("button", { name: "Downgrade" }));
    await user.click(screen.getByRole("button", { name: "Yes, downgrade" }));
    await waitFor(() => expect(api.changePlan).toHaveBeenCalledWith("price_starter_m"));
  });

  it("shows the reason a downgrade was refused", async () => {
    creatorSubscriber();
    api.changePlan.mockResolvedValue({ success: false, error: "The Starter plan allows 1 offer(s), but you have 3. Please delete offers down to 1 before downgrading." });
    const user = userEvent.setup();
    renderPlans();

    await screen.findByTestId("plan-price-starter");
    await user.click(card("starter").getByRole("button", { name: "Downgrade" }));
    const toastError = vi.spyOn(toast, "error");
    await user.click(screen.getByRole("button", { name: "Yes, downgrade" }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith(expect.stringMatching(/allows 1 offer\(s\), but you have 3/)));
    expect(screen.getByTestId("plan-badge-creator")).toHaveTextContent("Current Plan");
  });

  it("moves a monthly subscriber to yearly on the same plan", async () => {
    creatorSubscriber();
    api.changePlan.mockResolvedValue({ success: true, data: { subscription_id: "sub_pc", new_price_id: "price_creator_y", status: "active" } });
    const user = userEvent.setup();
    renderPlans();

    await screen.findByTestId("plan-price-creator");
    await user.click(screen.getByRole("radio", { name: /Yearly/ }));
    await user.click(card("creator").getByRole("button", { name: "Switch to yearly billing" }));
    await user.click(screen.getByRole("button", { name: "Yes, switch" }));

    await waitFor(() => expect(api.changePlan).toHaveBeenCalledWith("price_creator_y"));
  });

  it("cancels a paid per-channel subscription from its own card and keeps access to the period end", async () => {
    creatorSubscriber();
    api.getRetentionOffer.mockResolvedValue({ success: true, data: { offer: null, reason: "already_used" } });
    api.cancelSubscription.mockResolvedValue({ success: true, data: { message: "ok" } });
    const user = userEvent.setup();
    renderPlans();

    await screen.findByTestId("plan-price-creator");
    await user.click(card("creator").getByRole("button", { name: "Cancel Subscription" }));
    expect(screen.getByText(/keep access to Creator until your billing period ends/)).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "I'm not using it enough" }));
    await user.click(screen.getByRole("button", { name: "Yes, Cancel" }));

    await waitFor(() => expect(api.cancelSubscription).toHaveBeenCalledWith("sub_pc", "unused", ""));
    // Still their plan until the paid period runs out; the cancel button is gone.
    expect(await card("creator").findByText(/Cancelled — access until/)).toBeInTheDocument();
    expect(card("creator").queryByRole("button", { name: "Cancel Subscription" })).toBeNull();
  });

  it("lets a grandfathered subscriber cancel from their legacy plan card", async () => {
    subscribed(creatorPC, "price_creator_flat", { per_channel: false, interval: null, quantity: 1, amount_cents: 3900, next_channel_delta_cents: 0, legacy_amount: 39 });
    api.getRetentionOffer.mockResolvedValue({ success: true, data: { offer: null, reason: "already_used" } });
    api.cancelSubscription.mockResolvedValue({ success: true, data: { message: "ok" } });
    const user = userEvent.setup();
    renderPlans();

    await screen.findByText("Creator · $39/mo (legacy pricing)");
    await user.click(screen.getByRole("button", { name: "Cancel Subscription" }));
    await user.click(screen.getByRole("radio", { name: "It's too expensive" }));
    await user.click(screen.getByRole("button", { name: "Yes, Cancel" }));

    await waitFor(() => expect(api.cancelSubscription).toHaveBeenCalledWith("sub_pc", "too_expensive", ""));
  });

  it("moves a grandfathered subscriber to monthly per-channel pricing on their own plan", async () => {
    subscribed(creatorPC, "price_creator_flat", { per_channel: false, interval: null, quantity: 1, amount_cents: 3900, next_channel_delta_cents: 0, legacy_amount: 39 });
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [{ id: 1 }, { id: 2 }] });
    api.changePlan.mockResolvedValue({ success: true, data: { subscription_id: "sub_pc", new_price_id: "price_creator_m", status: "active" } });
    const user = userEvent.setup();
    renderPlans();

    await screen.findByText("Creator · $39/mo (legacy pricing)");
    // Creator, 2 channels: 7 + 2.50 = $9.50/mo, against the $39 they pay today.
    await waitFor(() => expect(screen.getByTestId("plan-price-creator")).toHaveTextContent("$9.50/mo for 2 channels"));
    await user.click(card("creator").getByRole("button", { name: "Switch to per-channel pricing" }));
    expect(screen.getByText(/You.ll pay \$9\.50\/mo for your 2 connected channels/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Yes, switch" }));

    await waitFor(() => expect(api.changePlan).toHaveBeenCalledWith("price_creator_m"));
  });

  // --- The −/+ channel stepper -----------------------------------------------------

  it("re-prices the cards for another channel count, while a plan change still bills the channels connected", async () => {
    creatorSubscriber();
    api.changePlan.mockResolvedValue({ success: true, data: { subscription_id: "sub_pc", new_price_id: "price_agency_m", status: "active" } });
    const user = userEvent.setup();
    renderPlans();

    await waitFor(() => expect(screen.getByTestId("plan-price-creator")).toHaveTextContent("$14.50/mo for 4 channels"));
    expect(screen.getByText(/Priced for your 4 connected channels/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "More channels" }));
    // Creator, 5 channels: 7 + 4 × 2.50 = $17/mo
    expect(screen.getByTestId("plan-price-creator")).toHaveTextContent("$17/mo for 5 channels");
    expect(screen.getByText(/Showing the price for 5 channels\. You have 4 connected/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add or remove channels" })).toHaveAttribute("href", "/dashboard/connections");

    // The upgrade is quoted, and billed, for the 4 channels connected.
    await user.click(card("agency").getByRole("button", { name: "Upgrade" }));
    expect(screen.getByText(/\$26\.50\/mo for your 4 channels/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep current plan" }));

    await user.click(screen.getByRole("button", { name: "Fewer channels" }));
    expect(screen.getByTestId("plan-price-creator")).toHaveTextContent("$14.50/mo for 4 channels");
    expect(screen.getByText(/Priced for your 4 connected channels/)).toBeInTheDocument();
  });

  it("sends a new subscriber to checkout with the channels connected, whatever the stepper shows", async () => {
    api.getPlans.mockResolvedValue({ success: true, data: [starterPC, creatorPC, agencyPC] });
    api.getCurrentPlan.mockResolvedValue({ success: false, error: "No active plan found" });
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: false, has_billing_account: false } });
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [{ id: 1 }, { id: 2 }] });
    const user = userEvent.setup();
    renderPlans();

    await waitFor(() => expect(screen.getByTestId("plan-price-creator")).toHaveTextContent("$9.50/mo for 2 channels"));
    await user.click(screen.getByRole("button", { name: "More channels" }));
    await user.click(card("creator").getByRole("button", { name: "Subscribe" }));

    const url = new URL(`http://x${navigateMock.mock.calls[0][0]}`);
    expect(url.searchParams.get("channels")).toBe("2");
    expect(url.searchParams.get("price")).toBe("9.5");
  });

  // --- Channels as the backend counts them -------------------------------------------

  it("quotes the channels a change would bill, a channel posted to and disconnected included", async () => {
    subscribed(creatorPC, "price_creator_m", { per_channel: true, interval: "month", quantity: 3, amount_cents: 1200, next_channel_delta_cents: 250, legacy_amount: null }, 3,
      { connected: 2, billable: 3, limit: null, held: [{ platform: "facebook", name: "Old Page", released_at: "2030-01-15T12:00:00Z" }] });
    const user = userEvent.setup();
    renderPlans();

    expect(await screen.findByTestId("held-channels")).toHaveTextContent("Also billed until January 15, 2030: Old Page, posted to this billing period and then disconnected.");
    await user.click(card("agency").getByRole("button", { name: "Upgrade" }));
    // Agency, 3 channels: 10 + 2 × 5.50 = $21/mo
    expect(screen.getByText(/\$21\/mo for your 3 channels/)).toBeInTheDocument();
    expect(screen.getByText(/That includes 1 channel you posted to this billing period and then disconnected; it comes off at renewal on January 15, 2030/)).toBeInTheDocument();
  });

  // The case that read as a bug: −/+ at 3, then "Switch to per-channel pricing"
  // quoted the 1 connected channel with no word about the 3.
  it("explains a switch when the −/+ shows a different number from the channels billed", async () => {
    subscribed(creatorPC, "price_creator_flat", { per_channel: false, interval: null, quantity: 1, amount_cents: 3900, next_channel_delta_cents: 0, legacy_amount: 39 }, 1,
      { connected: 1, billable: 1, limit: 30, held: [] });
    const user = userEvent.setup();
    renderPlans();

    expect(await screen.findByTestId("legacy-channel-limit")).toHaveTextContent("Includes 30 channels · 1 in use. Switch to per-channel pricing to add more.");
    await user.click(screen.getByRole("button", { name: "More channels" }));
    await user.click(screen.getByRole("button", { name: "More channels" }));
    await user.click(card("creator").getByRole("button", { name: "Switch to per-channel pricing" }));

    expect(screen.getByText(/You.ll pay \$7\/mo for your 1 connected channel/)).toBeInTheDocument();
    // Creator, 3 channels: 7 + 2 × 2.50 = $12/mo
    expect(screen.getByTestId("comparing-note")).toHaveTextContent("You were comparing prices for 3 channels: that's $12/mo once 3 are connected. Your plan bills the channels you connect, and each one you connect adds its rate.");
    expect(within(screen.getByTestId("comparing-note")).getByRole("link", { name: "Connect channels" })).toHaveAttribute("href", "/dashboard/connections");
  });

  it("says the first channel is included when switching with nothing connected", async () => {
    subscribed(creatorPC, "price_creator_flat", { per_channel: false, interval: null, quantity: 1, amount_cents: 3900, next_channel_delta_cents: 0, legacy_amount: 39 }, 1,
      { connected: 0, billable: 1, limit: 30, held: [] });
    const user = userEvent.setup();
    renderPlans();

    expect(await screen.findByText(/Priced for 1 channel, the minimum on every plan/)).toBeInTheDocument();
    await user.click(card("creator").getByRole("button", { name: "Switch to per-channel pricing" }));
    expect(screen.getByText(/You.ll pay \$7\/mo from now on, prorated from today: every plan includes 1 channel/)).toBeInTheDocument();
    expect(screen.queryByText(/your 1 connected channel/)).toBeNull();
  });

  // --- Regressions ---------------------------------------------------------------

  // Login (Auth.tsx) and the role badge cache a thin copy of the subscription
  // with no billing or channels; opening Billing within 30 seconds used it and
  // dropped the legacy price details and the channel limit.
  it("reads the plan fresh when the cached copy came from login rather than this page", async () => {
    subscribed(creatorPC, "price_creator_flat", { per_channel: false, interval: null, quantity: 1, amount_cents: 3900, next_channel_delta_cents: 0, legacy_amount: 39 }, 1,
      { connected: 3, billable: 3, limit: 30, held: [] });
    localStorage.setItem("active_subscription", JSON.stringify({ subscriptionId: "sub_pc", details: { status: "active", plan_id: "price_creator_flat" }, createdAt: Date.now() }));
    renderPlans();

    expect(await screen.findByTestId("legacy-channel-limit")).toHaveTextContent("Includes 30 channels · 3 in use.");
    expect(api.getCurrentPlan).toHaveBeenCalled();
  });

  // Loading the plan used to re-announce "subscriptionUpdated", which this page
  // also listens to: it re-read the plan every half second for as long as it was open.
  it("reads the current plan once, not in a loop", async () => {
    creatorSubscriber();
    renderPlans();

    await screen.findByTestId("plan-badge-creator");
    await new Promise((resolve) => setTimeout(resolve, 1300)); // two debounce periods
    expect(api.getCurrentPlan).toHaveBeenCalledTimes(1);
    expect(api.getBillingStatus.mock.calls.length).toBeLessThanOrEqual(2);
  });

  it("re-reads the plan once when another part of the app announces a change", async () => {
    creatorSubscriber();
    renderPlans();

    await screen.findByTestId("plan-badge-creator");
    window.dispatchEvent(new CustomEvent("subscriptionUpdated"));
    await waitFor(() => expect(api.getCurrentPlan).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 1300));
    expect(api.getCurrentPlan).toHaveBeenCalledTimes(2);
  });

  // A plan with no Stripe price configured can't be bought. Every button used
  // to read "Processing…" in that state (null === null); now it says why.
  it("disables a plan that has no Stripe price and says so, without a stuck Processing label", async () => {
    const noPrice = (p: Record<string, unknown>) => ({ ...p, stripe_price_id: null, stripe_price_id_yearly: null });
    api.getPlans.mockResolvedValue({ success: true, data: [starterPC, creatorPC, agencyPC].map(noPrice) });
    api.getCurrentPlan.mockResolvedValue({ success: false, error: "No active plan found" });
    api.getBillingStatus.mockResolvedValue({ success: true, data: { has_subscription: false, has_billing_account: false } });
    renderPlans();

    await screen.findByTestId("plan-price-creator");
    expect(screen.queryByText("Processing…")).toBeNull();
    for (const button of screen.getAllByRole("button", { name: "Subscribe" })) expect(button).toBeDisabled();
    expect(screen.getAllByText(/can't be selected right now/)).toHaveLength(3);
  });
});
