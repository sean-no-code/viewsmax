import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// Per-channel pricing: a connect changes the bill, so the Connect button says
// what one more channel adds before the user clicks it.
const api = vi.hoisted(() => ({
  getConnections: vi.fn(),
  getSocialAccounts: vi.fn(),
  getSocialPlatforms: vi.fn(),
  getCurrentPlan: vi.fn(),
}));

vi.mock("@/lib/api-service", async (original) => ({
  ...(await original<typeof import("@/lib/api-service")>()),
  viewsMaxApi: api,
}));
vi.mock("@/lib/oauth-connect", () => ({
  connectProvider: vi.fn(),
  connectSocialPlatform: vi.fn(),
  isProviderConfigured: () => true,
  PROVIDER_CONFIG: {},
}));
vi.mock("@/components/BeehiivIntegration", () => ({ BeehiivIntegration: () => null }));
vi.mock("@/components/post/useAccountDirectory", () => ({ refreshAccountDirectory: vi.fn() }));

import ConnectAccounts from "@/components/ConnectAccounts";

const platform = (name: string) => ({
  platform: name, label: name, enabled: true, configured: true, available: true, uses_oauth: true, follow_us: null,
});

const currentPlan = (billing: Record<string, unknown>) => ({
  success: true,
  data: { plan: { name: "creator" }, pivot: { stripe_subscription_id: "sub_1", status: "active" }, billing: { currency: "USD", ...billing } },
});

describe("ConnectAccounts — per-channel price notice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getConnections.mockResolvedValue({ success: true, data: [] });
    api.getSocialAccounts.mockResolvedValue({ success: true, data: [] });
    api.getSocialPlatforms.mockResolvedValue({ success: true, data: [platform("x"), platform("instagram")] });
  });

  it("says what the next channel adds on a per-channel plan", async () => {
    api.getCurrentPlan.mockResolvedValue(currentPlan({ per_channel: true, interval: "month", quantity: 3, amount_cents: 1200, next_channel_delta_cents: 250, legacy_amount: null }));

    render(<ConnectAccounts mode="settings" />);
    const notes = await screen.findAllByText("Adds $2.50/mo to your plan");

    // One per Connect button (every platform card), none elsewhere.
    expect(notes.length).toBe(screen.getAllByRole("button", { name: "Connect" }).length);
  });

  // Switched to per-channel with nothing connected: the plan already bills one
  // channel, so the first connect costs nothing; "Adds $2.50/mo" was wrong there.
  it("says the next channel is included when the plan's one billed channel is unused", async () => {
    api.getCurrentPlan.mockResolvedValue(currentPlan({ per_channel: true, interval: "month", quantity: 1, amount_cents: 700, next_channel_delta_cents: 0, legacy_amount: null }));

    render(<ConnectAccounts mode="settings" />);

    expect((await screen.findAllByText("Included in your plan")).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Adds \$/)).toBeNull();
  });

  it("quotes a yearly subscription per year", async () => {
    api.getCurrentPlan.mockResolvedValue(currentPlan({ per_channel: true, interval: "year", quantity: 1, amount_cents: 7000, next_channel_delta_cents: 2500, legacy_amount: null }));

    render(<ConnectAccounts mode="settings" />);

    expect((await screen.findAllByText("Adds $25/yr to your plan")).length).toBeGreaterThan(0);
  });

  it("tells someone not subscribed yet that the channel counts once billing starts", async () => {
    api.getCurrentPlan.mockResolvedValue({ success: false, error: "No active plan found" });

    render(<ConnectAccounts mode="onboarding" />);

    expect((await screen.findAllByText("Counts toward your plan when billing starts")).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Adds \$/)).toBeNull();
  });

  it("says nothing on a grandfathered flat price", async () => {
    api.getCurrentPlan.mockResolvedValue(currentPlan({ per_channel: false, interval: null, quantity: 1, amount_cents: 3900, next_channel_delta_cents: 0, legacy_amount: 39 }));

    render(<ConnectAccounts mode="settings" />);
    await screen.findAllByRole("button", { name: "Connect" });

    expect(screen.queryByText(/Adds \$/)).toBeNull();
    expect(screen.queryByText(/Counts toward your plan/)).toBeNull();
  });

  it("still renders when the plan lookup fails", async () => {
    api.getCurrentPlan.mockRejectedValue(new Error("network"));

    render(<ConnectAccounts mode="settings" />);

    expect((await screen.findAllByRole("button", { name: "Connect" })).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Adds \$/)).toBeNull();
  });
});
