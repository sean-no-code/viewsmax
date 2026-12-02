import { describe, it, expect } from "vitest";
import {
  dmTextLimit, draftFromAutomation, draftToPayload, emptyDraft, emptyTrigger, formatCtr, goLiveBlockers, hasErrors, isDirty,
  parseKeywords, snapshotOf, timeAgo, triggerDisplayLabel, triggerSummary, validateDraft,
} from "@/lib/automations";
import type { Automation, AutomationTriggerRow } from "@/lib/api-service";

const row = (over: Partial<AutomationTriggerRow> = {}): AutomationTriggerRow => ({
  id: 14, automation_id: 1, trigger_type: "comment", enabled: true, position: 0, label: "Post or Reel Comments #14",
  post_match: "any", posts: null, include_replies: false, keyword_mode: "any", keywords: null, reply_enabled: false, reply_texts: null,
  summary: "User comments on any Post or Reel", stats: { runs: 1, dms_sent: 1, clicked: 0, ctr: 0 }, ...over,
});

const automation = (over: Partial<Automation> = {}): Automation => ({
  id: 1, user_id: 1, social_account_id: 3, platform: "instagram", name: "Untitled", status: "stopped", cooldown_hours: 24,
  dm_text: "Hi!", created_at: "", updated_at: "", triggers: [row(), row({ id: 15, trigger_type: "story_reply", label: "Story Replies #15", enabled: false })],
  trigger_summary: "", stats: { runs: 1, dms_sent: 1, clicked: 0, ctr: 0 }, can_go_live: true, go_live_blockers: [], needs_reconnect: false, social_account: null, ...over,
});

describe("automations helpers", () => {
  it("parses comma/newline separated keywords, lowercased and de-duped", () => {
    expect(parseKeywords(" Price, LINK\nshop,,price ")).toEqual(["price", "link", "shop"]);
  });

  it("switches the DM limit between text and card", () => {
    expect(dmTextLimit(false)).toBe(1000);
    expect(dmTextLimit(true)).toBe(80);
  });

  it("mirrors the backend trigger summary", () => {
    expect(triggerSummary({ trigger_type: "comment", post_match: "specific", keyword_mode: "contains", keywords: ["price", "link"] }))
      .toBe("User comments on a specific Post or Reel and comment contains price, link");
    expect(triggerSummary({ trigger_type: "comment", post_match: "any", keyword_mode: "any", keywords: [] })).toBe("User comments on any Post or Reel");
    expect(triggerSummary({ trigger_type: "story_reply", post_match: "any", keyword_mode: "exact", keywords: ["info"] })).toBe("User replies to any Story and message is exactly info");
    expect(triggerSummary({ trigger_type: "dm", post_match: "any", keyword_mode: "any", keywords: [] })).toBe("User sends a DM");
  });

  it("formats CTR", () => {
    expect(formatCtr({ runs: 0, dms_sent: 0, clicked: 0, ctr: null })).toBe("0%");
    expect(formatCtr({ runs: 10, dms_sent: 8, clicked: 3, ctr: 0.375 })).toBe("37.5%");
    expect(formatCtr({ runs: 10, dms_sent: 8, clicked: 4, ctr: 0.5 })).toBe("50%");
  });

  it("builds a draft from a saved automation and keeps server labels apart from user labels", () => {
    const d = draftFromAutomation(automation());
    expect(d.triggers).toHaveLength(2);
    expect(d.triggers[0].key).toBe("t-14");
    expect(d.triggers[0].label).toBe("");
    expect(triggerDisplayLabel(d.triggers[0])).toBe("Post or Reel Comments #14");
    expect(d.triggers[1].enabled).toBe(false);

    const named = draftFromAutomation(automation({ triggers: [row({ label: "Launch reel" })] }));
    expect(named.triggers[0].label).toBe("Launch reel");
    expect(triggerDisplayLabel(named.triggers[0])).toBe("Launch reel");
    expect(triggerDisplayLabel(emptyTrigger("dm"))).toBe("Direct Messages");
  });

  it("validates each trigger and the message like the backend does", () => {
    const d = emptyDraft(1);
    const t = emptyTrigger("comment");
    d.triggers = [t];
    let e = validateDraft(d);
    expect(e.triggers[t.key]).toEqual(["Pick at least one post or reel, or switch to any post.", "Add at least one keyword, or switch to any word."]);
    expect(hasErrors(e)).toBe(true);

    t.post_match = "any";
    t.keyword_mode = "any";
    d.dm_text = "x".repeat(90);
    e = validateDraft(d);
    expect(hasErrors(e)).toBe(false);

    d.dm_button_label = "Open";
    d.dm_button_url = "https://example.com";
    expect(validateDraft(d).message).toEqual(["With a button the message is sent as a card, limited to 80 characters."]);
    d.dm_text = "Short";
    d.dm_button_url = "example.com";
    expect(validateDraft(d).message).toEqual(["The button needs a full URL (https://…)."]);
  });

  it("reports go-live blockers separately from save validity", () => {
    const d = emptyDraft(1);
    expect(goLiveBlockers(d)).toEqual(["Add at least one trigger and switch it on.", "Write the message people will get."]);
    const t = emptyTrigger("dm");
    t.enabled = false;
    d.triggers = [t];
    d.dm_text = "hi";
    expect(goLiveBlockers(d)).toEqual(["Add at least one trigger and switch it on."]);
    t.enabled = true;
    expect(goLiveBlockers(d)).toEqual([]);
  });

  it("builds a payload that drops fields a trigger doesn't use and sends every trigger", () => {
    const d = emptyDraft(7);
    const dm = emptyTrigger("dm");
    dm.reply_enabled = true;
    dm.keyword_mode = "any";
    const comment = emptyTrigger("comment");
    comment.id = 14;
    comment.post_match = "specific";
    comment.posts = [{ id: "m1", caption: "x".repeat(400), thumbnail_url: "https://cdn/1.jpg" }];
    comment.keyword_mode = "contains";
    comment.keywords = ["link"];
    comment.label = "  Launch  ";
    d.triggers = [dm, comment];
    d.dm_text = "hi";
    const p = draftToPayload(d);
    expect(p.triggers).toHaveLength(2);
    expect(p.triggers![0]).toMatchObject({ id: null, trigger_type: "dm", post_match: null, posts: null, reply_enabled: false, keywords: null, label: null });
    expect(p.triggers![1]).toMatchObject({ id: 14, post_match: "specific", keywords: ["link"], label: "Launch" });
    expect(p.triggers![1].posts![0].caption).toHaveLength(300);
    expect(p.dm_button_url).toBeNull();
    expect(draftToPayload(emptyDraft(7)).dm_text).toBeNull();
  });

  it("tracks dirtiness against a snapshot", () => {
    const d = emptyDraft(1);
    const snap = snapshotOf(d);
    expect(isDirty(d, snap)).toBe(false);
    expect(isDirty(d, null)).toBe(true);
    d.name = "Renamed";
    expect(isDirty(d, snap)).toBe(true);
  });

  it("renders relative time", () => {
    const now = new Date("2026-09-09T12:00:00Z");
    expect(timeAgo("2026-09-09T11:59:50Z", now)).toBe("just now");
    expect(timeAgo("2026-09-09T11:30:00Z", now)).toBe("30 minutes ago");
    expect(timeAgo("2026-08-09T12:00:00Z", now)).toBe("1 month ago");
    expect(timeAgo(null, now)).toBe("—");
  });
});
