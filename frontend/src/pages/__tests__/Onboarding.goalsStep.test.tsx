import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// The goals step comes first: who the user is, what they want (up to three),
// audience size and a note. Saved with POST /api/onboarding/profile; a user
// whose payload already carries a profile resumes past it; the persona picks
// the page they land on when onboarding completes.
const authState = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
const api = vi.hoisted(() => ({ completeOnboarding: vi.fn(), saveOnboardingProfile: vi.fn() }));
const refreshUser = vi.hoisted(() => vi.fn());
const navigate = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: authState.user, loading: false, refreshUser, signOut: vi.fn() }) }));
vi.mock("@/lib/api-service", async (original) => ({
  ...(await original<typeof import("@/lib/api-service")>()),
  viewsMaxApi: api,
}));
vi.mock("react-router-dom", async (original) => ({
  ...(await original<typeof import("react-router-dom")>()),
  useNavigate: () => navigate,
}));
vi.mock("@/components/ConnectAccounts", () => ({ default: () => <div>Connect accounts list</div> }));
vi.mock("@/components/onboarding/TrialCheckout", () => ({ default: () => <div>Card form</div> }));

import Onboarding from "@/pages/Onboarding";

const window_ = () => new Date(Date.now() + 5 * 86_400_000).toISOString();
const signup = (attrs: Record<string, unknown>) => ({
  id: 1, email: "new@example.com", has_active_plan: false, has_active_subscription: true, is_promotional: false,
  card_required: true, onboarding_completed_at: null, onboarding_profile: null, promo_expires_at: window_(),
  connections_count: 0, ...attrs,
});

const renderOnboarding = () => render(<MemoryRouter><Onboarding /></MemoryRouter>);
const chip = (name: string) => screen.getByRole("button", { name });
const continueButton = () => screen.getByRole("button", { name: "Continue" });

describe("Onboarding goals step", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.completeOnboarding.mockResolvedValue({ success: true });
    api.saveOnboardingProfile.mockImplementation(async (input) => ({
      success: true, data: { profile: { persona: input.persona, goals: input.goals, stage: input.stage ?? null } },
    }));
  });

  it("asks for persona and goals before anything else, even with a card and a connection in place", () => {
    authState.user = signup({ has_active_plan: true, connections_count: 1 });
    renderOnboarding();

    expect(screen.getByText("Tell us about you")).toBeInTheDocument();
    expect(screen.getByText("What are you here to do?")).toBeInTheDocument();
    expect(screen.queryByText("Connect accounts list")).toBeNull();
    expect(api.completeOnboarding).not.toHaveBeenCalled();
  });

  it("needs one persona and at least one goal, caps goals at three, and saves what was picked", async () => {
    authState.user = signup({});
    renderOnboarding();

    expect(continueButton()).toBeDisabled();
    fireEvent.click(chip("Creator / personal brand"));
    expect(continueButton()).toBeDisabled();

    fireEvent.click(chip("Grow my audience"));
    expect(continueButton()).toBeEnabled();
    fireEvent.click(chip("Find proven ideas before I post"));
    fireEvent.click(chip("Post consistently and save time"));
    // A fourth goal is off limits until one is dropped.
    expect(chip("Get leads or clients")).toBeDisabled();
    fireEvent.click(chip("Post consistently and save time"));
    expect(chip("Get leads or clients")).toBeEnabled();

    fireEvent.click(chip("Growing (1k to 10k)"));
    fireEvent.change(screen.getByLabelText(/win for you in the next 90 days/), { target: { value: "  Hit 10k subs.  " } });
    fireEvent.click(continueButton());

    await waitFor(() => expect(api.saveOnboardingProfile).toHaveBeenCalledTimes(1));
    expect(api.saveOnboardingProfile).toHaveBeenCalledWith({
      persona: "creator", persona_other: undefined,
      goals: ["grow_audience", "proven_ideas"], goals_other: undefined,
      stage: "growing", note: "Hit 10k subs.",
    });
    // Then on to the connect step.
    expect(await screen.findByText("Connect accounts list")).toBeInTheDocument();
  });

  it("requires the write-in when Other is picked", () => {
    authState.user = signup({});
    renderOnboarding();

    // Persona and goals both offer "Other"; the persona one comes first.
    fireEvent.click(screen.getAllByRole("button", { name: "Other" })[0]);
    fireEvent.click(chip("Grow my audience"));
    expect(continueButton()).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Tell us in a few words"), { target: { value: "Podcaster" } });
    expect(continueButton()).toBeEnabled();
  });

  it("stays on the step and reports a failed save", async () => {
    api.saveOnboardingProfile.mockResolvedValue({ success: false, error: "Server says no" });
    authState.user = signup({});
    renderOnboarding();

    fireEvent.click(chip("Clipper"));
    fireEvent.click(chip("Grow my audience"));
    fireEvent.click(continueButton());

    await waitFor(() => expect(api.saveOnboardingProfile).toHaveBeenCalledTimes(1));
    expect(screen.getByText("What are you here to do?")).toBeInTheDocument();
    expect(screen.queryByText("Connect accounts list")).toBeNull();
  });

  it("skips the step for a user who already answered it", () => {
    authState.user = signup({ onboarding_profile: { persona: "business", goals: ["get_leads"] } });
    renderOnboarding();

    expect(screen.getByText("Connect accounts list")).toBeInTheDocument();
    expect(screen.queryByText("What are you here to do?")).toBeNull();
  });

  it.each([
    ["creator", "/dashboard/outliers"],
    ["clipper", "/dashboard/outliers"],
    ["affiliate", "/dashboard/monetization/offers"],
    ["business", "/dashboard/post"],
    ["agency", "/dashboard/post"],
  ])("lands a %s on %s once onboarding completes", async (persona, path) => {
    authState.user = signup({ has_active_plan: true, connections_count: 1, onboarding_profile: { persona, goals: ["grow_audience"] } });
    renderOnboarding();

    await waitFor(() => expect(api.completeOnboarding).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(path, { replace: true }));
  });

  it("lands on the persona's page when the step was answered this session", async () => {
    authState.user = signup({ has_active_plan: true, connections_count: 1 });
    renderOnboarding();

    fireEvent.click(chip("Affiliate or UGC marketer"));
    fireEvent.click(chip("Make money from affiliate deals and sponsorships"));
    fireEvent.click(continueButton());

    await waitFor(() => expect(api.completeOnboarding).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith("/dashboard/monetization/offers", { replace: true }));
  });
});
