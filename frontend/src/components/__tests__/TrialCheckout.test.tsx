import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

// Onboarding's card step. The wording and the "due today" amount follow the
// user's free window: open = a trial that saves the card without charging it
// and charges the plan price when it closes; closed = the plan price today.
const authState = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
const api = vi.hoisted(() => ({ getPlans: vi.fn(), createStripeSetupIntent: vi.fn(), createStripeSubscription: vi.fn() }));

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

const plan = { id: 1, name: "creator", display_name: "Creator", price: "29", currency: "USD", is_active: true, stripe_price_id: "price_creator", features: ["5 channels"] };

describe("TrialCheckout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getPlans.mockResolvedValue({ success: true, data: [plan] });
  });

  it("charges nothing today while the free window is open", async () => {
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() + 5 * 86_400_000).toISOString() };
    render(<TrialCheckout onSubscribed={() => {}} />);

    expect((await screen.findAllByText("Creator")).length).toBeGreaterThan(0);
    expect(screen.getByText("$0.00")).toBeInTheDocument();
    expect(screen.getByText(/^Free until .* · nothing charged today/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Start free trial — nothing charged today/ })).toBeInTheDocument();
    expect(screen.getByText(/Your card is saved but not charged/)).toBeInTheDocument();
    expect(screen.queryByText(/\$1/)).toBeNull();
    expect(screen.queryByText("$29.00")).toBeNull();
  });

  it("charges the plan price today once the window has closed", async () => {
    authState.user = { id: 1, email: "jane@example.com", promo_expires_at: new Date(Date.now() - 86_400_000).toISOString() };
    render(<TrialCheckout onSubscribed={() => {}} />);

    expect((await screen.findAllByText("Creator")).length).toBeGreaterThan(0);
    expect(screen.getByText("$29.00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Subscribe — \$29 today/ })).toBeInTheDocument();
    expect(screen.queryByText(/activation fee/)).toBeNull();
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

    await waitFor(() => expect(api.createStripeSubscription).toHaveBeenCalledWith("pm_mock", "price_creator", "Acme Ltd"));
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

    await waitFor(() => expect(api.createStripeSubscription).toHaveBeenCalledWith("pm_mock", "price_creator", undefined));
  });
});
