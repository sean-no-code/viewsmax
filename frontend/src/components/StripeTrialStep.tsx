import { useEffect, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { viewsMaxApi } from "@/lib/api-service";
import { isMockApi } from "@/lib/mock-api";
import { useAuth } from "@/hooks/useAuth";
import TrialBanner from "@/components/TrialBanner";
import { checkoutTerms, type CheckoutTerms } from "@/lib/access";
import { toast } from "sonner";
import i18n, { type TFunction } from "i18next";
import { useTranslation } from "react-i18next";

const PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
// Created once at module scope. Null if the key is missing (guarded below).
// Exported so the onboarding Trial Checkout screen can reuse the same instance.
export const stripePromise = PUBLISHABLE_KEY ? loadStripe(PUBLISHABLE_KEY) : null;

interface StripeTrialStepProps {
  onSubscribed: (result: {
    stripe_subscription_id: string;
    status: string;
    current_period_end: string;
  }) => void;
  // Stripe price id of the tier the user selected; forwarded to the backend so
  // the subscription is created on the right plan (not the trial default).
  priceId?: string;
}

const fmtDate = (at: number) => new Date(at).toLocaleDateString([], { day: "numeric", month: "short" });

// Payment-step copy for each case of checkoutTerms: a card added during the
// free window (nothing charged today, the plan price when it closes), or one
// added at any other time (the plan price today). The same keys are used by
// the onboarding Trial Checkout so the wording stays identical.
export function checkoutCopy(terms: CheckoutTerms, t: TFunction) {
  if (terms.kind === "window") {
    const until = fmtDate(terms.chargeAt);
    return {
      cta: t("checkout.payment.window.cta", "Start free trial — nothing charged today"),
      busy: t("checkout.payment.window.busy", "Starting trial…"),
      lead: t("checkout.payment.window.lead", "Nothing charged today."),
      note: t("checkout.payment.window.note", "Your card is saved but not charged. Your free trial runs until {{date}} and your plan isn't charged before then. Cancel anytime.", { date: until }),
      banner: {
        title: t("trial.banner.title", "Free until {{date}} · nothing charged today", { date: until }),
        text: t("trial.banner.text", "Nothing is charged before {{date}}. Cancel anytime.", { date: until }),
      },
    };
  }
  return {
    cta: t("checkout.payment.chargeNow.cta", "Subscribe now"),
    busy: t("checkout.payment.chargeNow.busy", "Subscribing…"),
    lead: t("checkout.payment.chargeNow.lead", "Charged today."),
    note: t("checkout.payment.chargeNow.note", "Your card is charged now and then monthly. Cancel anytime."),
    banner: null,
  };
}

export type CheckoutCopy = ReturnType<typeof checkoutCopy>;

// "I'm purchasing as a business" on the card step. The name is put on the
// Stripe customer (so on every invoice) and is what gets the customer the
// invoice email; a personal purchase sends nothing. Shared by every card form
// (this page, the onboarding Trial Checkout, and their demo-mode twins).
export function useBusinessPurchase() {
  const [isBusiness, setIsBusiness] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const name = businessName.trim();
  return {
    isBusiness,
    setIsBusiness,
    businessName,
    setBusinessName,
    /** Ticked without a name: the submit must stop and say so. */
    missingName: isBusiness && !name,
    /** What to send with the subscribe call; undefined for a personal purchase. */
    nameToSend: isBusiness && name ? name : undefined,
  };
}

export type BusinessPurchase = ReturnType<typeof useBusinessPurchase>;

// Returns the toast to show, or null when the submit may go ahead.
export const businessPurchaseError = (business: BusinessPurchase): string | null =>
  business.missingName ? i18n.t("checkout.payment.errors.businessName", "Enter your business name.") : null;

// The checkbox and, once ticked, the business name, styled for this page's
// shadcn card. The onboarding Trial Checkout renders its own paper-themed copy.
export const BusinessPurchaseFields = ({ business }: { business: BusinessPurchase }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4"
          style={{ accentColor: "var(--vm-red)" }}
          checked={business.isBusiness}
          onChange={(e) => business.setIsBusiness(e.target.checked)}
        />
        {t("checkout.payment.business.toggle", "I'm purchasing as a business")}
      </label>
      {business.isBusiness && (
        <div className="space-y-1.5">
          <Label htmlFor="business-name">{t("checkout.payment.business.nameLabel", "Business name")}</Label>
          <Input
            id="business-name"
            autoComplete="organization"
            maxLength={120}
            placeholder={t("checkout.payment.business.namePlaceholder", "Shown on your invoices")}
            value={business.businessName}
            onChange={(e) => business.setBusinessName(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {t("checkout.payment.business.hint", "Your invoices are emailed to you and carry this name.")}
          </p>
        </div>
      )}
    </div>
  );
};

// Shared: create the trial subscription, persist it in the shape useUserRole
// expects, and notify the parent. Returns true on success.
// Exported for reuse by the onboarding Trial Checkout screen.
export const activateSubscription = async (
  paymentMethodId: string,
  onSubscribed: StripeTrialStepProps["onSubscribed"],
  priceId?: string,
  businessName?: string
): Promise<boolean> => {
  const result = await viewsMaxApi.createStripeSubscription(paymentMethodId, priceId, businessName);
  if (!result.success || !result.data) {
    toast.error(result.error || i18n.t("checkout.payment.errors.subscribeFailed", "Couldn't start your subscription. Please try again."));
    return false;
  }

  const sub = result.data;
  localStorage.setItem(
    "active_subscription",
    JSON.stringify({
      subscriptionId: sub.stripe_subscription_id,
      details: { status: sub.status, plan_id: sub.plan_id },
      cancelled_at: null,
      expires_at: sub.current_period_end,
      createdAt: Date.now(),
    })
  );
  window.dispatchEvent(new CustomEvent("subscriptionUpdated"));
  toast.success(
    sub.status === "trialing"
      ? i18n.t("checkout.payment.toast.trialStarted", "You're all set — your free trial has started!")
      : i18n.t("checkout.payment.toast.subscriptionActive", "You're all set — your subscription is active!")
  );
  onSubscribed(sub);
  return true;
};

// Demo-mode card form: skips Stripe Elements entirely (no publishable key
// needed) and activates a mock subscription.
const MockCardForm = ({ onSubscribed, priceId, copy }: StripeTrialStepProps & { copy: CheckoutCopy }) => {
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
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-md border bg-muted/40 p-4 text-sm text-muted-foreground">
        {t("checkout.payment.mock.notice", "Demo mode — no real card is collected. Click below to simulate adding a card and starting the trial.")}
      </div>
      <BusinessPurchaseFields business={business} />
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> {copy.busy}
          </>
        ) : (
          t("checkout.payment.mock.cta", "{{cta}} (mock)", { cta: copy.cta })
        )}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        <strong>{copy.lead}</strong> {copy.note}
      </p>
    </form>
  );
};

// Inner form — must be rendered inside <Elements> so the Stripe hooks resolve.
const CardForm = ({ onSubscribed, priceId, email, copy }: StripeTrialStepProps & { email?: string; copy: CheckoutCopy }) => {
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
      // Vault the card via the SetupIntent (no charge today). Stay in-app.
      const { error, setupIntent } = await stripe.confirmSetup({
        elements,
        redirect: "if_required",
      });

      if (error) {
        toast.error(error.message || t("checkout.payment.errors.cardNotSaved", "Card couldn't be saved. Please try again."));
        setSubmitting(false);
        return;
      }

      const paymentMethodId =
        typeof setupIntent?.payment_method === "string"
          ? setupIntent.payment_method
          : setupIntent?.payment_method?.id;

      if (!paymentMethodId) {
        toast.error(t("checkout.payment.errors.noPaymentMethod", "Couldn't read your payment method. Please try again."));
        setSubmitting(false);
        return;
      }

      // Create the trial subscription and persist it (shared with mock path).
      const ok = await activateSubscription(paymentMethodId, onSubscribed, priceId, business.nameToSend);
      if (!ok) setSubmitting(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("checkout.payment.errors.generic", "Something went wrong."));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* wallets.link: 'auto' enables Stripe Link's one-click checkout in the
          Payment Element. Prefilling the customer email lets Link recognise
          returning customers and offer their saved card for true one-click.
          Link is controlled client-side, not by the SetupIntent's
          payment_method_types. */}
      <PaymentElement
        options={{
          layout: "tabs",
          wallets: { link: "auto" },
          ...(email ? { defaultValues: { billingDetails: { email } } } : {}),
        }}
      />
      <BusinessPurchaseFields business={business} />
      <Button type="submit" className="w-full" disabled={!stripe || submitting}>
        {submitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> {copy.busy}
          </>
        ) : (
          copy.cta
        )}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        <strong>{copy.lead}</strong> {copy.note}
      </p>
    </form>
  );
};

const StripeTrialStep = ({ onSubscribed, priceId }: StripeTrialStepProps) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const copy = checkoutCopy(checkoutTerms(user), t);

  useEffect(() => {
    if (isMockApi()) return; // mock path doesn't need a SetupIntent
    if (!stripePromise) {
      setError(i18n.t("checkout.payment.errors.notConfigured", "Payments are not configured. Please contact support."));
      return;
    }
    (async () => {
      const result = await viewsMaxApi.createStripeSetupIntent();
      if (result.success && result.data?.client_secret) {
        setClientSecret(result.data.client_secret);
      } else {
        setError(result.error || i18n.t("checkout.payment.errors.loadFailed", "Couldn't load the payment form. Please try again."));
      }
    })();
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("checkout.payment.title", "Add your payment details")}</CardTitle>
        <CardDescription>
          {copy.lead} {copy.note}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {copy.banner && <TrialBanner {...copy.banner} />}
        {isMockApi() ? (
          <MockCardForm onSubscribed={onSubscribed} priceId={priceId} copy={copy} />
        ) : error ? (
          <p className="py-6 text-center text-sm text-destructive">{error}</p>
        ) : !clientSecret || !stripePromise ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <CardForm onSubscribed={onSubscribed} priceId={priceId} email={user?.email} copy={copy} />
          </Elements>
        )}
      </CardContent>
    </Card>
  );
};

export default StripeTrialStep;
