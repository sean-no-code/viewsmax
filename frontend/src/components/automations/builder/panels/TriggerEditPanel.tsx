// Left panel, one trigger: its name, on/off, and the conditions — which posts
// (comment), keywords, thread replies, and the optional public reply.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Icon, Segmented } from "@/components/analytics/primitives";
import { TextInput } from "@/components/analytics/Modal";
import { MAX_REPLY_TEXTS, TRIGGER_LABEL_MAX, TRIGGER_META, triggerDisplayLabel, type TriggerDraft } from "@/lib/automations";
import { KeywordsInput } from "../../KeywordsInput";
import { PostThumb } from "../../PostPickerModal";
import { H2, HINT, OptionRow, PANEL, TEXTAREA, Toggle, UpgradeBadge } from "../../ui";
import { useBuilder } from "../BuilderContext";

export function TriggerEditPanel({ trigger }: { trigger: TriggerDraft }) {
  const { t } = useTranslation();
  const { draft, errors, dispatch, pickPosts } = useBuilder();
  const [showAll, setShowAll] = useState(false);
  const patch = (p: Partial<TriggerDraft>) => dispatch({ type: "patchTrigger", key: trigger.key, patch: p });
  const isComment = trigger.trigger_type === "comment";
  const problems = errors.triggers[trigger.key] ?? [];
  const visiblePosts = showAll ? trigger.posts : trigger.posts.slice(0, 6);
  const linkBtn: React.CSSProperties = { border: "none", background: "transparent", color: "var(--vm-volt-deep)", fontWeight: 700, fontSize: 13, cursor: "pointer", padding: 0, fontFamily: "var(--font-body)" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ ...PANEL, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name={TRIGGER_META[trigger.trigger_type].icon} size={18} stroke="var(--vm-volt-deep)" />
          <span style={{ ...HINT, flex: 1 }}>{TRIGGER_META[trigger.trigger_type].label}</span>
          <label style={{ display: "flex", alignItems: "center", gap: 8, ...HINT }}>
            {trigger.enabled ? t("automations.builder.on", "On") : t("automations.builder.off", "Off")}
            <Toggle checked={trigger.enabled} onChange={(v) => patch({ enabled: v })} />
          </label>
        </div>
        <TextInput value={trigger.label} maxLength={TRIGGER_LABEL_MAX} placeholder={triggerDisplayLabel({ ...trigger, label: "" })} onChange={(e) => patch({ label: e.target.value })} aria-label={t("automations.builder.triggerName", "Trigger name")} />
      </div>

      {problems.length > 0 && (
        <div style={{ ...PANEL, borderColor: "var(--vm-red)" }}>
          {problems.map((p) => <div key={p} style={{ ...HINT, color: "var(--vm-red)", display: "flex", gap: 6 }}><span>•</span>{p}</div>)}
        </div>
      )}

      {isComment && (
        <section>
          <h2 style={H2}>{t("automations.builder.whenCommentsOn", "When someone comments on")}</h2>
          <OptionRow selected={trigger.post_match === "specific"} onSelect={() => patch({ post_match: "specific" })} label={t("automations.builder.specificPost", "a specific post or reel")}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              {visiblePosts.map((p) => <PostThumb key={p.id} post={p} size={60} selected onClick={() => patch({ posts: trigger.posts.filter((x) => x.id !== p.id) })} />)}
              <div data-testid="pick-posts" onClick={() => (draft.social_account_id ? pickPosts(trigger.key) : toast.error(t("automations.builder.chooseAccountFirst", "Choose the Instagram account first.")))} style={{ width: 60, height: 60, borderRadius: 8, border: "1px dashed var(--line-2)", display: "grid", placeItems: "center", cursor: "pointer" }}><Icon name="plus" size={18} stroke="var(--ink-on-paper-3)" /></div>
            </div>
            <div style={{ display: "flex", gap: 14, marginTop: 10 }}>
              <button type="button" onClick={() => pickPosts(trigger.key)} style={linkBtn}>{t("automations.builder.choosePosts", "Choose posts")}</button>
              {trigger.posts.length > 6 && <button type="button" onClick={() => setShowAll((v) => !v)} style={linkBtn}>{showAll ? t("automations.builder.showFewer", "Show fewer") : t("automations.builder.showAll", "Show all ({{count}})", { count: trigger.posts.length })}</button>}
            </div>
          </OptionRow>
          <OptionRow selected={trigger.post_match === "any"} onSelect={() => patch({ post_match: "any" })} label={t("automations.builder.anyPost", "any post or reel")} />
          <OptionRow selected={false} onSelect={() => toast.info(t("automations.builder.nextPostSoon", "Coming soon: automatically attach to your next post."))} label={t("automations.builder.nextPost", "next post or reel")} badge={<UpgradeBadge />} />
          <label style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6, ...HINT }}>
            <Toggle checked={trigger.include_replies} onChange={(v) => patch({ include_replies: v })} /> {t("automations.builder.includeReplies", "Also fire on replies inside comment threads")}
          </label>
        </section>
      )}

      <section>
        <h2 style={H2}>{isComment ? t("automations.builder.commentHas", "And this comment has") : trigger.trigger_type === "story_reply" ? t("automations.builder.storyReplyHas", "And the story reply has") : t("automations.builder.messageHas", "And the message has")}</h2>
        <OptionRow selected={trigger.keyword_mode !== "any"} onSelect={() => patch({ keyword_mode: "contains" })} label={t("automations.builder.specificWords", "a specific word or words")}>
          <KeywordsInput value={trigger.keywords} onChange={(keywords) => patch({ keywords })} />
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={HINT}>{t("automations.builder.match", "Match")}</span>
            <Segmented options={[{ id: "contains", label: t("automations.builder.contains", "contains") }, { id: "exact", label: t("automations.builder.exact", "exact") }]} value={trigger.keyword_mode === "exact" ? "exact" : "contains"} onChange={(v) => patch({ keyword_mode: v as "contains" | "exact" })} />
          </div>
        </OptionRow>
        <OptionRow selected={trigger.keyword_mode === "any"} onSelect={() => patch({ keyword_mode: "any" })} label={t("automations.builder.anyWord", "any word")} />
      </section>

      {isComment && (
        <section style={{ ...PANEL, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <span style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--ink-on-paper-1)" }}>{t("automations.builder.publicReply", "Reply to their comment under the post")}</span>
            <Toggle checked={trigger.reply_enabled} onChange={(v) => patch({ reply_enabled: v, reply_texts: v && trigger.reply_texts.length === 0 ? ["Sent you a DM! 📩"] : trigger.reply_texts })} />
          </div>
          {trigger.reply_enabled && (
            <div>
              {trigger.reply_texts.map((text, i) => (
                <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                  <textarea style={{ ...TEXTAREA, minHeight: 44 }} value={text} maxLength={2200} onChange={(e) => patch({ reply_texts: trigger.reply_texts.map((x, j) => (j === i ? e.target.value : x)) })} />
                  {trigger.reply_texts.length > 1 && <button type="button" onClick={() => patch({ reply_texts: trigger.reply_texts.filter((_, j) => j !== i) })} style={{ border: "none", background: "transparent", cursor: "pointer" }}><Icon name="x" size={14} stroke="var(--ink-on-paper-3)" /></button>}
                </div>
              ))}
              {trigger.reply_texts.length < MAX_REPLY_TEXTS && <button type="button" onClick={() => patch({ reply_texts: [...trigger.reply_texts, ""] })} style={{ ...linkBtn, fontSize: 12.5 }}>{t("automations.builder.addVariation", "+ Add a variation")}</button>}
              <div style={{ ...HINT, marginTop: 6 }}>{t("automations.builder.variationHint", "One variation is picked at random per comment — identical replies get flagged as spam.")}</div>
            </div>
          )}
        </section>
      )}

      <button type="button" onClick={() => dispatch({ type: "removeTrigger", key: trigger.key })} style={{ ...linkBtn, color: "var(--vm-red)", alignSelf: "flex-start" }}>
        {t("automations.builder.removeTrigger", "Remove this trigger")}
      </button>
    </div>
  );
}
