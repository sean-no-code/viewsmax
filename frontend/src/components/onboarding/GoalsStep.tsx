import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { viewsMaxApi } from "@/lib/api-service";
import {
  GOALS,
  MAX_GOALS,
  NOTE_MAX_LENGTH,
  PERSONAS,
  STAGES,
  type OnboardingGoal,
  type OnboardingPersona,
  type OnboardingProfile,
  type OnboardingStage,
} from "@/lib/onboarding";

interface GoalsStepProps {
  onSaved: (profile: OnboardingProfile) => void | Promise<void>;
}

const Chip = ({ selected, disabled, onClick, children }: { selected: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    aria-pressed={selected}
    disabled={disabled}
    onClick={onClick}
    style={{
      borderRadius: "var(--r-pill)",
      padding: "9px 14px",
      fontFamily: "var(--font-body)",
      fontSize: 14,
      fontWeight: 600,
      lineHeight: 1.2,
      textAlign: "left",
      cursor: disabled ? "default" : "pointer",
      background: selected ? "var(--vm-red)" : "var(--paper-1)",
      color: selected ? "#fff" : "var(--ink-on-paper-1)",
      border: selected ? "1px solid var(--vm-red)" : "1px solid var(--line-1)",
      opacity: disabled && !selected ? 0.45 : 1,
      transition: "all 150ms var(--ease-out, cubic-bezier(.2,.7,.2,1))",
    }}
  >
    {children}
  </button>
);

const fieldStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  marginTop: 10,
  padding: "10px 12px",
  fontFamily: "var(--font-body)",
  fontSize: 14,
  color: "var(--ink-on-paper-1)",
  background: "var(--paper-1)",
  border: "1px solid var(--line-1)",
  borderRadius: "var(--r-md)",
  outline: "none",
};

const Section = ({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) => (
  <div style={{ marginTop: 24 }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
      <div style={{ fontWeight: 700, fontSize: 15 }}>{title}</div>
      <div style={{ fontSize: 12, color: "var(--ink-on-paper-3)" }}>{hint}</div>
    </div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>{children}</div>
  </div>
);

/**
 * First onboarding step. Who they are (one), what they want (up to three),
 * audience size (optional) and a sentence in their own words (optional).
 * Saved with POST /api/onboarding/profile; the parent moves on from onSaved.
 */
const GoalsStep = ({ onSaved }: GoalsStepProps) => {
  const { t } = useTranslation();
  const [persona, setPersona] = useState<OnboardingPersona | null>(null);
  const [personaOther, setPersonaOther] = useState("");
  const [goals, setGoals] = useState<OnboardingGoal[]>([]);
  const [goalsOther, setGoalsOther] = useState("");
  const [stage, setStage] = useState<OnboardingStage | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleGoal = (goal: OnboardingGoal) => {
    setGoals((current) => {
      if (current.includes(goal)) return current.filter((g) => g !== goal);
      if (current.length >= MAX_GOALS) return current;
      return [...current, goal];
    });
  };

  const goalsFull = goals.length >= MAX_GOALS;
  const needsPersonaOther = persona === "other" && !personaOther.trim();
  const needsGoalsOther = goals.includes("other") && !goalsOther.trim();
  const canContinue = !!persona && goals.length > 0 && !needsPersonaOther && !needsGoalsOther && !saving;

  const submit = async () => {
    if (!persona || !canContinue) return;
    setSaving(true);
    const result = await viewsMaxApi.saveOnboardingProfile({
      persona,
      persona_other: persona === "other" ? personaOther.trim() : undefined,
      goals,
      goals_other: goals.includes("other") ? goalsOther.trim() : undefined,
      stage,
      note: note.trim() || undefined,
    });
    if (result.success && result.data) {
      await onSaved(result.data.profile);
    } else {
      setSaving(false);
      toast.error(result.error || t("onboarding.goals.errors.saveFailed", "Couldn't save your answers. Please try again."));
    }
  };

  return (
    <div style={{ background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: "var(--r-lg)", padding: "clamp(18px, 5vw, 32px)" }}>
      <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 19, letterSpacing: "-.01em" }}>
        {t("onboarding.goals.title", "What are you here to do?")}
      </div>
      <div style={{ fontSize: 13, color: "var(--ink-on-paper-3)", marginTop: 2 }}>
        {t("onboarding.goals.description", "Your answers shape what we recommend for you, and what we build next.")}
      </div>

      <Section title={t("onboarding.goals.persona.title", "Who are you?")} hint={t("onboarding.goals.pickOne", "Pick one")}>
        {PERSONAS.map((p) => (
          <Chip key={p} selected={persona === p} onClick={() => setPersona(p)}>
            {t(`onboarding.goals.persona.options.${p}`)}
          </Chip>
        ))}
      </Section>
      {persona === "other" && (
        <input
          style={fieldStyle}
          maxLength={120}
          value={personaOther}
          onChange={(e) => setPersonaOther(e.target.value)}
          placeholder={t("onboarding.goals.persona.otherPlaceholder", "Tell us in a few words")}
          aria-label={t("onboarding.goals.persona.otherPlaceholder", "Tell us in a few words")}
        />
      )}

      <Section
        title={t("onboarding.goals.goals.title", "What do you want to achieve?")}
        hint={t("onboarding.goals.pickUpTo", "Pick up to {{count}}", { count: MAX_GOALS })}
      >
        {GOALS.map((g) => (
          <Chip key={g} selected={goals.includes(g)} disabled={goalsFull && !goals.includes(g)} onClick={() => toggleGoal(g)}>
            {t(`onboarding.goals.goals.options.${g}`)}
          </Chip>
        ))}
      </Section>
      {goals.includes("other") && (
        <input
          style={fieldStyle}
          maxLength={120}
          value={goalsOther}
          onChange={(e) => setGoalsOther(e.target.value)}
          placeholder={t("onboarding.goals.goals.otherPlaceholder", "What else are you after?")}
          aria-label={t("onboarding.goals.goals.otherPlaceholder", "What else are you after?")}
        />
      )}

      <Section title={t("onboarding.goals.stage.title", "Where are you now?")} hint={t("onboarding.goals.optional", "Optional")}>
        {STAGES.map((s) => (
          <Chip key={s} selected={stage === s} onClick={() => setStage(stage === s ? null : s)}>
            {t(`onboarding.goals.stage.options.${s}`)}
          </Chip>
        ))}
      </Section>

      <div style={{ marginTop: 24 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
          <label htmlFor="onboarding-note" style={{ fontWeight: 700, fontSize: 15 }}>
            {t("onboarding.goals.note.title", "What would make ViewsMax a win for you in the next 90 days?")}
          </label>
          <div style={{ fontSize: 12, color: "var(--ink-on-paper-3)" }}>{t("onboarding.goals.optional", "Optional")}</div>
        </div>
        <textarea
          id="onboarding-note"
          style={{ ...fieldStyle, minHeight: 84, resize: "vertical" }}
          maxLength={NOTE_MAX_LENGTH}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t("onboarding.goals.note.placeholder", "A sentence or two in your own words")}
        />
        <div style={{ fontSize: 12, color: "var(--ink-on-paper-3)", textAlign: "right", marginTop: 4 }}>
          {note.length}/{NOTE_MAX_LENGTH}
        </div>
      </div>

      <button
        className="ow-pill"
        type="button"
        disabled={!canContinue}
        onClick={submit}
        style={{
          width: "100%",
          marginTop: 20,
          background: "var(--vm-red)",
          color: "#fff",
          border: "none",
          borderRadius: "var(--r-pill)",
          padding: "13px 24px",
          fontFamily: "var(--font-body)",
          fontWeight: 700,
          fontSize: 15,
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {saving && <Loader2 className="animate-spin" size={16} />}
        {t("onboarding.goals.continue", "Continue")}
      </button>
    </div>
  );
};

export default GoalsStep;
