// The slide-out editing panel. Which content it shows follows PanelMode;
// a closed panel collapses to zero width so the canvas takes the room.
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/analytics/primitives";
import { triggerDisplayLabel } from "@/lib/automations";
import { useBuilder } from "./BuilderContext";
import { MessagePanel } from "./panels/MessagePanel";
import { TriggerEditPanel } from "./panels/TriggerEditPanel";
import { TriggersPanel } from "./panels/TriggersPanel";
import { TriggerTypePicker } from "./TriggerTypePicker";

export const PANEL_WIDTH = 380;

export function LeftPanel() {
  const { t } = useTranslation();
  const { draft, panel, dispatch } = useBuilder();
  const open = panel.kind !== "closed";
  const trigger = panel.kind === "trigger" ? draft.triggers.find((x) => x.key === panel.key) ?? null : null;

  let title = t("automations.builder.when", "When...");
  let back: (() => void) | null = null;
  let body: React.ReactNode = <TriggersPanel />;
  if (panel.kind === "trigger-type") {
    title = t("automations.builder.newTrigger", "New Trigger");
    back = () => dispatch({ type: "setPanel", panel: { kind: "triggers" } });
    body = <TriggerTypePicker />;
  } else if (panel.kind === "trigger" && trigger) {
    title = triggerDisplayLabel(trigger);
    back = () => dispatch({ type: "setPanel", panel: { kind: "triggers" } });
    body = <TriggerEditPanel trigger={trigger} />;
  } else if (panel.kind === "message") {
    title = t("automations.builder.sendMessage", "Send Message");
    back = () => dispatch({ type: "setPanel", panel: { kind: "triggers" } });
    body = <MessagePanel />;
  }

  return (
    <aside data-testid="left-panel" data-open={open} aria-hidden={!open}
      style={{ width: open ? PANEL_WIDTH : 0, flexShrink: 0, height: "100%", overflow: "hidden", transition: "width 240ms cubic-bezier(0.2, 0.8, 0.2, 1)", borderRight: open ? "1px solid var(--line-1)" : "none", background: "var(--paper-0)", position: "relative" }}>
      <div style={{ width: PANEL_WIDTH, height: "100%", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 18px", background: panel.kind === "message" ? "var(--paper-1)" : "var(--vm-volt-tint-l)", borderBottom: "1px solid var(--line-1)" }}>
          {back && <button type="button" aria-label={t("automations.builder.back", "Back")} onClick={back} style={{ border: "none", background: "transparent", cursor: "pointer", display: "grid", placeItems: "center", padding: 2 }}><Icon name="arrow-left" size={18} stroke="var(--ink-on-paper-1)" /></button>}
          <h2 data-testid="panel-title" style={{ flex: 1, margin: 0, textAlign: back ? "left" : "center", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--ink-on-paper-1)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</h2>
          <button type="button" aria-label={t("automations.builder.closePanel", "Close panel")} onClick={() => dispatch({ type: "setPanel", panel: { kind: "closed" } })} style={{ border: "none", background: "transparent", cursor: "pointer", display: "grid", placeItems: "center", padding: 2 }}><Icon name="chevron-left" size={18} stroke="var(--ink-on-paper-2)" /></button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>{body}</div>
      </div>
    </aside>
  );
}
