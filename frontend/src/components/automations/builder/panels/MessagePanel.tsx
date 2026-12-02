// Left panel, "Send Message" mode: the DM composer plus the per-person cooldown.
import { useTranslation } from "react-i18next";
import { Field, TextInput } from "@/components/analytics/Modal";
import { DmComposer } from "../../DmComposer";
import { H2, HINT, PANEL } from "../../ui";
import { useBuilder } from "../BuilderContext";

export function MessagePanel() {
  const { t } = useTranslation();
  const { draft, errors, dispatch } = useBuilder();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {errors.message.length > 0 && (
        <div style={{ ...PANEL, borderColor: "var(--vm-red)" }}>
          {errors.message.map((p) => <div key={p} style={{ ...HINT, color: "var(--vm-red)", display: "flex", gap: 6 }}><span>•</span>{p}</div>)}
        </div>
      )}
      <section>
        <h2 style={H2}>{t("automations.builder.theyGet", "They will get")}</h2>
        <DmComposer draft={draft} onChange={(p) => dispatch({ type: "patch", patch: p })} />
      </section>
      <section>
        <h2 style={H2}>{t("automations.builder.advanced", "Advanced")}</h2>
        <Field label={t("automations.builder.cooldown", "Cooldown per person")} hint={t("automations.builder.cooldownHint", "hours · 0 = off")}>
          <TextInput type="number" min={0} max={720} value={draft.cooldown_hours} onChange={(e) => dispatch({ type: "patch", patch: { cooldown_hours: Math.max(0, Math.min(720, Number(e.target.value) || 0)) } })} />
        </Field>
        <div style={{ ...HINT, marginTop: -8 }}>{t("automations.builder.cooldownBlurb", "One message per person inside the window, whichever trigger fired — so a \"DM contains any word\" trigger doesn't answer every follow-up.")}</div>
      </section>
    </div>
  );
}
