import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

// Onboarding's card step. The wording and the "due today" amount follow the
// user's free window: open = a trial that saves the card without charging it
// and charges the plan price when it closes; closed = the plan price today.
const authState = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
const api = vi.hoisted(() => ({ getPlans: vi.fn(), getSocialAccounts: vi.fn(), createStripeSetupIntent: vi.fn(), createStripeSubscription: vi.fn() }));

const toastMock = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: authState.user, loading: false }) }));
vi.mock("sonner", () => ({ toast: toastMock }));
vi.mock("@/lib/api-service", async (original) => ({
  ...(await original<typeof import("@/lib/api-service")>()),
  viewsMaxApi: api,
}));
// Demo-mode payment form: no Stripe Elements, so the copy can be asserted.
vi.mock("@/lib/mock-api", async (original) => ({
  ...(await original<typeof import("@/lib/mock-api")>()),
  isMockApi: () => true,
}));

import TrialCheckout from "@/components/onboarding/TrialCheckout";

// Creator as sold per channel: $7 for the first channel a month, the yearly price ten times that.
const plan = { id: 1, name: "creator", display_name: "Creator", price: "7.00", currency: "USD", is_active: true, stripe_price_id: "price_creator_m", stripe_price_id_yearly: "price_creator_y", max_channels: null, max_posts_per_month: null, features: null };

describe("TrialCheckout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getPlans.mockResolvedValue({ success: true, data: [plan] });
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [] });
  });

  it("charges nothing today while the free window is open", async () => {
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() + 5 * 86_400_000).toISOString() };
    render(<TrialCheckout onSubscribed={() => {}} />);

    expect((await screen.findAllByText("Creator")).length).toBeGreaterThan(0);
    expect(screen.getByText("$0.00")).toBeInTheDocument();
    expect(screen.getByText(/^Free until .* · nothing charged today/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Start free trial — nothing charged today/ })).toBeInTheDocument();
    expect(screen.getByText(/Your card is saved but not charged/)).toBeInTheDocument();
    expect(screen.queryByText(/\$1\b/)).toBeNull();
    expect(screen.queryByText("$7.00")).toBeNull();
  });

  it("charges the plan price today once the window has closed", async () => {
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() - 86_400_000).toISOString() };
    render(<TrialCheckout onSubscribed={() => {}} />);

    expect((await screen.findAllByText("Creator")).length).toBeGreaterThan(0);
    expect(screen.getByText("$7.00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Subscribe — \$7 today/ })).toBeInTheDocument();
    expect(screen.queryByText(/activation fee/)).toBeNull();
  });

  // Per-channel pricing: the card is priced for the channels connected in
  // step 1, monthly or yearly, and the chosen interval's price id is what the
  // subscription is created on.
  it("prices the plan for the connected channels and subscribes on the yearly price when toggled", async () => {
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() - 86_400_000).toISOString() };
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [{ id: 1 }, { id: 2 }, { id: 3 }] });
    api.createStripeSubscription.mockResolvedValue({
      success: true,
      data: { stripe_subscription_id: "sub_1", status: "active", current_period_end: "2027-12-30T00:00:00Z", plan_id: "price_creator_y" },
    });
    render(<TrialCheckout onSubscribed={() => {}} />);
    await screen.findAllByText("Creator");

    // 7 + 2 × 2.50 a month for three channels
    expect(screen.getByTestId("trial-plan-price-creator")).toHaveTextContent("$12/mo");
    expect(screen.getByText("$12/mo for 3 channels")).toBeInTheDocument();
    expect(screen.getByText(/Priced for your 3 connected channels/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /Yearly/ }));
    expect(screen.getByTestId("trial-plan-price-creator")).toHaveTextContent("$120/yr");
    expect(screen.getByText("$120/yr for 3 channels")).toBeInTheDocument();
    expect(screen.getByText("Renews yearly")).toBeInTheDocument();
    expect(screen.getByText("$120.00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Subscribe — \$120 today/ }));
    await waitFor(() => expect(api.createStripeSubscription).toHaveBeenCalledWith("pm_mock", "price_creator_y", undefined));
  });

  // "I'm purchasing as a business": the name goes with the subscribe call (it
  // ends up on the Stripe customer and earns the invoice email); a personal
  // purchase sends none.
  it("sends the business name when the customer buys as a business", async () => {
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() - 86_400_000).toISOString() };
    api.createStripeSubscription.mockResolvedValue({
      success: true,
      data: { stripe_subscription_id: "sub_1", status: "active", current_period_end: "2026-12-30T00:00:00Z", plan_id: "price_creator" },
    });
    render(<TrialCheckout onSubscribed={() => {}} />);
    await screen.findAllByText("Creator");

    expect(screen.queryByLabelText("Business name")).toBeNull();
    fireEvent.click(screen.getByLabelText("I'm purchasing as a business"));
    fireEvent.change(screen.getByLabelText("Business name"), { target: { value: "  Acme Ltd " } });
    fireEvent.click(screen.getByRole("button", { name: /Subscribe/ }));

    await waitFor(() => expect(api.createStripeSubscription).toHaveBeenCalledWith("pm_mock", "price_creator_m", "Acme Ltd"));
  });

  it("will not subscribe a business without its name", async () => {
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() - 86_400_000).toISOString() };
    render(<TrialCheckout onSubscribed={() => {}} />);
    await screen.findAllByText("Creator");

    fireEvent.click(screen.getByLabelText("I'm purchasing as a business"));
    fireEvent.click(screen.getByRole("button", { name: /Subscribe/ }));

    expect(api.createStripeSubscription).not.toHaveBeenCalled();
    expect(toastMock.error).toHaveBeenCalledWith("Enter your business name.");
  });

  it("sends no business name for a personal purchase", async () => {
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() - 86_400_000).toISOString() };
    api.createStripeSubscription.mockResolvedValue({
      success: true,
      data: { stripe_subscription_id: "sub_1", status: "active", current_period_end: "2026-12-30T00:00:00Z", plan_id: "price_creator" },
    });
    render(<TrialCheckout onSubscribed={() => {}} />);
    await screen.findAllByText("Creator");

    fireEvent.click(screen.getByRole("button", { name: /Subscribe/ }));

    await waitFor(() => expect(api.createStripeSubscription).toHaveBeenCalledWith("pm_mock", "price_creator_m", undefined));
  });
});
