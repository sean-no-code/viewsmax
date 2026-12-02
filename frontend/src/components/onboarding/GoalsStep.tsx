import { useState } from "react";
import {
  Briefcase,
  CalendarCheck,
  Clapperboard,
  DollarSign,
  LayoutGrid,
  Lightbulb,
  Link2,
  Loader2,
  Scissors,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { viewsMaxApi } from "@/lib/api-service";
import {
  GOALS,
  MAX_GOALS,
  NOTE_MAX_LENGTH,
  PERSONAS,
  type OnboardingGoal,
  type OnboardingPersona,
  type OnboardingProfile,
} from "@/lib/onboarding";

interface GoalsStepProps {
  onSaved: (profile: OnboardingProfile) => void | Promise<void>;
}

// Each question has its own accent so the two chip groups read apart:
// persona in red, goals in volt (the brand's second colour).
type Accent = "red" | "volt";

const ACCENT: Record<Accent, { solid: string; onSolid: string; tint: string; ink: string }> = {
  red: { solid: "var(--vm-red)", onSolid: "var(--fg-on-red)", tint: "var(--vm-red-tint-l)", ink: "var(--vm-red-deep)" },
  volt: { solid: "var(--vm-volt)", onSolid: "var(--fg-on-volt)", tint: "var(--vm-volt-tint-l)", ink: "var(--vm-volt-deep)" },
};

const PERSONA_ICONS: Record<OnboardingPersona, LucideIcon> = {
  creator: UserRound,
  ai_creator: Clapperboard,
  clipper: Scissors,
  affiliate: Link2,
  business: Store,
  agency: Briefcase,
  other: Sparkles,
};

const GOAL_ICONS: Record<OnboardingGoal, LucideIcon> = {
  grow_audience: TrendingUp,
  proven_ideas: Lightbulb,
  post_consistently: CalendarCheck,
  monetize_deals: DollarSign,
  sell_product: ShoppingBag,
  get_leads: Users,
  manage_accounts: LayoutGrid,
  other: Sparkles,
};

const Chip = ({
  accent,
  icon: Icon,
  selected,
  disabled,
  onClick,
  children,
}: {
  accent: Accent;
  icon: LucideIcon;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => {
  const a = ACCENT[accent];
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className="ow-chip"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        borderRadius: "var(--r-pill)",
        padding: "8px 14px 8px 11px",
        fontFamily: "var(--font-body)",
        fontSize: 14,
        fontWeight: 600,
        lineHeight: 1.2,
        textAlign: "left",
        cursor: disabled ? "default" : "pointer",
        background: selected ? a.solid : "var(--paper-0)",
        color: selected ? a.onSolid : "var(--ink-on-paper-1)",
        border: `1px solid ${selected ? a.solid : "var(--line-2)"}`,
        boxShadow: selected ? "0 4px 14px -6px rgba(0,0,0,.35)" : "none",
        opacity: disabled && !selected ? 0.45 : 1,
        transition: "all 150ms var(--ease-out, cubic-bezier(.2,.7,.2,1))",
      }}
    >
      <Icon size={15} strokeWidth={2.25} style={{ color: selected ? a.onSolid : a.ink, flexShrink: 0 }} aria-hidden />
      {children}
    </button>
  );
};

const fieldStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  marginTop: 8,
  padding: "10px 12px",
  fontFamily: "var(--font-body)",
  fontSize: 14,
  color: "var(--ink-on-paper-1)",
  background: "var(--paper-0)",
  border: "1px solid var(--line-2)",
  borderRadius: "var(--r-md)",
  outline: "none",
};

// Numbered question header: the badge stays beside the first line of the
// label on narrow screens; only the text wraps.
const Heading = ({ n, bg, ink, label, hint }: { n: number; bg: string; ink: string; label: React.ReactNode; hint: string }) => (
  <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
    <span
      aria-hidden
      style={{
        width: 20,
        height: 20,
        marginTop: 1,
        flexShrink: 0,
        borderRadius: 999,
        background: bg,
        color: ink,
        fontSize: 11,
        fontWeight: 800,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {n}
    </span>
    <div style={{ fontSize: 15, lineHeight: "22px" }}>
      <span style={{ fontWeight: 700 }}>{label}</span>
      <span style={{ fontSize: 12, color: "var(--ink-on-paper-3)", marginLeft: 8, whiteSpace: "nowrap" }}>{hint}</span>
    </div>
  </div>
);

const Section = ({ n, accent, title, hint, children }: { n: number; accent: Accent; title: string; hint: string; children: React.ReactNode }) => (
  <div style={{ marginTop: 18 }}>
    <Heading n={n} bg={ACCENT[accent].tint} ink={ACCENT[accent].ink} label={title} hint={hint} />
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>{children}</div>
  </div>
);

/**
 * First onboarding step. Who they are (one), what they want (up to three)
 * and a sentence in their own words (optional). Saved with
 * POST /api/onboarding/profile; the parent moves on from onSaved.
 */
const GoalsStep = ({ onSaved }: GoalsStepProps) => {
  const { t } = useTranslation();
  const [persona, setPersona] = useState<OnboardingPersona | null>(null);
  const [personaOther, setPersonaOther] = useState("");
  const [goals, setGoals] = useState<OnboardingGoal[]>([]);
  const [goalsOther, setGoalsOther] = useState("");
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
    <div
      style={{
        // A warm wash at the top so the card isn't flat white on grey.
        background: "linear-gradient(180deg, var(--vm-red-tint-l) 0%, var(--paper-0) 38%)",
        border: "1px solid var(--line-1)",
        borderRadius: "var(--r-lg)",
        padding: "clamp(18px, 4vw, 28px)",
        boxShadow: "0 18px 50px -30px rgba(0,0,0,.25)",
      }}
    >
      <style>{`
        .ow-chip:hover:not(:disabled):not([aria-pressed="true"]) { border-color: var(--ink-on-paper-3); background: var(--paper-1); }
      `}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, letterSpacing: "-.01em" }}>
          {t("onboarding.goals.title", "What are you here to do?")}
        </div>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: ".02em",
            textTransform: "uppercase",
            padding: "3px 9px",
            borderRadius: 999,
            background: "var(--vm-volt-tint-l)",
            color: "var(--vm-volt-deep)",
          }}
        >
          {t("onboarding.goals.badge", "30 seconds")}
        </span>
      </div>
      <div style={{ fontSize: 13, color: "var(--ink-on-paper-2)", marginTop: 4 }}>
        {t("onboarding.goals.description", "Your answers shape what we recommend for you, and what we build next.")}
      </div>

      <Section n={1} accent="red" title={t("onboarding.goals.persona.title", "Who are you?")} hint={t("onboarding.goals.pickOne", "Pick one")}>
        {PERSONAS.map((p) => (
          <Chip key={p} accent="red" icon={PERSONA_ICONS[p]} selected={persona === p} onClick={() => setPersona(p)}>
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
        n={2}
        accent="volt"
        title={t("onboarding.goals.goals.title", "What do you want to achieve?")}
        hint={t("onboarding.goals.pickUpTo", "Pick up to {{count}}", { count: MAX_GOALS })}
      >
        {GOALS.map((g) => (
          <Chip key={g} accent="volt" icon={GOAL_ICONS[g]} selected={goals.includes(g)} disabled={goalsFull && !goals.includes(g)} onClick={() => toggleGoal(g)}>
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

      <div style={{ marginTop: 18 }}>
        <Heading
          n={3}
          bg="var(--paper-3)"
          ink="var(--ink-on-paper-2)"
          label={<label htmlFor="onboarding-note">{t("onboarding.goals.note.title", "What would make ViewsMax a win for you in the next 90 days?")}</label>}
          hint={t("onboarding.goals.optional", "Optional")}
        />
        <div style={{ position: "relative" }}>
          <textarea
            id="onboarding-note"
            rows={2}
            style={{ ...fieldStyle, marginTop: 10, minHeight: 58, resize: "vertical", paddingRight: 64 }}
            maxLength={NOTE_MAX_LENGTH}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("onboarding.goals.note.placeholder", "A sentence or two in your own words")}
          />
          <div style={{ position: "absolute", right: 10, bottom: 10, fontSize: 11, color: "var(--ink-on-paper-3)" }}>
            {note.length}/{NOTE_MAX_LENGTH}
          </div>
        </div>
      </div>

      <button
        className="ow-pill"
        type="button"
        disabled={!canContinue}
        onClick={submit}
        style={{
          width: "100%",
          marginTop: 16,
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
