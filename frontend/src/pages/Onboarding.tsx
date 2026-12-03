import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { viewsMaxApi } from "@/lib/api-service";
import { skipsCardStep } from "@/lib/access";
import { landingFor, type OnboardingProfile } from "@/lib/onboarding";
import ConnectAccounts from "@/components/ConnectAccounts";
import GoalsStep from "@/components/onboarding/GoalsStep";
import TrialCheckout from "@/components/onboarding/TrialCheckout";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

type Step = "goals" | "connect" | "trial";

const stepList = (t: TFunction): { key: Step; label: string }[] => [
  { key: "goals", label: t("onboarding.steps.goals", "Your goals") },
  { key: "connect", label: t("onboarding.steps.connect", "Connect accounts") },
  { key: "trial", label: t("onboarding.steps.trial", "Choose your plan") },
];

const pillStyle: React.CSSProperties = {
  background: "var(--vm-red)",
  color: "#fff",
  border: "none",
  borderRadius: "var(--r-pill)",
  padding: "13px 24px",
  fontFamily: "var(--font-body)",
  fontWeight: 700,
  fontSize: 15,
  cursor: "pointer",
};

const Onboarding = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, refreshUser, signOut } = useAuth();
  const [step, setStep] = useState<Step>("goals");
  const [hasConnection, setHasConnection] = useState((user?.connections_count ?? 0) > 0);
  // The goals step (persona, goals) comes first and is answered once; a user
  // who has answered it (payload or this session) resumes past it, and the
  // persona picks the page they land on when onboarding completes.
  const [profile, setProfile] = useState<OnboardingProfile | null>(user?.onboarding_profile ?? null);
  const [finishing, setFinishing] = useState(false);
  // Guard so the "all prerequisites already met" auto-complete only fires once.
  const autoCompleted = useRef(false);

  // Derive the starting step from the user's current state (reload mid-flow
  // resumes; an already-subscribed user completes immediately).
  // Everyone adds a card here (the free window is that plan's trial), except an
  // admin-created promotional customer with an open window, and — in a card-free
  // trial (SIGNUP_CARD_REQUIRED=false) — any signup whose window is still open:
  // they see the connect step and skip the card step. The card comes when the
  // window closes and the account is sent to Billing.
  const promoOnly = skipsCardStep(user);

  useEffect(() => {
    if (!user) return;
    const connected = (user.connections_count ?? 0) > 0;
    const subscribed = !!user.has_active_plan || promoOnly;
    setHasConnection(connected);

    // Goals first, whatever else is already in place.
    if (!profile) {
      setStep("goals");
      return;
    }

    // A card-backed plan is the only hard requirement; connecting is optional.
    // Card-backed subscribers finish at once; promo users finish once connected.
    if (subscribed && (!promoOnly || connected)) {
      if (!autoCompleted.current) {
        autoCompleted.current = true;
        void finishOnboarding();
      }
    } else if (connected) {
      setStep("trial");
    } else {
      setStep("connect");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profile]);

  const finishOnboarding = async () => {
    setFinishing(true);
    const result = await viewsMaxApi.completeOnboarding();
    if (result.success) {
      await refreshUser();
      navigate(landingFor(profile?.persona), { replace: true });
    } else {
      setFinishing(false);
      toast.error(result.error || t("onboarding.errors.finishFailed", "Couldn't finish setup. Please try again."));
    }
  };

  const handleGoalsSaved = (saved: OnboardingProfile) => {
    // The effect above moves to the next step (or finishes) once set.
    setProfile(saved);
  };

  const handleConnectContinue = async () => {
    await refreshUser();
    if (promoOnly) await finishOnboarding();
    else setStep("trial");
  };

  const skipConnect = () => {
    if (promoOnly) void finishOnboarding();
    else setStep("trial");
  };

  const handleSubscribed = async () => {
    // TrialCheckout has already persisted the subscription + dispatched the
    // subscriptionUpdated event. Refresh so has_active_subscription is current,
    // then mark onboarding complete.
    await refreshUser();
    await finishOnboarding();
  };

  const allSteps = stepList(t);
  const steps = promoOnly ? allSteps.filter((s) => s.key !== "trial") : allSteps;
  const currentIndex = steps.findIndex((s) => s.key === step);

  if (finishing) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--paper-1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <Loader2 className="animate-spin" size={32} style={{ color: "var(--vm-red)", margin: "0 auto" }} />
          <p style={{ marginTop: 12, color: "var(--ink-on-paper-3)" }}>{t("onboarding.finishing", "Setting up your account…")}</p>
        </div>
      </div>
    );
  }

  const title = step === "trial"
    ? t("onboarding.title.trial", "Choose your plan")
    : step === "goals"
      ? t("onboarding.title.goals", "Tell us about you")
      : t("onboarding.title.setup", "Set up your account");

  return (
    <div className="onboarding-wizard" style={{ minHeight: "100vh", background: "var(--paper-1)", color: "var(--ink-on-paper-1)", fontFamily: "var(--font-body)", padding: step === "goals" ? "20px clamp(16px, 5vw, 40px) 28px" : "28px clamp(16px, 5vw, 40px) 64px" }}>
      <style>{`
        .onboarding-wizard .ow-pill { transition: all 200ms var(--ease-out, cubic-bezier(.2,.7,.2,1)); }
        .onboarding-wizard .ow-pill:hover:not(:disabled) { background: var(--vm-red-hot); }
        .onboarding-wizard .ow-pill:active:not(:disabled) { background: var(--vm-red-deep); transform: translateY(1px); }
        .onboarding-wizard .ow-pill:disabled { opacity:.5; cursor:default; }
        @media (max-width:560px){ .onboarding-wizard .ow-step-label:not([data-current]) { display:none; } }
      `}</style>
      <div style={{ maxWidth: step === "trial" ? 1180 : step === "goals" ? 860 : 640, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "clamp(28px, 7vw, 38px)", letterSpacing: "-.03em", lineHeight: 1.02, margin: 0 }}>
            {title}
          </h1>
          <a onClick={signOut} style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0, color: "var(--ink-on-paper-3)", cursor: "pointer" }}>
            {t("onboarding.logOut", "Log out")}
          </a>
        </div>

        {/* Step progress */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, margin: "22px 0 24px" }}>
          {steps.map((s, i) => {
            const isComplete = i < currentIndex;
            const isCurrent = i === currentIndex;
            return (
              <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 13,
                      fontWeight: 700,
                      boxSizing: "border-box",
                      background: isComplete ? "var(--vm-red)" : "transparent",
                      color: isComplete ? "#fff" : isCurrent ? "var(--vm-red)" : "var(--ink-on-paper-3)",
                      border: isComplete ? "none" : isCurrent ? "2px solid var(--vm-red)" : "2px solid var(--line-2)",
                    }}
                  >
                    {isComplete ? <Check size={14} strokeWidth={3} /> : i + 1}
                  </div>
                  <span className="ow-step-label" data-current={isCurrent || undefined} style={{ fontSize: 14, whiteSpace: "nowrap", fontWeight: isCurrent ? 700 : 600, color: isCurrent || isComplete ? "var(--ink-on-paper-1)" : "var(--ink-on-paper-3)" }}>
                    {s.label}
                  </span>
                </div>
                {i < steps.length - 1 && <div style={{ width: 36, height: 1, background: "var(--line-2)" }} />}
              </div>
            );
          })}
        </div>

        {step === "goals" && <GoalsStep onSaved={handleGoalsSaved} />}

        {step === "connect" && (
          <div style={{ background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: "var(--r-lg)", padding: "clamp(18px, 5vw, 32px)" }}>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 19, letterSpacing: "-.01em" }}>{t("onboarding.connect.title", "Connect your accounts")}</div>
            <div style={{ fontSize: 13, color: "var(--ink-on-paper-3)", marginTop: 2 }}>
              {t("onboarding.connect.description", "Connect at least one platform so we can analyze your content. You can always add more later.")}
            </div>
            <div style={{ margin: "24px 0" }}>
              <ConnectAccounts mode="onboarding" onAnyConnected={() => setHasConnection(true)} />
            </div>
            <button className="ow-pill" style={{ ...pillStyle, width: "100%" }} disabled={!hasConnection} onClick={handleConnectContinue}>
              {t("onboarding.connect.continue", "Continue")}
            </button>
            <button
              onClick={skipConnect}
              style={{ width: "100%", marginTop: 12, background: "transparent", border: "none", color: "var(--ink-on-paper-3)", fontSize: 14, fontWeight: 600, cursor: "pointer" }}
            >
              {t("onboarding.connect.skip", "Skip for now")}
            </button>
          </div>
        )}

        {step === "trial" && <TrialCheckout onSubscribed={handleSubscribed} />}
      </div>
    </div>
  );
};

export default Onboarding;
