// The "When..." box on the canvas: one pill per trigger, "+ New Trigger",
// and the "Then" handle the edge leaves from. Clicking the box opens the
// triggers panel; clicking a pill opens that trigger.
import { Handle, Position } from "@xyflow/react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/analytics/primitives";
import { PAvatar } from "@/components/post/composer";
import { triggerDisplayLabel, triggerShortSummary } from "@/lib/automations";
import { useBuilder } from "../BuilderContext";

export const TRIGGER_NODE_WIDTH = 470;

export function TriggerGroupNode() {
  const { t } = useTranslation();
  const { draft, panel, dispatch } = useBuilder();
  const active = panel.kind === "triggers" || panel.kind === "trigger" || panel.kind === "trigger-type";
  const selectedKey = panel.kind === "trigger" ? panel.key : null;

  return (
    <div data-testid="when-node"
      style={{ width: TRIGGER_NODE_WIDTH, background: "var(--paper-0)", border: `2px solid ${active ? "var(--vm-volt)" : "var(--line-1)"}`, borderRadius: 18, padding: 20, cursor: "pointer", boxShadow: "0 18px 40px -28px rgba(10,10,12,.35)", fontFamily: "var(--font-body)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <Icon name="zap" size={22} stroke="var(--ink-on-paper-1)" />
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--ink-on-paper-1)" }}>{t("automations.builder.when", "When...")}</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {draft.triggers.map((trigger) => {
          const selected = selectedKey === trigger.key;
          return (
            <div key={trigger.key} data-testid="trigger-pill" className="nodrag" onClick={(e) => { e.stopPropagation(); dispatch({ type: "setPanel", panel: { kind: "trigger", key: trigger.key } }); }}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 12, background: trigger.enabled ? "var(--vm-volt-tint-l)" : "var(--paper-2)", border: `1.5px solid ${selected ? "var(--vm-volt)" : "transparent"}`, opacity: trigger.enabled ? 1 : 0.65 }}>
              <PAvatar id="instagram" size={26} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14.5, color: "var(--ink-on-paper-1)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{triggerShortSummary(trigger)}</div>
                <div style={{ fontSize: 12, color: "var(--ink-on-paper-2)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{triggerDisplayLabel(trigger)}{trigger.enabled ? "" : ` · ${t("automations.builder.off", "off")}`}</div>
              </div>
            </div>
          );
        })}

        <button type="button" data-testid="new-trigger" className="nodrag" onClick={(e) => { e.stopPropagation(); dispatch({ type: "setPanel", panel: { kind: "trigger-type" } }); }}
          style={{ width: "100%", padding: "14px", borderRadius: 12, border: "1.5px dashed var(--line-2)", background: "transparent", color: "var(--info, #2563eb)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: 14.5, cursor: "pointer" }}>
          + {t("automations.builder.newTrigger", "New Trigger")}
        </button>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 16, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, color: "var(--ink-on-paper-2)" }}>
        {t("automations.builder.then", "Then")}
      </div>
      <Handle type="source" position={Position.Right} style={{ width: 14, height: 14, background: "var(--ink-on-paper-2)", border: "3px solid var(--paper-0)", right: -9, top: "auto", bottom: 22, transform: "none" }} />
    </div>
  );
}
