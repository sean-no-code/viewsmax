// The "Instagram · Send Message" card on the canvas: a preview of the DM
// (text, or the card with its button). Clicking opens the message panel.
import { Handle, Position } from "@xyflow/react";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/analytics/primitives";
import { PAvatar } from "@/components/post/composer";
import { hasButton } from "@/lib/automations";
import { useBuilder } from "../BuilderContext";

export const MESSAGE_NODE_WIDTH = 410;

export function SendMessageNode() {
  const { t } = useTranslation();
  const { draft, panel, errors } = useBuilder();
  const active = panel.kind === "message";
  const button = hasButton(draft);
  const empty = !draft.dm_text.trim();
  const problem = errors.message.length > 0;

  return (
    <div data-testid="message-node"
      style={{ width: MESSAGE_NODE_WIDTH, background: "var(--paper-0)", border: `2px solid ${active ? "var(--vm-volt)" : problem ? "var(--vm-red)" : "var(--line-1)"}`, borderRadius: 18, padding: 18, cursor: "pointer", boxShadow: "0 18px 40px -28px rgba(10,10,12,.35)", fontFamily: "var(--font-body)", position: "relative" }}>
      <Handle type="target" position={Position.Left} style={{ width: 10, height: 10, background: "var(--ink-on-paper-3)", border: "none", left: -6 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
        <PAvatar id="instagram" size={36} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-2)" }}>Instagram</div>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--ink-on-paper-1)" }}>{t("automations.builder.sendMessage", "Send Message")}</div>
        </div>
        <Icon name="message-square" size={20} stroke="var(--info, #2563eb)" />
      </div>

      <div style={{ background: "var(--paper-1)", border: "1px solid var(--line-1)", borderRadius: 14, padding: 14 }}>
        {empty ? (
          <div style={{ fontSize: 13.5, color: "var(--ink-on-paper-3)", fontStyle: "italic" }}>{t("automations.builder.messagePlaceholder", "Click to write the message they'll get…")}</div>
        ) : (
          <div style={{ fontSize: 14, color: "var(--ink-on-paper-1)", whiteSpace: "pre-wrap", lineHeight: 1.45, display: "-webkit-box", WebkitLineClamp: 6, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{draft.dm_text}</div>
        )}
        {button && draft.dm_subtitle && <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-2)", marginTop: 6 }}>{draft.dm_subtitle}</div>}
        {button && (
          <div style={{ marginTop: 12, background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: 10, padding: "10px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: "var(--ink-on-paper-1)" }}>{draft.dm_button_label || t("automations.builder.buttonPlaceholder", "Button")}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Icon name="link" size={16} stroke="var(--info, #2563eb)" />
              <span style={{ width: 12, height: 12, borderRadius: "50%", border: "2px solid var(--warn, #f59e0b)", display: "inline-block" }} />
            </span>
          </div>
        )}
      </div>
      {problem && <div style={{ marginTop: 10, fontSize: 12, color: "var(--vm-red)", fontWeight: 600 }}>{errors.message[0]}</div>}
    </div>
  );
}
