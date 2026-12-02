import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { Automation } from "@/lib/api-service";

const api = vi.hoisted(() => ({
  getAutomation: vi.fn(),
  getAutomationAccounts: vi.fn(),
  updateAutomation: vi.fn(),
  createAutomation: vi.fn(),
  startAutomation: vi.fn(),
  stopAutomation: vi.fn(),
  deleteAutomation: vi.fn(),
  getAutomationRuns: vi.fn(),
  getAutomationMedia: vi.fn(),
}));

vi.mock("@/lib/api-service", async (original) => ({
  ...(await original<typeof import("@/lib/api-service")>()),
  viewsMaxApi: api,
}));
vi.mock("@/lib/oauth-connect", () => ({ connectSocialPlatform: vi.fn() }));
vi.mock("@/components/post/useAccountDirectory", () => ({ refreshAccountDirectory: vi.fn() }));

import AutomationBuilder from "@/pages/automations/AutomationBuilder";

const account = { id: 3, platform: "instagram", username: "viewsmax", status: "connected", token_valid: true, has_messaging_scopes: true, missing_scopes: [], can_automate: true };

const automation = (over: Partial<Automation> = {}): Automation => ({
  id: 1, user_id: 1, social_account_id: 3, platform: "instagram", name: "Launch funnel", status: "stopped", cooldown_hours: 24,
  dm_text: "Hi! Here's how I built my AI agency", dm_button_label: "I need this!", dm_button_url: "https://example.com", created_at: "", updated_at: "",
  triggers: [
    { id: 14, automation_id: 1, trigger_type: "comment", enabled: true, position: 0, label: "Post or Reel Comments #14", post_match: "any", posts: null, include_replies: false, keyword_mode: "any", keywords: null, reply_enabled: false, reply_texts: null, summary: "User comments on any Post or Reel", stats: { runs: 1, dms_sent: 1, clicked: 0, ctr: 0 } },
    { id: 15, automation_id: 1, trigger_type: "story_reply", enabled: true, position: 1, label: "Story Reply #15", post_match: null, posts: null, include_replies: false, keyword_mode: "any", keywords: null, reply_enabled: false, reply_texts: null, summary: "User replies to any Story", stats: { runs: 0, dms_sent: 0, clicked: 0, ctr: null } },
  ],
  trigger_summary: "2 triggers", stats: { runs: 1, dms_sent: 1, clicked: 0, ctr: 0 }, can_go_live: true, go_live_blockers: [], needs_reconnect: false, social_account: account, ...over,
});

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/dashboard/automations/new" element={<AutomationBuilder />} />
        <Route path="/dashboard/automations/:id" element={<AutomationBuilder />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AutomationBuilder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getAutomationAccounts.mockResolvedValue({ success: true, data: { accounts: [account], enabled: true, limit: null, used: 1 } });
    api.getAutomationRuns.mockResolvedValue({ success: true, data: { data: [], current_page: 1, last_page: 1, per_page: 25, total: 0 } });
  });

  it("shows every trigger in the When box and opens the trigger when its pill is clicked", async () => {
    api.getAutomation.mockResolvedValue({ success: true, data: automation() });
    renderAt("/dashboard/automations/1");

    await screen.findByTestId("when-node");
    const pills = screen.getAllByTestId("trigger-pill");
    expect(pills).toHaveLength(2);
    expect(pills[0]).toHaveTextContent("User comments on your Post or Reel");
    expect(pills[1]).toHaveTextContent("User replies to your Story");
    expect(screen.getByTestId("message-node")).toHaveTextContent("Hi! Here's how I built my AI agency");
    expect(screen.getByTestId("message-node")).toHaveTextContent("I need this!");
    expect(screen.getByTestId("left-panel")).toHaveAttribute("data-open", "false");
    expect(screen.getByTestId("save-state")).toHaveTextContent("Saved");

    fireEvent.click(pills[1]);
    expect(screen.getByTestId("left-panel")).toHaveAttribute("data-open", "true");
    expect(screen.getByTestId("panel-title")).toHaveTextContent("Story Reply #15");

    // The When box itself opens the trigger list; the message node opens the composer.
    fireEvent.click(screen.getByTestId("when-node"));
    expect(screen.getByTestId("panel-title")).toHaveTextContent("When...");
    expect(screen.getAllByTestId("trigger-card")).toHaveLength(2);
    fireEvent.click(screen.getByTestId("message-node"));
    expect(screen.getByTestId("panel-title")).toHaveTextContent("Send Message");
  });

  it("sends every trigger (with ids) on save and marks the draft clean again", async () => {
    api.getAutomation.mockResolvedValue({ success: true, data: automation() });
    api.updateAutomation.mockImplementation(async (_id: number, payload: { triggers: unknown[] }) => ({ success: true, data: automation({ triggers: automation().triggers.map((t, i) => ({ ...t, enabled: i === 0 ? false : t.enabled })) }) }));
    renderAt("/dashboard/automations/1");
    await screen.findByTestId("when-node");

    fireEvent.click(screen.getByTestId("when-node"));
    fireEvent.click(screen.getAllByRole("switch")[0]);
    expect(screen.getByTestId("save-state")).toHaveTextContent("Unsaved changes");

    fireEvent.click(screen.getByText("Save"));
    await waitFor(() => expect(api.updateAutomation).toHaveBeenCalledTimes(1));
    const payload = api.updateAutomation.mock.calls[0][1];
    expect(payload.triggers).toHaveLength(2);
    expect(payload.triggers[0]).toMatchObject({ id: 14, trigger_type: "comment", enabled: false });
    expect(payload.triggers[1]).toMatchObject({ id: 15, trigger_type: "story_reply", enabled: true });
    expect(payload.dm_button_label).toBe("I need this!");
    await waitFor(() => expect(screen.getByTestId("save-state")).toHaveTextContent("Saved"));
  });

  it("starts a new automation on the trigger type picker and creates it with the chosen trigger", async () => {
    api.createAutomation.mockResolvedValue({ success: true, data: automation({ id: 9, triggers: [automation().triggers[1]] }) });
    renderAt("/dashboard/automations/new?account=3");

    await screen.findByTestId("when-node");
    expect(screen.getByTestId("left-panel")).toHaveAttribute("data-open", "true");
    expect(screen.getByTestId("panel-title")).toHaveTextContent("New Trigger");

    fireEvent.click(screen.getByTestId("trigger-type-story_reply"));
    expect(screen.getAllByTestId("trigger-pill")).toHaveLength(1);
    expect(screen.getByTestId("panel-title")).toHaveTextContent("Story Replies");

    fireEvent.click(screen.getByText("Save"));
    await waitFor(() => expect(api.createAutomation).toHaveBeenCalledTimes(1));
    const payload = api.createAutomation.mock.calls[0][0];
    expect(payload.social_account_id).toBe(3);
    expect(payload.triggers).toEqual([expect.objectContaining({ id: null, trigger_type: "story_reply", enabled: true })]);
    expect(payload.dm_text).toBeNull();
  });

  it("refuses to go live without a message and opens the message panel", async () => {
    api.getAutomation.mockResolvedValue({ success: true, data: automation({ dm_text: null, dm_button_label: null, dm_button_url: null, can_go_live: false, go_live_blockers: ["Write the message people will get."] }) });
    renderAt("/dashboard/automations/1");
    await screen.findByTestId("when-node");

    fireEvent.click(screen.getByText("Go Live"));
    expect(api.startAutomation).not.toHaveBeenCalled();
    expect(screen.getByTestId("panel-title")).toHaveTextContent("Send Message");
  });
});
