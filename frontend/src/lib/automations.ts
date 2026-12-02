// Pure helpers for the Automations feature (list + flow builder). Mirrors the
// backend rules (Automation / AutomationTrigger models, AutomationController)
// so the builder can validate and preview before saving.
import type {
  Automation, AutomationKeywordMode, AutomationPayload, AutomationPost, AutomationPostMatch, AutomationStats, AutomationTrigger,
  AutomationTriggerPayload, AutomationTriggerRow,
} from "@/lib/api-service";

/** Instagram limits (must match App\Models\Automation / AutomationTrigger). */
export const DM_TEXT_MAX = 1000;
export const CARD_TITLE_MAX = 80;
export const CARD_SUBTITLE_MAX = 80;
export const BUTTON_LABEL_MAX = 20;
export const MAX_POSTS = 50;
export const MAX_KEYWORDS = 30;
export const MAX_REPLY_TEXTS = 5;
export const MAX_TRIGGERS = 10;
export const TRIGGER_LABEL_MAX = 80;

export const TRIGGER_META: Record<AutomationTrigger, { label: string; typeLabel: string; short: string; blurb: string; icon: string; subject: string }> = {
  comment: { label: "Post or Reel comment", typeLabel: "Post or Reel Comments", short: "Comment", blurb: "Someone comments on one of your posts or reels.", icon: "message-circle", subject: "comment" },
  story_reply: { label: "Story reply", typeLabel: "Story Replies", short: "Story reply", blurb: "Someone replies to one of your stories.", icon: "radio", subject: "message" },
  dm: { label: "Direct message", typeLabel: "Direct Messages", short: "DM", blurb: "Someone sends your account a direct message.", icon: "send", subject: "message" },
};

export const TRIGGERS: AutomationTrigger[] = ["comment", "story_reply", "dm"];

/** One "when" card in the builder. `key` is a client id (stable across renders); `id` is the server row once saved. */
export interface TriggerDraft {
  key: string;
  id: number | null;
  trigger_type: AutomationTrigger;
  enabled: boolean;
  /** The user's own label; "" means "use the server default (Post or Reel Comments #14)". */
  label: string;
  post_match: AutomationPostMatch;
  posts: AutomationPost[];
  include_replies: boolean;
  keyword_mode: AutomationKeywordMode;
  keywords: string[];
  reply_enabled: boolean;
  reply_texts: string[];
  /** Read-only, from the server. */
  stats?: AutomationStats | null;
  /** Server display label (with the #id), when saved. */
  serverLabel?: string | null;
}

export interface AutomationDraft {
  social_account_id: number | null;
  name: string;
  cooldown_hours: number;
  triggers: TriggerDraft[];
  dm_text: string;
  dm_subtitle: string;
  dm_image_url: string;
  dm_button_label: string;
  dm_button_url: string;
}

/** Which left-hand panel is open in the builder. */
export type PanelMode =
  | { kind: "closed" }
  | { kind: "triggers" }
  | { kind: "trigger-type" }
  | { kind: "trigger"; key: string }
  | { kind: "message" };

export interface DraftErrors {
  general: string[];
  message: string[];
  triggers: Record<string, string[]>;
}

let keySeq = 0;
export function newTriggerKey(): string {
  keySeq += 1;
  return `t-new-${keySeq}-${Date.now().toString(36)}`;
}

export function emptyTrigger(trigger: AutomationTrigger): TriggerDraft {
  return {
    key: newTriggerKey(),
    id: null,
    trigger_type: trigger,
    enabled: true,
    label: "",
    post_match: "specific",
    posts: [],
    include_replies: false,
    keyword_mode: trigger === "comment" ? "contains" : "any",
    keywords: [],
    reply_enabled: false,
    reply_texts: [],
  };
}

export function emptyDraft(accountId: number | null = null): AutomationDraft {
  return {
    social_account_id: accountId,
    name: "Untitled",
    cooldown_hours: 24,
    triggers: [],
    dm_text: "",
    dm_subtitle: "",
    dm_image_url: "",
    dm_button_label: "",
    dm_button_url: "",
  };
}

export function triggerFromRow(t: AutomationTriggerRow): TriggerDraft {
  const generated = `${TRIGGER_META[t.trigger_type].typeLabel} #${t.id}`;
  return {
    key: `t-${t.id}`,
    id: t.id,
    trigger_type: t.trigger_type,
    enabled: !!t.enabled,
    // The API always returns a display label; only keep it as the user's own when it isn't the generated one.
    label: t.label && t.label !== generated ? t.label : "",
    post_match: t.post_match ?? "any",
    posts: t.posts ?? [],
    include_replies: !!t.include_replies,
    keyword_mode: t.keyword_mode ?? "any",
    keywords: t.keywords ?? [],
    reply_enabled: !!t.reply_enabled,
    reply_texts: t.reply_texts ?? [],
    stats: t.stats ?? null,
    serverLabel: t.label ?? null,
  };
}

export function draftFromAutomation(a: Automation): AutomationDraft {
  return {
    social_account_id: a.social_account_id,
    name: a.name ?? "Untitled",
    cooldown_hours: a.cooldown_hours ?? 24,
    triggers: (a.triggers ?? []).map(triggerFromRow),
    dm_text: a.dm_text ?? "",
    dm_subtitle: a.dm_subtitle ?? "",
    dm_image_url: a.dm_image_url ?? "",
    dm_button_label: a.dm_button_label ?? "",
    dm_button_url: a.dm_button_url ?? "",
  };
}

/** What the trigger card shows as its name: the user's label, the server's "#id" label, or the type. */
export function triggerDisplayLabel(t: TriggerDraft): string {
  if (t.label.trim()) return t.label.trim();
  if (t.serverLabel) return t.serverLabel;
  return TRIGGER_META[t.trigger_type].typeLabel;
}

/** Split "Price, Link,shop" → ["price", "link", "shop"] (trimmed, lowercased, de-duped). */
export function parseKeywords(input: string): string[] {
  const out: string[] = [];
  for (const raw of input.split(/[,\n]/)) {
    const k = raw.trim().toLowerCase().replace(/\s+/g, " ");
    if (k && !out.includes(k)) out.push(k);
  }
  return out.slice(0, MAX_KEYWORDS);
}

export function hasButton(d: Pick<AutomationDraft, "dm_button_label" | "dm_button_url">): boolean {
  return d.dm_button_label.trim() !== "" || d.dm_button_url.trim() !== "";
}

/** With a button the DM is a card (80-char title); otherwise plain text (1000). */
export function dmTextLimit(withButton: boolean): number {
  return withButton ? CARD_TITLE_MAX : DM_TEXT_MAX;
}

/** Per-trigger rules, matching the backend's normalizeTrigger(). */
export function validateTrigger(t: TriggerDraft): string[] {
  const errors: string[] = [];
  if (t.trigger_type === "comment" && t.post_match === "specific" && t.posts.length === 0) errors.push("Pick at least one post or reel, or switch to any post.");
  if (t.keyword_mode !== "any" && t.keywords.length === 0) errors.push("Add at least one keyword, or switch to any word.");
  if (t.trigger_type === "comment" && t.reply_enabled && t.reply_texts.filter((x) => x.trim()).length === 0) errors.push("Write the reply to post under the comment, or turn the reply off.");
  if (t.label.length > TRIGGER_LABEL_MAX) errors.push(`Trigger names are limited to ${TRIGGER_LABEL_MAX} characters.`);
  return errors;
}

/** The message rules (text vs card). */
export function validateMessage(d: AutomationDraft): string[] {
  const errors: string[] = [];
  const button = hasButton(d);
  if (button) {
    if (!d.dm_button_label.trim()) errors.push("Give the button a label.");
    if (d.dm_button_label.length > BUTTON_LABEL_MAX) errors.push(`Button labels are limited to ${BUTTON_LABEL_MAX} characters.`);
    if (!/^https?:\/\//i.test(d.dm_button_url.trim())) errors.push("The button needs a full URL (https://…).");
    if (d.dm_text.length > CARD_TITLE_MAX) errors.push(`With a button the message is sent as a card, limited to ${CARD_TITLE_MAX} characters.`);
    if (d.dm_subtitle.length > CARD_SUBTITLE_MAX) errors.push(`The subtitle is limited to ${CARD_SUBTITLE_MAX} characters.`);
  } else if (d.dm_text.length > DM_TEXT_MAX) {
    errors.push(`Messages are limited to ${DM_TEXT_MAX} characters.`);
  }
  if (d.dm_image_url.trim() && !/^https:\/\//i.test(d.dm_image_url.trim())) errors.push("The card image needs an https:// URL.");
  return errors;
}

/** Everything that would make the backend refuse a SAVE. Empty lists = saveable (a draft may still be incomplete). */
export function validateDraft(d: AutomationDraft): DraftErrors {
  const errors: DraftErrors = { general: [], message: validateMessage(d), triggers: {} };
  if (!d.social_account_id) errors.general.push("Choose the Instagram account.");
  if (d.triggers.length > MAX_TRIGGERS) errors.general.push(`An automation can have up to ${MAX_TRIGGERS} triggers.`);
  for (const t of d.triggers) {
    const e = validateTrigger(t);
    if (e.length) errors.triggers[t.key] = e;
  }
  return errors;
}

export function hasErrors(e: DraftErrors): boolean {
  return e.general.length > 0 || e.message.length > 0 || Object.keys(e.triggers).length > 0;
}

/** What stops it going live (on top of validateDraft): the backend's goLiveBlockers(). */
export function goLiveBlockers(d: AutomationDraft): string[] {
  const blockers: string[] = [];
  if (!d.triggers.some((t) => t.enabled)) blockers.push("Add at least one trigger and switch it on.");
  if (!d.dm_text.trim()) blockers.push("Write the message people will get.");
  return blockers;
}

export function triggerToPayload(t: TriggerDraft): AutomationTriggerPayload {
  const comment = t.trigger_type === "comment";
  return {
    id: t.id,
    trigger_type: t.trigger_type,
    enabled: t.enabled,
    label: t.label.trim() || null,
    post_match: comment ? t.post_match : null,
    posts: comment && t.post_match === "specific"
      ? t.posts.map(({ id, media_type, thumbnail_url, permalink, caption }) => ({ id, media_type, thumbnail_url, permalink, caption: caption ? caption.slice(0, 300) : null }))
      : null,
    include_replies: comment ? t.include_replies : false,
    keyword_mode: t.keyword_mode,
    keywords: t.keyword_mode === "any" ? null : t.keywords,
    reply_enabled: comment ? t.reply_enabled : false,
    reply_texts: comment && t.reply_enabled ? t.reply_texts.filter((x) => x.trim()) : null,
  };
}

export function draftToPayload(d: AutomationDraft): AutomationPayload {
  const button = hasButton(d);
  return {
    social_account_id: d.social_account_id ?? undefined,
    name: d.name.trim() || "Untitled",
    cooldown_hours: d.cooldown_hours,
    triggers: d.triggers.map(triggerToPayload),
    dm_text: d.dm_text.trim() ? d.dm_text : null,
    dm_subtitle: button ? d.dm_subtitle.trim() || null : null,
    dm_image_url: button ? d.dm_image_url.trim() || null : null,
    dm_button_label: button ? d.dm_button_label.trim() : null,
    dm_button_url: button ? d.dm_button_url.trim() : null,
  };
}

/** A stable string of what would be sent, for the Saved / Unsaved indicator. */
export function snapshotOf(d: AutomationDraft): string {
  return JSON.stringify(draftToPayload(d));
}

export function isDirty(d: AutomationDraft, snapshot: string | null): boolean {
  return snapshot === null || snapshotOf(d) !== snapshot;
}

/** Same wording as AutomationTrigger::summary() on the backend. */
export function triggerSummary(t: Pick<TriggerDraft, "trigger_type" | "post_match" | "keyword_mode" | "keywords">): string {
  const subject = TRIGGER_META[t.trigger_type].subject;
  const kw = t.keywords.join(", ");
  const condition = t.keyword_mode === "contains" && kw ? ` and ${subject} contains ${kw}`
    : t.keyword_mode === "exact" && kw ? ` and ${subject} is exactly ${kw}` : "";
  if (t.trigger_type === "comment") return `User comments on ${t.post_match === "specific" ? "a specific Post or Reel" : "any Post or Reel"}${condition}`;
  if (t.trigger_type === "story_reply") return `User replies to any Story${condition}`;
  return `User sends a DM${condition}`;
}

/** The short line under a trigger pill on the canvas: "User comments on your Post or Reel". */
export function triggerShortSummary(t: Pick<TriggerDraft, "trigger_type">): string {
  if (t.trigger_type === "comment") return "User comments on your Post or Reel";
  if (t.trigger_type === "story_reply") return "User replies to your Story";
  return "User sends you a DM";
}

export function formatCtr(stats: AutomationStats | null | undefined): string {
  if (!stats || stats.ctr == null) return "0%";
  return `${(stats.ctr * 100).toFixed(stats.ctr * 100 % 1 === 0 ? 0 : 1)}%`;
}

export function timeAgo(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const s = Math.max(0, Math.round((now.getTime() - then) / 1000));
  const units: [number, string][] = [[60, "second"], [60, "minute"], [24, "hour"], [30, "day"], [12, "month"]];
  let value = s;
  let unit = "second";
  for (const [div, name] of units) {
    unit = name;
    if (value < div) break;
    value = Math.floor(value / div);
    unit = name === "second" ? "minute" : name === "minute" ? "hour" : name === "hour" ? "day" : name === "day" ? "month" : "year";
  }
  if (unit === "second") return "just now";
  return `${value} ${unit}${value === 1 ? "" : "s"} ago`;
}
