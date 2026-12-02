import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { BuilderContext, type BuilderContextValue } from "@/components/automations/builder/BuilderContext";
import { TriggersPanel } from "@/components/automations/builder/panels/TriggersPanel";
import { emptyDraft, emptyTrigger, validateDraft, type TriggerDraft } from "@/lib/automations";

function renderPanel(triggers: TriggerDraft[]) {
  const draft = { ...emptyDraft(1), triggers, dm_text: "hi" };
  const dispatch = vi.fn();
  const ctx: BuilderContextValue = { draft, panel: { kind: "triggers" }, errors: validateDraft(draft), account: null, live: false, dispatch, pickPosts: vi.fn() };
  render(<BuilderContext.Provider value={ctx}><TriggersPanel /></BuilderContext.Provider>);
  return { dispatch };
}

describe("TriggersPanel", () => {
  it("renders one card per trigger with its label, summary and stats", () => {
    const comment = { ...emptyTrigger("comment"), post_match: "any" as const, keyword_mode: "any" as const, serverLabel: "Post or Reel Comments #14", stats: { runs: 1, dms_sent: 1, clicked: 0, ctr: 0 } };
    const story = { ...emptyTrigger("story_reply"), label: "Launch story", enabled: false };
    renderPanel([comment, story]);

    expect(screen.getAllByTestId("trigger-card")).toHaveLength(2);
    expect(screen.getByText("Post or Reel Comments #14")).toBeInTheDocument();
    expect(screen.getByText("User comments on your Post or Reel")).toBeInTheDocument();
    expect(screen.getByText("Launch story")).toBeInTheDocument();
    expect(screen.getByText("User replies to your Story")).toBeInTheDocument();
    expect(screen.getByText("1 runs · 0% CTR")).toBeInTheDocument();
    expect(screen.getByText("Send Message")).toBeInTheDocument();
  });

  it("toggles a trigger without opening it, and opens it when the card is clicked", () => {
    const trigger = { ...emptyTrigger("dm") };
    const { dispatch } = renderPanel([trigger]);

    fireEvent.click(screen.getByRole("switch"));
    expect(dispatch).toHaveBeenCalledWith({ type: "patchTrigger", key: trigger.key, patch: { enabled: false } });

    fireEvent.click(screen.getByText("User sends you a DM"));
    expect(dispatch).toHaveBeenCalledWith({ type: "setPanel", panel: { kind: "trigger", key: trigger.key } });
  });

  it("offers a new trigger, the message, and deletion from the kebab", () => {
    const trigger = { ...emptyTrigger("dm") };
    const { dispatch } = renderPanel([trigger]);

    fireEvent.click(screen.getByTestId("panel-new-trigger"));
    expect(dispatch).toHaveBeenCalledWith({ type: "setPanel", panel: { kind: "trigger-type" } });

    fireEvent.click(screen.getByText("Send Message"));
    expect(dispatch).toHaveBeenCalledWith({ type: "setPanel", panel: { kind: "message" } });

    fireEvent.click(screen.getByLabelText("Trigger menu"));
    fireEvent.click(screen.getByText("Delete"));
    expect(dispatch).toHaveBeenCalledWith({ type: "removeTrigger", key: trigger.key });
  });

  it("flags a trigger whose conditions are incomplete", () => {
    renderPanel([emptyTrigger("comment")]); // specific post, no posts picked; contains, no keywords
    expect(screen.getByText("Pick at least one post or reel, or switch to any post.")).toBeInTheDocument();
  });
});
