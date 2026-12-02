// Left panel, "When..." mode: one card per trigger (name, summary, on/off,
// stats, kebab), "+ New Trigger", then the "Then..." row for the message.
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/analytics/primitives";
import { PAvatar } from "@/components/post/composer";
import { formatCtr, triggerDisplayLabel, triggerShortSummary, type TriggerDraft } from "@/lib/automations";
import { HINT, Toggle } from "../../ui";
import { useBuilder } from "../BuilderContext";

function Kebab({ trigger }: { trigger: TriggerDraft }) {
  const { t } = useTranslation();
  const { dispatch } = useBuilder();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  const item: React.CSSProperties = { display: "block", width: "100%", textAlign: "left", padding: "9px 12px", border: "none", background: "transparent", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--ink-on-paper-1)", borderRadius: 8 };
  return (
    <div ref={ref} style={{ position: "relative" }} onClick={(e) => e.stopPropagation()}>
      <button type="button" aria-label={t("automations.builder.triggerMenu", "Trigger menu")} onClick={() => setOpen((v) => !v)} style={{ border: "none", background: "transparent", cursor: "pointer", padding: 4, display: "grid", placeItems: "center" }}>
        <Icon name="more-vertical" size={16} stroke="var(--ink-on-paper-3)" />
      </button>
      {open && (
        <div style={{ position: "absolute", right: 0, top: 28, zIndex: 5, background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: 12, padding: 6, minWidth: 160, boxShadow: "0 20px 40px -24px rgba(10,10,12,.4)" }}>
          <button type="button" style={item} onClick={() => { setOpen(false); dispatch({ type: "setPanel", panel: { kind: "trigger", key: trigger.key } }); }}>{t("automations.builder.editTrigger", "Edit")}</button>
          <button type="button" style={item} onClick={() => { setOpen(false); dispatch({ type: "duplicateTrigger", key: trigger.key }); }}>{t("automations.builder.duplicateTrigger", "Duplicate")}</button>
          <button type="button" style={{ ...item, color: "var(--vm-red)" }} onClick={() => { setOpen(false); dispatch({ type: "removeTrigger", key: trigger.key }); }}>{t("automations.builder.deleteTrigger", "Delete")}</button>
        </div>
      )}
    </div>
  );
}

export function TriggersPanel() {
  const { t } = useTranslation();
  const { draft, errors, dispatch } = useBuilder();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {draft.triggers.length === 0 && <div style={{ ...HINT, padding: "4px 2px" }}>{t("automations.builder.noTriggers", "No triggers yet. Add one so the automation knows when to fire.")}</div>}

      {draft.triggers.map((trigger) => {
        const problems = errors.triggers[trigger.key] ?? [];
        return (
          <div key={trigger.key} data-testid="trigger-card" onClick={() => dispatch({ type: "setPanel", panel: { kind: "trigger", key: trigger.key } })}
            style={{ background: "var(--paper-0)", border: `1px solid ${problems.length ? "var(--vm-red)" : "var(--line-1)"}`, borderRadius: 14, padding: "12px 14px", cursor: "pointer" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <PAvatar id="instagram" size={18} />
              <span style={{ flex: 1, minWidth: 0, fontFamily: "var(--font-body)", fontSize: 12.5, color: "var(--ink-on-paper-2)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{triggerDisplayLabel(trigger)}</span>
              <Toggle checked={trigger.enabled} onChange={(v) => dispatch({ type: "patchTrigger", key: trigger.key, patch: { enabled: v } })} />
              <Kebab trigger={trigger} />
            </div>
            <div style={{ fontFamily: "var(--font-body)", fontSize: 14.5, color: "var(--ink-on-paper-1)", marginTop: 8, lineHeight: 1.35 }}>{triggerShortSummary(trigger)}</div>
            <div style={{ ...HINT, marginTop: 8 }}>
              {t("automations.builder.runs", "{{count}} runs", { count: trigger.stats?.runs ?? 0 })} · {formatCtr(trigger.stats)} {t("automations.builder.ctr", "CTR")}
            </div>
            {problems.length > 0 && <div style={{ fontSize: 12, color: "var(--vm-red)", marginTop: 6, fontWeight: 600 }}>{problems[0]}</div>}
          </div>
        );
      })}

      <button type="button" data-testid="panel-new-trigger" onClick={() => dispatch({ type: "setPanel", panel: { kind: "trigger-type" } })}
        style={{ width: "100%", padding: 14, borderRadius: 12, border: "1.5px dashed var(--line-2)", background: "transparent", color: "var(--info, #2563eb)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
        + {t("automations.builder.newTrigger", "New Trigger")}
      </button>

      <div style={{ height: 1, background: "var(--line-1)", margin: "10px 0" }} />

      <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, color: "var(--ink-on-paper-1)" }}>{t("automations.builder.thenEllipsis", "Then...")}</div>
      <div data-testid="then-row" style={{ display: "flex", alignItems: "stretch", border: `1px solid ${errors.message.length ? "var(--vm-red)" : "var(--line-1)"}`, borderRadius: 12, overflow: "hidden", background: "var(--paper-0)" }}>
        <div onClick={() => dispatch({ type: "setPanel", panel: { kind: "message" } })} style={{ flex: 1, display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", cursor: "pointer" }}>
          <PAvatar id="instagram" size={34} />
          <div>
            <div style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--ink-on-paper-1)" }}>Instagram</div>
            <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "var(--ink-on-paper-2)" }}>{t("automations.builder.sendMessage", "Send Message")}</div>
          </div>
        </div>
        <button type="button" aria-label={t("automations.builder.clearMessage", "Clear message")} title={t("automations.builder.clearMessage", "Clear message")}
          onClick={() => dispatch({ type: "patch", patch: { dm_text: "", dm_subtitle: "", dm_image_url: "", dm_button_label: "", dm_button_url: "" } })}
          style={{ width: 48, border: "none", borderLeft: "1px solid var(--line-1)", background: "transparent", cursor: "pointer", display: "grid", placeItems: "center" }}>
          <Icon name="x" size={16} stroke="var(--ink-on-paper-2)" />
        </button>
      </div>
    </div>
  );
}
