import { useEffect, useState } from "react";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import type { Appearance } from "@stripe/stripe-js";
import { Check, Loader2, Lock } from "lucide-react";
import { viewsMaxApi, type PlanTier } from "@/lib/api-service";
import { sortPlansByPrice, planLimitLines, planIncludes } from "@/lib/plan-helpers";
import { isMockApi } from "@/lib/mock-api";
import { useAuth } from "@/hooks/useAuth";
import {
  activateSubscription,
  businessPurchaseError,
  checkoutCopy,
  stripePromise,
  useBusinessPurchase,
  type BusinessPurchase,
  type CheckoutCopy,
} from "@/components/StripeTrialStep";
import { ACTIVATION_FEE_USD, checkoutTerms } from "@/lib/access";
import IntervalToggle from "@/components/billing/IntervalToggle";
import { channelPrice, isPerChannelPlan, money, priceIdFor, rateLine, MIN_CHANNELS, type Interval } from "@/lib/pricing-tiers";
import { toast } from "sonner";
import i18n, { type TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";

// Onboarding step 2: everyone adds a card here (only a promotional customer
// skips it, see Onboarding). Inside the free window the card starts a trial:
// nothing charged today, the plan price when the window closes. After
// the window (reached from Billing) the plan price is charged today. Terms
// come from checkoutTerms / the backend's User::subscriptionTrialTerms.

type SubscribedResult = { stripe_subscription_id: string; status: string; current_period_end: string };

interface TrialCheckoutProps {
  onSubscribed: (result: SubscribedResult) => void;
}

/**
 * Feature bullets for a plan: the tier's limit lines followed by what that tier
 * includes — analytics on Creator and up, monetization on Agency
 * (src/lib/plan-helpers.ts).
 */
function featuresFor(plan: PlanTier, t: TFunction): string[] {
  return [...planLimitLines(t, plan), ...planIncludes(t, plan.name)];
}


/**
 * Onboarding Step 2 — "Choose plan & start trial". Plan selector + what's-included
 * summary + Stripe payment, side by side (design: Trial Checkout.dc.html).
 */
export default function TrialCheckout({ onSubscribed }: TrialCheckoutProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [plans, setPlans] = useState<PlanTier[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  // Per-channel pricing: monthly or yearly, for the channels connected in step 1 (never fewer than one).
  const [interval, setInterval] = useState<Interval>("month");
  const [channels, setChannels] = useState<number>(MIN_CHANNELS);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await viewsMaxApi.getSocialAccounts();
        if (!cancelled && res?.success && res.data) setChannels(Math.max(MIN_CHANNELS, res.data.length));
      } catch (_e) { /* one channel, the minimum billed */ }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await viewsMaxApi.getPlans();
      if (cancelled) return;
      if (res.success && res.data) {
        const paid = sortPlansByPrice(res.data.filter((p) => Number(p.price) > 0));
        setPlans(paid);
        setSelectedId((prev) => prev ?? paid[0]?.id ?? null);
      } else {
        toast.error(res.error || i18n.t("trial.checkout.errors.loadPlans", "Failed to load plans"));
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = plans.find((p) => p.id === selectedId) ?? null;

  // What a plan costs at the chosen interval for the user's channels (a flat plan keeps its monthly price).
  const totalFor = (p: PlanTier): number => channelPrice(p, interval, channels) ?? Number(p.price);
  const suffixFor = (p: PlanTier): string =>
    isPerChannelPlan(p) && interval === "year" ? t("trial.checkout.perYearSuffix", "/yr") : t("trial.checkout.perMonthSuffix", "/mo");
  const selPrice = selected ? totalFor(selected) : 0;
  const selSuffix = selected ? suffixFor(selected) : t("trial.checkout.perMonthSuffix", "/mo");
  const selYearly = !!selected && isPerChannelPlan(selected) && interval === "year";
  // Trial copy while the free window is open; null once the plan price is due today.
  const terms = checkoutTerms(user);
  const trialCopy = terms.kind === "window" ? checkoutCopy(terms, t) : null;
  const dueToday = trialCopy ? ACTIVATION_FEE_USD : selPrice;
  const anyPerChannel = plans.some(isPerChannelPlan);

  return (
    <div className="trial-checkout">
      <style>{`
        .trial-checkout .tc-grid { display:grid; grid-template-columns:320px 1fr 380px; gap:32px; align-items:stretch; }
        @media (max-width: 1024px){ .trial-checkout .tc-grid { grid-template-columns:1fr; } }
        .trial-checkout .tc-cta { transition: all 200ms var(--ease-out, cubic-bezier(.2,.7,.2,1)); }
        .trial-checkout .tc-cta:hover:not(:disabled) { background: var(--vm-red-hot); }
        .trial-checkout .tc-cta:active:not(:disabled) { background: var(--vm-red-deep); transform: translateY(1px); }
        .trial-checkout .tc-cta:disabled { opacity:.7; cursor:default; }
        .trial-checkout .tc-plan { transition: all 200ms var(--ease-out, cubic-bezier(.2,.7,.2,1)); }
        .trial-checkout .tc-banner { display:flex; align-items:center; justify-content:center; gap:28px; flex-wrap:wrap; padding:14px 22px; }
        @media (max-width:1024px){ .trial-checkout .tc-banner { display:grid; grid-template-columns:1fr 1fr; justify-items:start; gap:10px 24px; } }
        @media (max-width:640px){
          .trial-checkout .tc-banner { grid-template-columns:1fr; padding:16px 18px; gap:8px; }
          .trial-checkout .tc-grid { padding:18px !important; gap:20px; }
          .trial-checkout .tc-included { padding:18px !important; }
          .trial-checkout .tc-cta { font-size:15px !important; }
        }
      `}</style>

      {/* Billing terms banner */}
      <div
        className="tc-banner"
        style={{
          background: "var(--vm-volt-tint-l)",
          border: "1px solid var(--vm-volt)",
          borderRadius: "var(--r-lg)",
          marginBottom: 20,
        }}
      >
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, letterSpacing: "-.01em", color: "var(--ink-on-paper-1)" }}>
          {anyPerChannel ? t("trial.checkout.banner.perChannelBilling", "Pay per connected channel") : t("trial.checkout.banner.simpleBilling", "Simple monthly billing")}
        </span>
        <span style={{ fontSize: 14, color: "var(--ink-on-paper-2)" }}>
          {trialCopy
            ? <strong style={{ color: "var(--ink-on-paper-1)" }}>{trialCopy.banner?.title}</strong>
            : selYearly
              ? <Trans i18nKey="trial.checkout.banner.chargedTodayYearly" defaults="Charged <0>today</0>, then yearly" components={[<strong style={{ color: "var(--ink-on-paper-1)" }} />]} />
              : <Trans i18nKey="trial.checkout.banner.chargedToday" defaults="Charged <0>today</0>, then monthly" components={[<strong style={{ color: "var(--ink-on-paper-1)" }} />]} />}
        </span>
        <span style={{ fontSize: 14, color: "var(--ink-on-paper-2)" }}>
          <Trans i18nKey="trial.checkout.banner.cancelAnytime" defaults="Cancel anytime from <0>Settings</0>" components={[<strong style={{ color: "var(--ink-on-paper-1)" }} />]} />
        </span>
        <span style={{ fontSize: 14, color: "var(--ink-on-paper-2)" }}>
          <Trans i18nKey="trial.checkout.banner.changePlans" defaults="Change plans <0>anytime</0>" components={[<strong style={{ color: "var(--ink-on-paper-1)" }} />]} />
        </span>
      </div>

      <div
        className="tc-grid"
        style={{
          background: "var(--paper-0)",
          border: "1px solid var(--line-1)",
          borderRadius: "var(--r-lg)",
          padding: 32,
        }}
      >
        {/* LEFT — plan selector */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 19, letterSpacing: "-.01em", color: "var(--ink-on-paper-1)" }}>
              {t("trial.checkout.yourPlan", "Your plan")}
            </div>
            <div style={{ fontSize: 13, color: "var(--ink-on-paper-3)", marginTop: 2 }}>{t("trial.checkout.upgradeAnytime", "Upgrade or downgrade anytime.")}</div>
          </div>

          {anyPerChannel && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <IntervalToggle value={interval} onChange={setInterval} />
              <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-3)" }}>
                {t("trial.checkout.pricedForChannels", { count: channels, defaultValue_one: "Priced for your {{count}} connected channel. Connect more later and they're added, prorated.", defaultValue_other: "Priced for your {{count}} connected channels. Connect more later and they're added, prorated." })}
              </div>
            </div>
          )}

          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "30px 0" }}>
              <Loader2 className="animate-spin" size={22} style={{ color: "var(--ink-on-paper-3)" }} />
            </div>
          ) : (
            plans.map((p) => {
              const on = p.id === selectedId;
              const popular = p.name?.toLowerCase() === "creator";
              return (
                <div
                  key={p.id}
                  className="tc-plan"
                  onClick={() => setSelectedId(p.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSelectedId(p.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "14px 16px",
                    borderRadius: "var(--r-md)",
                    cursor: "pointer",
                    background: on ? "var(--paper-0)" : "var(--paper-1)",
                    border: on ? "2px solid var(--vm-red)" : "1px solid var(--line-1)",
                    boxShadow: on ? "0 0 0 3px rgba(255,31,61,.12)" : "none",
                    margin: on ? 0 : 1,
                  }}
                >
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 999,
                      flexShrink: 0,
                      boxSizing: "border-box",
                      background: "#fff",
                      border: on ? "6px solid var(--vm-red)" : "2px solid var(--line-2)",
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--ink-on-paper-1)" }}>
                        {p.display_name}
                      </span>
                      {popular && (
                        <span
                          style={{
                            background: "var(--vm-red)",
                            color: "#fff",
                            fontFamily: "var(--font-mono)",
                            fontSize: 10,
                            fontWeight: 700,
                            letterSpacing: ".1em",
                            padding: "3px 8px",
                            borderRadius: 999,
                          }}
                        >
                          {t("trial.checkout.popular", "POPULAR")}
                        </span>
                      )}
                    </div>
                    {p.description && (
                      <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-3)", marginTop: 2 }}>{p.description}</div>
                    )}
                  </div>
                  <div style={{ textAlign: "right", whiteSpace: "nowrap" }} data-testid={`trial-plan-price-${p.name}`}>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, letterSpacing: "-.02em", color: "var(--ink-on-paper-1)" }}>
                      {money(totalFor(p))}
                    </span>
                    <span style={{ fontSize: 12, color: "var(--ink-on-paper-3)" }}>{suffixFor(p)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* MIDDLE — what's included */}
        <div
          className="tc-included"
          style={{
            background: "var(--paper-1)",
            border: "1px solid var(--line-1)",
            borderRadius: "var(--r-lg)",
            padding: 26,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--ink-on-paper-3)" }}>
            {t("trial.checkout.whatsIncluded", "What's included")}
          </div>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 26, letterSpacing: "-.02em", marginTop: 8, color: "var(--ink-on-paper-1)" }}>
            {selected?.display_name ?? "—"}
          </div>
          {selected?.description && (
            <div style={{ fontSize: 14, color: "var(--ink-on-paper-2)", marginTop: 4 }}>{selected.description}</div>
          )}
          {selected && isPerChannelPlan(selected) && (
            <div style={{ fontSize: 13, color: "var(--ink-on-paper-3)", marginTop: 6 }}>{rateLine(selected, interval)}</div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 22 }}>
            {selected &&
              featuresFor(selected, t).map((f) => (
                <div key={f} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Check size={18} strokeWidth={2.5} style={{ color: "var(--vm-red)", flexShrink: 0 }} />
                  <span style={{ fontSize: 15, color: "var(--ink-on-paper-1)" }}>{f}</span>
                </div>
              ))}
          </div>
          <div style={{ borderTop: "1px solid var(--line-1)", marginTop: 24, paddingTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
              <span style={{ color: "var(--ink-on-paper-2)" }}>{t("trial.checkout.dueToday", "Due today")}</span>
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 15, color: "var(--ink-on-paper-1)" }}>${dueToday.toFixed(2)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "2px 12px", fontSize: 13, color: "var(--ink-on-paper-3)" }}>
              <span>{selYearly ? t("trial.checkout.renewsYearly", "Renews yearly") : t("trial.checkout.renewsMonthly", "Renews monthly")}</span>
              <span style={{ fontFamily: "var(--font-mono)" }}>
                {selected && isPerChannelPlan(selected)
                  ? t("trial.checkout.priceForChannels", { count: channels, price: `${money(selPrice)}${selSuffix}`, defaultValue_one: "{{price}} for {{count}} channel", defaultValue_other: "{{price}} for {{count}} channels" })
                  : t("trial.checkout.pricePerMonth", "${{price}}/mo", { price: selPrice })}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT — payment */}
        <PaymentColumn priceId={(selected ? priceIdFor(selected, interval) ?? selected.stripe_price_id : null) ?? undefined} price={selPrice} trialCopy={trialCopy} onSubscribed={onSubscribed} />
      </div>
    </div>
  );
}

// ---- Payment column ------------------------------------------------------

const stripeAppearance: Appearance = {
  theme: "stripe",
  variables: {
    colorPrimary: "#FF1F3D",
    colorText: "#0A0A0C",
    colorTextPlaceholder: "#B3B3BE",
    colorDanger: "#D60B27",
    fontFamily: "'Hanken Grotesk', system-ui, sans-serif",
    borderRadius: "12px",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": { border: "1px solid #D2D2CA", boxShadow: "none", padding: "11px 14px" },
    ".Input:focus": { border: "1px solid #FF1F3D", boxShadow: "0 0 0 3px rgba(255,31,61,.15)" },
    ".Label": { fontWeight: "600", color: "#45454D" },
  },
};

const paymentCardStyle: React.CSSProperties = {
  background: "var(--paper-0)",
  border: "1px solid var(--ink-on-paper-1)",
  borderRadius: "var(--r-lg)",
  boxShadow: "var(--hard)",
  padding: 26,
  display: "flex",
  flexDirection: "column",
  gap: 16,
};

interface PaymentColumnProps {
  priceId?: string;
  price: number;
  /** Trial wording while the free window is open; null when the plan price is due today. */
  trialCopy: CheckoutCopy | null;
  onSubscribed: (result: SubscribedResult) => void;
}

function PaymentColumn({ priceId, price, trialCopy, onSubscribed }: PaymentColumnProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isMockApi()) return;
    if (!stripePromise) {
      setError(i18n.t("trial.checkout.errors.notConfigured", "Payments are not configured. Please contact support."));
      return;
    }
    (async () => {
      const res = await viewsMaxApi.createStripeSetupIntent();
      if (res.success && res.data?.client_secret) setClientSecret(res.data.client_secret);
      else setError(res.error || i18n.t("trial.checkout.errors.loadPaymentForm", "Couldn't load the payment form. Please try again."));
    })();
  }, []);

  return (
    <div style={paymentCardStyle}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 19, letterSpacing: "-.01em", color: "var(--ink-on-paper-1)" }}>
          {t("trial.checkout.paymentDetails", "Payment details")}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--ink-on-paper-3)" }}>
          <Lock size={13} /> {t("trial.checkout.encrypted", "Encrypted")}
        </div>
      </div>

      {isMockApi() ? (
        <MockPaymentForm priceId={priceId} price={price} trialCopy={trialCopy} onSubscribed={onSubscribed} />
      ) : error ? (
        <p style={{ padding: "24px 0", textAlign: "center", fontSize: 14, color: "var(--vm-red-deep)" }}>{error}</p>
      ) : !clientSecret || !stripePromise ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "40px 0" }}>
          <Loader2 className="animate-spin" size={24} style={{ color: "var(--ink-on-paper-3)" }} />
        </div>
      ) : (
        <Elements stripe={stripePromise} options={{ clientSecret, appearance: stripeAppearance }}>
          <CardForm priceId={priceId} price={price} trialCopy={trialCopy} onSubscribed={onSubscribed} email={user?.email} />
        </Elements>
      )}
    </div>
  );
}

const ctaStyle: React.CSSProperties = {
  width: "100%",
  background: "var(--vm-red)",
  color: "#fff",
  border: "none",
  borderRadius: "var(--r-pill)",
  padding: "15px 24px",
  fontFamily: "var(--font-body)",
  fontWeight: 700,
  fontSize: 16,
  cursor: "pointer",
};

/** "7" or "29.50": the dollars after the "$" the copy already carries. */
const formatPrice = (price: number): string => (Number.isInteger(price) ? String(price) : price.toFixed(2));

const reassurance = (price: number, trialCopy: CheckoutCopy | null, t: TFunction) => (
  <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-3)", textAlign: "center", lineHeight: 1.5 }}>
    {trialCopy
      ? trialCopy.note
      : t("trial.checkout.reassurance", "Your card is charged ${{price}} today, then monthly. Cancel in one click from Settings — no calls, no forms.", { price: formatPrice(price) })}
  </div>
);

// "I'm purchasing as a business" in this screen's paper theme (the logic is
// shared with the Checkout page: useBusinessPurchase in StripeTrialStep).
function BusinessFields({ business }: { business: BusinessPurchase }) {
  const { t } = useTranslation();
  const inputStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    fontSize: 14,
    fontFamily: "var(--font-body)",
    color: "var(--ink-on-paper-1)",
    background: "var(--paper-0)",
    border: "1px solid var(--line-2)",
    borderRadius: "var(--r-md)",
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "var(--ink-on-paper-1)", cursor: "pointer" }}>
        <input
          type="checkbox"
          style={{ width: 16, height: 16, accentColor: "var(--vm-red)" }}
          checked={business.isBusiness}
          onChange={(e) => business.setIsBusiness(e.target.checked)}
        />
        {t("checkout.payment.business.toggle", "I'm purchasing as a business")}
      </label>
      {business.isBusiness && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label htmlFor="business-name" style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-on-paper-2)" }}>
            {t("checkout.payment.business.nameLabel", "Business name")}
          </label>
          <input
            id="business-name"
            autoComplete="organization"
            maxLength={120}
            placeholder={t("checkout.payment.business.namePlaceholder", "Shown on your invoices")}
            value={business.businessName}
            onChange={(e) => business.setBusinessName(e.target.value)}
            style={inputStyle}
          />
          <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-3)" }}>
            {t("checkout.payment.business.hint", "Your invoices are emailed to you and carry this name.")}
          </div>
        </div>
      )}
    </div>
  );
}

function CardForm({ priceId, price, trialCopy, onSubscribed, email }: PaymentColumnProps & { email?: string }) {
  const { t } = useTranslation();
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const business = useBusinessPurchase();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    const blocked = businessPurchaseError(business);
    if (blocked) {
      toast.error(blocked);
      return;
    }
    setSubmitting(true);
    try {
      const { error, setupIntent } = await stripe.confirmSetup({ elements, redirect: "if_required" });
      if (error) {
        toast.error(error.message || t("trial.checkout.errors.cardNotSaved", "Card couldn't be saved. Please try again."));
        setSubmitting(false);
        return;
      }
      const paymentMethodId =
        typeof setupIntent?.payment_method === "string" ? setupIntent.payment_method : setupIntent?.payment_method?.id;
      if (!paymentMethodId) {
        toast.error(t("trial.checkout.errors.noPaymentMethod", "Couldn't read your payment method. Please try again."));
        setSubmitting(false);
        return;
      }
      const ok = await activateSubscription(paymentMethodId, onSubscribed, priceId, business.nameToSend);
      if (!ok) setSubmitting(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("trial.checkout.errors.generic", "Something went wrong."));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <PaymentElement
        options={{ layout: "tabs", wallets: { link: "auto" }, ...(email ? { defaultValues: { billingDetails: { email } } } : {}) }}
      />
      <BusinessFields business={business} />
      <button type="submit" className="tc-cta" style={ctaStyle} disabled={!stripe || submitting}>
        {submitting ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
            <Loader2 className="animate-spin" size={16} /> {trialCopy ? trialCopy.busy : t("trial.checkout.subscribing", "Subscribing…")}
          </span>
        ) : (
          trialCopy ? trialCopy.cta : t("trial.checkout.subscribeCta", "Subscribe — ${{price}} today", { price: formatPrice(price) })
        )}
      </button>
      {reassurance(price, trialCopy, t)}
    </form>
  );
}

function MockPaymentForm({ priceId, price, trialCopy, onSubscribed }: PaymentColumnProps) {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const business = useBusinessPurchase();
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const blocked = businessPurchaseError(business);
    if (blocked) {
      toast.error(blocked);
      return;
    }
    setSubmitting(true);
    const ok = await activateSubscription("pm_mock", onSubscribed, priceId, business.nameToSend);
    if (!ok) setSubmitting(false);
  };
  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ background: "var(--paper-1)", border: "1px solid var(--line-1)", borderRadius: "var(--r-md)", padding: 14, fontSize: 13, color: "var(--ink-on-paper-3)" }}>
        {t("trial.checkout.mock.notice", "Demo mode — no real card is collected. Click below to simulate adding a card and subscribing.")}
      </div>
      <BusinessFields business={business} />
      <button type="submit" className="tc-cta" style={ctaStyle} disabled={submitting}>
        {submitting ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, justifyContent: "center" }}>
            <Loader2 className="animate-spin" size={16} /> {trialCopy ? trialCopy.busy : t("trial.checkout.subscribing", "Subscribing…")}
          </span>
        ) : (
          trialCopy
            ? t("checkout.payment.mock.cta", "{{cta}} (mock)", { cta: trialCopy.cta })
            : t("trial.checkout.mock.subscribeCta", "Subscribe — ${{price}} today (mock)", { price: formatPrice(price) })
        )}
      </button>
      {reassurance(price, trialCopy, t)}
    </form>
  );
}
