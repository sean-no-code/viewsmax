// "+ New Trigger": pick what kicks the automation off.
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/analytics/primitives";
import { TRIGGERS, TRIGGER_META } from "@/lib/automations";
import { HINT, PANEL } from "../ui";
import { useBuilder } from "./BuilderContext";

export function TriggerTypePicker() {
  const { t } = useTranslation();
  const { dispatch } = useBuilder();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ ...HINT, marginBottom: 2 }}>{t("automations.builder.pickTriggerHint", "What should start this automation?")}</div>
      {TRIGGERS.map((type) => {
        const meta = TRIGGER_META[type];
        return (
          <button key={type} type="button" data-testid={`trigger-type-${type}`} onClick={() => dispatch({ type: "addTrigger", trigger_type: type })}
            style={{ ...PANEL, display: "flex", alignItems: "center", gap: 14, cursor: "pointer", textAlign: "left", width: "100%", background: "var(--paper-0)" }}>
            <span style={{ width: 40, height: 40, borderRadius: 12, background: "var(--vm-volt-tint-l)", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Icon name={meta.icon} size={20} stroke="var(--vm-volt-deep)" />
            </span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 14, color: "var(--ink-on-paper-1)" }}>{meta.label}</span>
              <span style={{ ...HINT, display: "block", marginTop: 2 }}>{meta.blurb}</span>
            </span>
            <Icon name="chevron-right" size={16} stroke="var(--ink-on-paper-3)" style={{ marginLeft: "auto" }} />
          </button>
        );
      })}
    </div>
  );
}
