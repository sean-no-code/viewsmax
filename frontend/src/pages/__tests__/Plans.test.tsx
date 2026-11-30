import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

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

    expect(await screen.findByText(/then \$29\/mo is charged/)).toBeInTheDocument();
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
