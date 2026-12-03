import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, CheckCircle2, AlertTriangle, ExternalLink, BadgePercent } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Link, useNavigate } from "react-router-dom";
import { viewsMaxApi, type PlanTier, type PlanBilling, type PlanChannels, type CancellationFeedback, type RetentionOffer } from "@/lib/api-service";
import { PricingPlans, type PricingLabels, type PricingPlanCard } from "@/components/pricing/PricingPlans";
import type { Variant } from "@/pages/landing/LandingChrome";
import { cardFeatures } from "@/lib/plan-cards";
import {
	channelPrice,
	intervalOfPrice,
	isLegacyPrice,
	isPerChannelPlan,
	legacyAmountFor,
	money,
	priceIdFor,
	MIN_CHANNELS,
	PRICING_PLANS,
	YEARLY_MONTHS_FREE,
	type Interval,
} from "@/lib/pricing-tiers";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Trans, useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { checkoutTerms } from "@/lib/access";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
	findCurrentPlan,
	decidePlanCta,
	sortPlansByPrice,
	planIncludes,
	planLimitLines,
	type PlanCta,
} from "@/lib/plan-helpers";

/** Reasons offered in the cancel dialog, in display order. Values are Stripe's feedback enum. */
const CANCEL_REASONS: { value: CancellationFeedback; label: string }[] = [
	{ value: "too_expensive", label: "It's too expensive" },
	{ value: "unused", label: "I'm not using it enough" },
	{ value: "missing_features", label: "It's missing features I need" },
	{ value: "switched_service", label: "I'm switching to another tool" },
	{ value: "too_complex", label: "It's too hard to use" },
	{ value: "low_quality", label: "It doesn't work well enough" },
	{ value: "other", label: "Something else" },
];

/** The reason radio list + optional comment, shared by both cancel dialogs. */
const CancelReasonFields = ({ feedback, onFeedback, comment, onComment, disabled }: {
	feedback: CancellationFeedback | null;
	onFeedback: (value: CancellationFeedback) => void;
	comment: string;
	onComment: (value: string) => void;
	disabled: boolean;
}) => {
	const { t } = useTranslation();
	return (
		<div className="space-y-3">
			<p className="text-sm font-medium">{t("billing.plans.cancelReasonPrompt", "What's the main reason you're leaving?")}</p>
			<RadioGroup value={feedback ?? ""} onValueChange={(v) => onFeedback(v as CancellationFeedback)} disabled={disabled}>
				{CANCEL_REASONS.map((r) => (
					<div key={r.value} className="flex items-center gap-2">
						<RadioGroupItem value={r.value} id={`cancel-reason-${r.value}`} />
						<Label htmlFor={`cancel-reason-${r.value}`} className="font-normal cursor-pointer">
							{t(`billing.plans.cancelReasons.${r.value}`, r.label)}
						</Label>
					</div>
				))}
			</RadioGroup>
			<Textarea
				value={comment}
				onChange={(e) => onComment(e.target.value)}
				maxLength={1000}
				rows={3}
				disabled={disabled}
				placeholder={t("billing.plans.cancelCommentPlaceholder", "Anything else you'd like to tell us? (optional)")}
				aria-label={t("billing.plans.cancelCommentPlaceholder", "Anything else you'd like to tell us? (optional)")}
			/>
		</div>
	);
};

// The live subscription as cached in localStorage. `plan` is the row the
// subscription is on (a retired Pro included) and `billing` what it bills
// (ChannelBilling::describe on the backend): per channel at its quantity, or
// the flat amount a grandfathered subscriber keeps.
type ActiveSubscription = {
	subscriptionId: string;
	details?: { status?: string; plan_id?: string; billing_info?: { next_billing_time?: string } };
	cancelled_at?: string;
	expires_at?: string;
	createdAt?: number;
	plan?: PlanTier | null;
	billing?: PlanBilling | null;
	channels?: PlanChannels | null;
};

// Helper to get initial subscription from localStorage
const getInitialSubscription = (): ActiveSubscription | null => {
	try {
		const raw = localStorage.getItem("active_subscription");
		if (raw) {
			const subscription = JSON.parse(raw);
			if (subscription.subscriptionId) {
				return subscription;
			}
		}
	} catch (_e) { /* ignore */ }
	return null;
};

/** What identifies a cached subscription: a change in any of these is news to the rest of the app. */
const subscriptionSignature = (sub: ActiveSubscription | null): string =>
	sub ? [sub.subscriptionId, sub.details?.status, sub.details?.plan_id, sub.cancelled_at, sub.expires_at, sub.billing?.quantity, sub.billing?.interval].join("|") : "";

/** The button each plan's card carries when subscribing, as on the public pricing page. */
const SUBSCRIBE_BUTTONS: Record<string, Variant> = { starter: "outline", creator: "primary", agency: "dark" };

const ctaLabels = (t: TFunction): Record<PlanCta, string> => ({
	subscribe: t("billing.plans.ctaStartTrial", "Start Free Trial"),
	current: t("billing.plans.ctaCurrent", "Current Plan"),
	switch: t("billing.plans.ctaSwitch", "Switch to per-channel pricing"),
	upgrade: t("billing.plans.ctaUpgrade", "Upgrade"),
	downgrade: t("billing.plans.ctaDowngrade", "Downgrade"),
});

/** "/mo" or "/yr" in the UI language. */
const suffixLabel = (t: TFunction, interval: Interval | null | undefined): string =>
	interval === "year" ? t("billing.plans.perYear", "/yr") : t("billing.plans.perMonth", "/mo");


const Plans = () => {
	const { t } = useTranslation();
	const ctaLabel = ctaLabels(t);
	const navigate = useNavigate();
	const { user, refreshUser } = useAuth();
	// Free window closed: subscribing now charges today, so don't promise a trial.
	const trialUsed = checkoutTerms(user).kind === "charge-now";

	const [active, setActive] = useState(() => getInitialSubscription());
	const [plans, setPlans] = useState<PlanTier[]>([]);
	// Per-channel pricing: the interval the cards quote (the user's own once
	// known) and the channels they are priced for (the quantity billed, or the
	// accounts connected so far for someone not subscribed yet; never below 1).
	const [billingInterval, setBillingInterval] = useState<Interval>("month");
	const [channels, setChannels] = useState<number>(MIN_CHANNELS);
	// The −/+ stepper: what the cards would cost at another channel count. Null
	// follows `channels`. Only the cards use it: checkout and the confirmation
	// dialogs quote what is billed, which is the channels actually connected.
	const [previewChannels, setPreviewChannels] = useState<number | null>(null);
	const shownChannels = previewChannels ?? channels;
	const [plansLoading, setPlansLoading] = useState(true);
	const [changingPriceId, setChangingPriceId] = useState<string | null>(null);
	const [isCancelling, setIsCancelling] = useState(false);
	const [showCancelDialog, setShowCancelDialog] = useState(false);
	const [cancelFeedback, setCancelFeedback] = useState<CancellationFeedback | null>(null);
	const [cancelComment, setCancelComment] = useState("");
	// The cancel dialog's second step: the stay offer the backend made for the chosen reason.
	const [cancelStep, setCancelStep] = useState<"reason" | "offer">("reason");
	const [retentionOffer, setRetentionOffer] = useState<RetentionOffer | null>(null);
	const [isCheckingOffer, setIsCheckingOffer] = useState(false);
	const [isAcceptingOffer, setIsAcceptingOffer] = useState(false);
	// A plan change is a billed action (Stripe prorates immediately), so confirm
	// before firing. Holds the tier + whether it's an upgrade or downgrade.
	const [pendingChange, setPendingChange] = useState<{ plan: PlanTier; cta: PlanCta } | null>(null);
	// Past-due detection (getCurrentPlan hides it). Drives the recovery banner.
	const [isPastDue, setIsPastDue] = useState(false);
	// The past-due subscription (getCurrentPlan hides it), so it can be cancelled.
	const [pastDueSubId, setPastDueSubId] = useState<string | null>(null);
	const [showPastDueCancel, setShowPastDueCancel] = useState(false);
	// A Stripe customer exists (even expired): link to invoices + payment method.
	const [hasBillingAccount, setHasBillingAccount] = useState(false);
	const [openingPortal, setOpeningPortal] = useState(false);

	const subStatus = active?.details?.status?.toLowerCase();
	const isActive = Boolean(active) && (subStatus === 'active' || subStatus === 'trialing');
	// The live subscription's Stripe price id identifies which tier the user is on.
	const currentPriceId = isActive ? (active?.details?.plan_id ?? null) : null;
	const billing = isActive ? active?.billing ?? null : null;
	// What a plan change would bill, as the backend counts it (connected + held), and a legacy plan's cap.
	const planChannels = isActive ? active?.channels ?? null : null;
	const heldChannels = planChannels?.held ?? [];
	// Nothing connected yet: the plan still bills its one minimum channel, which the first connect fills.
	const noneConnected = planChannels?.connected === 0 && heldChannels.length === 0;

	// Quote in the user's own interval, and price for the channels a change would bill.
	useEffect(() => {
		if (!isActive) return;
		if (billing?.interval) setBillingInterval(billing.interval);
		if (planChannels?.billable) setChannels(Math.max(MIN_CHANNELS, planChannels.billable));
		// Older responses: a per-channel subscription's billed quantity (a flat one has none worth quoting).
		else if (billing?.per_channel && billing.quantity) setChannels(Math.max(MIN_CHANNELS, billing.quantity));
	}, [isActive, billing?.interval, billing?.quantity, billing?.per_channel, planChannels?.billable]);

	// Not subscribed (or nothing known yet): the channels connected so far are what a plan would bill.
	useEffect(() => {
		if (!user || planChannels?.billable || (billing?.per_channel && billing.quantity)) return;
		let cancelled = false;
		(async () => {
			try {
				const res = await viewsMaxApi.getSocialAccounts();
				if (!cancelled && res?.success && res.data) setChannels(Math.max(MIN_CHANNELS, res.data.length));
			} catch (_e) { /* keep the minimum */ }
		})();
		return () => { cancelled = true; };
	}, [user, billing?.per_channel, billing?.quantity, planChannels?.billable]);

	const formatExpiry = (dateString?: string | null) => {
		if (!dateString) return null;
		const parsed = new Date(dateString);
		return Number.isNaN(parsed.getTime())
			? null
			: parsed.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
	};

	// Trial / renewal status, derived from the live subscription pivot.
	const subExpiry = active?.expires_at ?? active?.details?.billing_info?.next_billing_time ?? null;
	const expiryLabel = formatExpiry(subExpiry);
	const isTrialing = subStatus === 'trialing';

	// Load the pricing tiers from the backend.
	useEffect(() => {
		let cancelled = false;
		(async () => {
			setPlansLoading(true);
			const result = await viewsMaxApi.getPlans();
			if (cancelled) return;
			if (result.success && result.data) {
				// Free plan ($0) isn't part of the paid pricing grid.
				const paid = result.data.filter((p) => Number(p.price) > 0);
				setPlans(sortPlansByPrice(paid));
			} else {
				toast.error(result.error || t("billing.plans.loadFailed", "Failed to load plans"));
			}
			setPlansLoading(false);
		})();
		return () => { cancelled = true; };
	}, [t]);

	// Load + cache the current subscription (mirrors the prior behaviour).
	useEffect(() => {
		let isLoading = false;
		let debounceTimer: NodeJS.Timeout;

		// Tell the rest of the app (the role badge, the past-due check) when what
		// was just read differs from what was cached, and only then. This page
		// listens to the same event, so it ignores its own announcement:
		// answering every load with the event re-fetched the plan twice a second
		// for as long as the page was open.
		let announcing = false;
		const announceIfChanged = (next: ActiveSubscription | null, before: ActiveSubscription | null) => {
			if (subscriptionSignature(next) === subscriptionSignature(before)) return;
			announcing = true;
			window.dispatchEvent(new CustomEvent("subscriptionUpdated"));
			announcing = false;
		};

		const loadSubscription = async (forceRefresh = false) => {
			if (isLoading) return;

			if (!forceRefresh) {
				try {
					const cached = localStorage.getItem("active_subscription");
					if (cached) {
						const parsed = JSON.parse(cached);
						const age = Date.now() - (parsed.createdAt || 0);
						// Only this page's own entry carries billing + channels; the copy
						// login and the role badge cache has neither, so read it fresh.
						if (age < 30000 && "billing" in parsed) { setActive(parsed); return; }
					} else {
						const lastCheck = localStorage.getItem("subscription_last_check");
						if (lastCheck && Date.now() - parseInt(lastCheck) < 30000) { setActive(null); return; }
					}
				} catch (_e) { /* ignore */ }
			}

			isLoading = true;
			try {
				if (user) {
					const result = await viewsMaxApi.getCurrentPlan();
					const pivot = result.data?.pivot;
					const subId = pivot?.stripe_subscription_id || pivot?.paypal_subscription_id;
					if (result.success && pivot && subId) {
						const subscriptionData: ActiveSubscription = {
							subscriptionId: subId,
							details: {
								status: pivot?.status,
								plan_id: pivot?.stripe_price_id ?? pivot?.plan_id ?? pivot?.paypal_plan_id,
								billing_info: { next_billing_time: pivot?.expires_at },
							},
							cancelled_at: pivot?.cancelled_at,
							expires_at: pivot?.expires_at,
							createdAt: Date.now(),
							// The plan row the subscription is on (even one no longer sold) and what it bills.
							plan: (result.data?.plan as PlanTier | null | undefined) ?? null,
							billing: result.data?.billing ?? null,
							channels: result.data?.channels ?? null,
						};
						const before = getInitialSubscription();
						setActive(subscriptionData);
						localStorage.setItem("active_subscription", JSON.stringify(subscriptionData));
						localStorage.setItem("subscription_last_check", Date.now().toString());
						announceIfChanged(subscriptionData, before);
						return;
					}
				}
				const before = getInitialSubscription();
				setActive(null);
				localStorage.removeItem("active_subscription");
				localStorage.setItem("subscription_last_check", Date.now().toString());
				announceIfChanged(null, before);
			} catch (_e) {
				console.error('[Plans] Failed to load subscription:', _e);
			} finally {
				isLoading = false;
			}
		};

		loadSubscription();

		const handleSubscriptionUpdate = () => {
			if (announcing) return;
			clearTimeout(debounceTimer);
			debounceTimer = setTimeout(() => loadSubscription(true), 500);
		};
		window.addEventListener("subscriptionUpdated", handleSubscriptionUpdate);
		return () => {
			clearTimeout(debounceTimer);
			window.removeEventListener("subscriptionUpdated", handleSubscriptionUpdate);
		};
	}, [user]);

	// Detect past_due (getCurrentPlan hides it) so we can show a recovery banner,
	// and whether there is a Stripe customer to show billing history for.
	useEffect(() => {
		let cancelled = false;
		const load = async () => {
			if (!user) { setIsPastDue(false); setPastDueSubId(null); setHasBillingAccount(false); return; }
			const res = await viewsMaxApi.getBillingStatus();
			if (cancelled) return;
			const pastDue = Boolean(res.success && res.data?.has_subscription && res.data?.status === "past_due");
			setIsPastDue(pastDue);
			setPastDueSubId(pastDue ? res.data?.subscription_id ?? null : null);
			setHasBillingAccount(Boolean(res.success && res.data?.has_billing_account));
		};
		load();
		window.addEventListener("subscriptionUpdated", load);
		return () => { cancelled = true; window.removeEventListener("subscriptionUpdated", load); };
	}, [user]);

	// Send the user to the Stripe Billing Portal to update their card / pay the
	// open invoice. Recovery (past_due -> active) is handled by the webhook.
	const openBillingPortal = async () => {
		setOpeningPortal(true);
		try {
			const res = await viewsMaxApi.createBillingPortalSession();
			if (res.success && res.data?.url) {
				window.location.href = res.data.url;
			} else {
				toast.error(res.error || t("billing.plans.portalFailed", "Couldn't open the billing portal."));
				setOpeningPortal(false);
			}
		} catch {
			toast.error(t("billing.plans.portalFailed", "Couldn't open the billing portal."));
			setOpeningPortal(false);
		}
	};

	// The delayed re-read after a plan change; dropped if the page is left first.
	const refreshTimer = useRef<ReturnType<typeof setTimeout>>();
	useEffect(() => () => clearTimeout(refreshTimer.current), []);

	// Upgrade / downgrade an existing subscription. Stripe prorates. A blocked
	// downgrade (over the offer cap) returns 422 — surface that message so the
	// user knows to delete offers first.
	const handleChangePlan = async (priceId: string) => {
		if (!user) { navigate("/auth"); return; }
		setChangingPriceId(priceId);
		try {
			const result = await viewsMaxApi.changePlan(priceId);
			if (result.success) {
				toast.success(t("billing.plans.changeRequested", "Plan change requested — it'll update once Stripe confirms."));
				// Give the webhook a moment, then refresh the current plan.
				clearTimeout(refreshTimer.current);
				refreshTimer.current = setTimeout(() => window.dispatchEvent(new CustomEvent("subscriptionUpdated")), 1500);
			} else {
				// e.g. "The Starter plan allows 1 offer(s), but you have 3. Please delete…"
				toast.error(result.error || t("billing.plans.changeFailed", "Failed to change plan"));
			}
		} finally {
			setChangingPriceId(null);
		}
	};

	/** The price id a card acts on: the chosen interval's tiered price (a flat plan has only its monthly one). */
	const cardPriceId = (plan: PlanTier): string | null => priceIdFor(plan, billingInterval) ?? plan.stripe_price_id;

	/** What a card costs at the chosen interval for the user's channels, in dollars. */
	const cardTotal = (plan: PlanTier): number => channelPrice(plan, billingInterval, channels) ?? Number(plan.price);

	/** "$14.50/mo" for a card. */
	const cardPriceLabel = (plan: PlanTier): string =>
		`${money(cardTotal(plan))}${suffixLabel(t, isPerChannelPlan(plan) ? billingInterval : "month")}`;

	const handlePlanCta = (plan: PlanTier, cta: PlanCta) => {
		if (!user) { navigate("/auth"); return; }
		if (cta === "subscribe") {
			const perChannel = isPerChannelPlan(plan);
			const params = new URLSearchParams({
				plan: plan.display_name,
				price: String(cardTotal(plan)),
				period: perChannel ? billingInterval : "month",
				description: plan.description ?? t("billing.plans.monthlySubscription", "Monthly Subscription"),
			});
			params.set("tier", plan.name); // so Checkout lists this tier's inclusions
			// The card's own limit lines, not the seeded English `features` column.
			params.set("features", planLimitLines(t, plan).join(","));
			if (perChannel) params.set("channels", String(channels));
			const priceId = cardPriceId(plan);
			if (priceId) params.set("price_id", priceId);
			navigate(`/checkout?${params.toString()}`);
			return;
		}
		if ((cta === "upgrade" || cta === "downgrade" || cta === "switch") && cardPriceId(plan)) {
			// Don't bill on a single click — confirm first.
			setPendingChange({ plan, cta });
		}
	};

	const confirmChangePlan = async () => {
		const priceId = pendingChange ? cardPriceId(pendingChange.plan) : null;
		if (!priceId) return;
		setPendingChange(null);
		await handleChangePlan(priceId);
	};

	const handleCancelSubscription = async () => {
		if (!active?.subscriptionId) { toast.error(t("billing.plans.noActiveSubscription", "No active subscription found")); return; }
		if (!cancelFeedback) return;
		let expiresAt = active?.expires_at || active?.details?.billing_info?.next_billing_time;
		setIsCancelling(true);
		try {
			const result = await viewsMaxApi.cancelSubscription(active.subscriptionId, cancelFeedback, cancelComment);
			if (result.success && isTrialing) {
				// Nothing was charged, so the backend ended the trial and the free
				// window with it: no plan is left, and the re-read user locks the
				// app to this page.
				setActive(null);
				localStorage.removeItem("active_subscription");
				localStorage.setItem("subscription_last_check", Date.now().toString());
				window.dispatchEvent(new CustomEvent("subscriptionUpdated"));
				await refreshUser();
				toast.success(t("billing.plans.cancelled", "Subscription cancelled successfully."));
			} else if (result.success) {
				try {
					const refreshed = await viewsMaxApi.getCurrentPlan();
					if (refreshed.success && (refreshed.data?.pivot?.stripe_subscription_id || refreshed.data?.pivot?.paypal_subscription_id)) {
						expiresAt = refreshed.data.pivot?.expires_at || expiresAt;
					}
				} catch (_e) { /* fall back to local */ }

				const finalSubscription = {
					...active,
					expires_at: expiresAt,
					cancelled_at: new Date().toISOString(),
				};
				const formattedExpiry = formatExpiry(finalSubscription.expires_at || finalSubscription.details?.billing_info?.next_billing_time);
				setActive(finalSubscription);
				localStorage.setItem("active_subscription", JSON.stringify(finalSubscription));
				localStorage.setItem("subscription_last_check", Date.now().toString());
				window.dispatchEvent(new CustomEvent("subscriptionUpdated"));
				toast.success(
					formattedExpiry
						? t("billing.plans.cancelledUntil", "Subscription cancelled successfully. You'll have access until {{date}}.", { date: formattedExpiry })
						: t("billing.plans.cancelled", "Subscription cancelled successfully.")
				);
			} else {
				toast.error(result.error || t("billing.plans.cancelFailed", "Failed to cancel subscription. Please try again."));
			}
		} catch (error) {
			console.error("Cancel subscription error:", error);
			toast.error(t("billing.plans.unexpectedError", "An unexpected error occurred. Please try again."));
		} finally {
			setIsCancelling(false);
			closeCancelDialog();
			setCancelFeedback(null);
			setCancelComment("");
		}
	};

	/** Close the cancel dialog and put it back on its first step. */
	const closeCancelDialog = () => {
		setShowCancelDialog(false);
		setCancelStep("reason");
		setRetentionOffer(null);
	};

	// "Yes, Cancel" on the main dialog. A paid subscription is first offered a
	// discount to stay (the backend decides, by reason and history); no offer,
	// or no answer, cancels straight away. Cancelling is never blocked on it.
	const continueCancel = async () => {
		if (!active?.subscriptionId || !cancelFeedback) return;
		if (isTrialing) { await handleCancelSubscription(); return; }
		setIsCheckingOffer(true);
		let offer: RetentionOffer | null = null;
		try {
			const result = await viewsMaxApi.getRetentionOffer(active.subscriptionId, cancelFeedback);
			offer = result.success ? (result.data?.offer ?? null) : null;
		} catch (_e) { offer = null; }
		setIsCheckingOffer(false);
		if (offer) {
			setRetentionOffer(offer);
			setCancelStep("offer");
		} else {
			await handleCancelSubscription();
		}
	};

	const handleAcceptOffer = async () => {
		if (!active?.subscriptionId || !cancelFeedback || !retentionOffer) return;
		setIsAcceptingOffer(true);
		try {
			const result = await viewsMaxApi.acceptRetentionOffer(active.subscriptionId, cancelFeedback);
			if (result.success) {
				toast.success(t("billing.plans.offerApplied", "{{percent}}% off applied to your next {{months}} invoices. Glad you're staying!", { percent: retentionOffer.percent_off, months: retentionOffer.months }));
				closeCancelDialog();
				setCancelFeedback(null);
				setCancelComment("");
			} else {
				toast.error(result.error || t("billing.plans.offerFailed", "Couldn't apply the discount. Please try again."));
			}
		} catch (error) {
			console.error("Accept retention offer error:", error);
			toast.error(t("billing.plans.unexpectedError", "An unexpected error occurred. Please try again."));
		} finally {
			setIsAcceptingOffer(false);
		}
	};

	// A past-due subscription has no paid time left, so the backend ends it now.
	const handlePastDueCancel = async () => {
		if (!pastDueSubId || !cancelFeedback) return;
		setIsCancelling(true);
		try {
			const result = await viewsMaxApi.cancelSubscription(pastDueSubId, cancelFeedback, cancelComment);
			if (result.success) {
				setIsPastDue(false);
				setPastDueSubId(null);
				window.dispatchEvent(new CustomEvent("subscriptionUpdated"));
				toast.success(t("billing.plans.cancelled", "Subscription cancelled successfully."));
			} else {
				toast.error(result.error || t("billing.plans.cancelFailed", "Failed to cancel subscription. Please try again."));
			}
		} catch (error) {
			console.error("Cancel subscription error:", error);
			toast.error(t("billing.plans.unexpectedError", "An unexpected error occurred. Please try again."));
		} finally {
			setIsCancelling(false);
			setShowPastDueCancel(false);
			setCancelFeedback(null);
			setCancelComment("");
		}
	};

	// The plan the user is on: matched by its monthly, yearly or grandfathered
	// price id, else the row the subscription names (a retired Pro is not in `plans`).
	const current = findCurrentPlan(plans, currentPriceId, active?.plan ?? null);
	// A grandfathered subscriber: on a plan not sold per channel, or on a per-channel
	// plan's old flat price. They see what they pay today, then the per-channel plans.
	const isLegacy = isActive && !!current && (!isPerChannelPlan(current) || isLegacyPrice(current, currentPriceId));
	const legacyAmount = billing?.legacy_amount ?? legacyAmountFor(current, currentPriceId) ?? (billing ? billing.amount_cents / 100 : null) ?? (current ? Number(current.price) : 0);
	const currentInterval = billing?.interval ?? intervalOfPrice(current, currentPriceId);

	/** What a plan's CTA should do, with the interval taken into account for the user's own per-channel plan. */
	const ctaFor = (plan: PlanTier): PlanCta => {
		const cta = decidePlanCta(plan, current, currentPriceId);
		// Same plan, other interval: a monthly subscriber can move to yearly (and back).
		if (cta === "current" && !isLegacy && currentInterval && billingInterval !== currentInterval && isPerChannelPlan(plan)) return "switch";
		return cta;
	};
	const switchLabel = (plan: PlanTier): string =>
		isLegacy || !isPerChannelPlan(plan)
			? ctaLabel.switch
			: billingInterval === "year"
				? t("billing.plans.ctaSwitchYearly", "Switch to yearly billing")
				: t("billing.plans.ctaSwitchMonthly", "Switch to monthly billing");

	/** The renew / cancel block under the user's current plan. */
	const currentPlanControls = (plan: PlanTier) => (
		active?.cancelled_at ? (
			<div className="bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
				<div className="flex items-start gap-3">
					<AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
					<p className="text-sm text-orange-700 dark:text-orange-300">
						<Trans
							i18nKey="billing.plans.cancelledAccessUntil"
							defaults="Cancelled — access until <0>{{date}}</0>."
							values={{ date: formatExpiry(active?.expires_at || active?.details?.billing_info?.next_billing_time) || t("billing.plans.billingPeriodEnds", "your billing period ends") }}
							components={[<strong key="date" />]}
						/>
					</p>
				</div>
			</div>
		) : (
			<>
				{expiryLabel && (
					<p className="text-sm text-center text-muted-foreground mb-2">
						{isTrialing
							? <Trans i18nKey="billing.plans.trialEndsThenPrice" defaults="Free trial · ends <0>{{date}}</0>, then {{price}} is charged" values={{ date: expiryLabel, price: isLegacy ? `${money(legacyAmount)}${suffixLabel(t, "month")}` : `${money(billing ? billing.amount_cents / 100 : cardTotal(plan))}${suffixLabel(t, currentInterval ?? billingInterval)}` }} components={[<strong key="date" className="text-foreground" />]} />
							: <Trans i18nKey="billing.plans.renews" defaults="Renews <0>{{date}}</0>" values={{ date: expiryLabel }} components={[<strong key="date" className="text-foreground" />]} />}
					</p>
				)}
				<AlertDialog open={showCancelDialog} onOpenChange={(open) => (open ? setShowCancelDialog(true) : closeCancelDialog())}>
				<AlertDialogTrigger asChild>
					<Button variant="ghost" size="sm" className="w-full text-destructive hover:text-destructive hover:bg-destructive/10" disabled={isCancelling}>
						{isCancelling ? t("billing.plans.cancelling", "Cancelling...") : t("billing.plans.cancelSubscription", "Cancel Subscription")}
					</Button>
				</AlertDialogTrigger>
				<AlertDialogContent>
					{cancelStep === "offer" && retentionOffer ? (
						<>
							<AlertDialogHeader>
								<AlertDialogTitle className="flex items-center gap-2">
									<BadgePercent className="w-5 h-5 text-primary" />
									{t("billing.plans.offerTitle", "Before you go: {{percent}}% off for {{months}} months", { percent: retentionOffer.percent_off, months: retentionOffer.months })}
								</AlertDialogTitle>
								<AlertDialogDescription>
									{t("billing.plans.offerBodyInterval", "Stay on {{plan}} for {{discounted}}{{suffix}} instead of {{price}}{{suffix}} for your next {{months}} months. The discount is applied automatically and your plan stays exactly as it is.", {
										plan: plan.display_name,
										discounted: money(retentionOffer.discounted_price),
										price: money(retentionOffer.price),
										suffix: suffixLabel(t, retentionOffer.interval ?? currentInterval),
										months: retentionOffer.months,
									})}
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel disabled={isCancelling || isAcceptingOffer} onClick={(e) => { e.preventDefault(); void handleCancelSubscription(); }} className="text-destructive hover:text-destructive">
									{isCancelling ? t("billing.plans.cancelling", "Cancelling...") : t("billing.plans.offerDecline", "No thanks, cancel")}
								</AlertDialogCancel>
								<AlertDialogAction disabled={isCancelling || isAcceptingOffer} onClick={(e) => { e.preventDefault(); void handleAcceptOffer(); }}>
									{isAcceptingOffer ? t("billing.plans.offerApplying", "Applying…") : t("billing.plans.offerAccept", "Take {{percent}}% off", { percent: retentionOffer.percent_off })}
								</AlertDialogAction>
							</AlertDialogFooter>
						</>
					) : (
						<>
							<AlertDialogHeader>
								<AlertDialogTitle className="flex items-center gap-2">
									<AlertTriangle className="w-5 h-5 text-destructive" />
									{t("billing.plans.cancelConfirmTitle", "Are you sure you want to cancel?")}
								</AlertDialogTitle>
								<AlertDialogDescription>
									{isTrialing
										? t("billing.plans.trialCancelConfirmBody", "Cancelling ends your free trial now. You'll lose access straight away and you won't be charged. You can subscribe again at any time, but the free trial won't restart.")
										: t("billing.plans.cancelConfirmBody", "You'll keep access to {{plan}} until your billing period ends, then move to the Free plan.", { plan: plan.display_name })}
								</AlertDialogDescription>
							</AlertDialogHeader>
							<CancelReasonFields feedback={cancelFeedback} onFeedback={setCancelFeedback} comment={cancelComment} onComment={setCancelComment} disabled={isCancelling || isCheckingOffer} />
							<AlertDialogFooter>
								<AlertDialogCancel disabled={isCancelling || isCheckingOffer}>{t("billing.plans.keepSubscription", "Keep Subscription")}</AlertDialogCancel>
								<AlertDialogAction onClick={(e) => { e.preventDefault(); void continueCancel(); }} disabled={isCancelling || isCheckingOffer || !cancelFeedback} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
									{isCancelling || isCheckingOffer ? t("billing.plans.cancelling", "Cancelling...") : t("billing.plans.yesCancel", "Yes, Cancel")}
								</AlertDialogAction>
							</AlertDialogFooter>
						</>
					)}
				</AlertDialogContent>
			</AlertDialog>
			</>
		)
	);

	// Under the −/+: what the cards are priced for, how billing counts channels, and any held until renewal.
	const heldUntil = heldChannels.length ? formatExpiry(heldChannels[0].released_at) : null;
	const channelNote = !plans.some(isPerChannelPlan) ? undefined : (
		<>
			{shownChannels === channels && noneConnected
				? t("billing.cards.pricedForMinimum", "Priced for 1 channel, the minimum on every plan. Your first channel is included; each one after it is added, prorated.")
				: shownChannels === channels && heldChannels.length > 0
				? t("billing.cards.pricedForWithHeld", { count: channels, defaultValue_one: "Priced for the {{count}} channel on your plan. Each channel you connect is added, prorated.", defaultValue_other: "Priced for the {{count}} channels on your plan. Each channel you connect is added, prorated." })
				: shownChannels === channels
				? t("billing.plans.pricedFor", { count: channels, defaultValue_one: "Priced for your {{count}} connected channel. Each channel you connect is added to your plan, prorated.", defaultValue_other: "Priced for your {{count}} connected channels. Each channel you connect is added to your plan, prorated." })
				: (
					<>
						{t("billing.cards.previewNote", { count: shownChannels, connected: channels, defaultValue_one: "Showing the price for {{count}} channel. You have {{connected}} connected, and your plan bills the channels you connect.", defaultValue_other: "Showing the price for {{count}} channels. You have {{connected}} connected, and your plan bills the channels you connect." })}{" "}
						<Link to="/dashboard/connections" className="font-semibold underline underline-offset-2">{t("billing.cards.manageChannels", "Add or remove channels")}</Link>
					</>
				)}
			{heldChannels.length > 0 && (
				<span className="block mt-1" data-testid="held-channels">
					{t("billing.cards.heldNote", { count: heldChannels.length, names: heldChannels.map((h) => h.name ?? h.platform).join(", "), date: heldUntil ?? "", defaultValue_one: "Also billed until {{date}}: {{names}}, posted to this billing period and then disconnected.", defaultValue_other: "Also billed until {{date}}: {{count}} channels posted to this billing period and then disconnected ({{names}})." })}
				</span>
			)}
		</>
	);

	// The words of the shared pricing section, in the UI language.
	const pricingLabels: PricingLabels = {
		channels: t("billing.cards.channelsLabel", "How many channels will you connect?"),
		monthly: t("billing.interval.monthly", "Monthly"),
		yearly: t("billing.interval.yearly", "Yearly · {{months}} months free", { months: YEARLY_MONTHS_FREE }),
		priceSuffix: (interval, count) => t("billing.plans.priceForChannels", { count, price: suffixLabel(t, interval), defaultValue_one: "{{price}} for {{count}} channel", defaultValue_other: "{{price}} for {{count}} channels" }),
		flatSuffix: suffixLabel(t, "month"),
		billedYearly: (perMonth) => t("billing.cards.billedYearly", "{{price}}/mo billed yearly · {{months}} months free", { price: perMonth, months: YEARLY_MONTHS_FREE }),
	};

	// One card per plan on sale, the same cards as the public pricing page: only
	// the button (subscribe, switch, upgrade, downgrade) and the current plan's
	// renew / cancel block are this page's own.
	const holdsACard = plans.some((p) => ctaFor(p) === "current");
	const cards: PricingPlanCard[] = plans.map((plan) => {
		const cta = ctaFor(plan);
		const isCurrent = cta === "current";
		const priceId = cardPriceId(plan);
		const busy = !!priceId && changingPriceId === priceId;
		const marketing = PRICING_PLANS.find((p) => p.name === plan.name?.toLowerCase());
		// The user's own plan stands out; with none in the grid, the popular one does.
		const highlighted = holdsACard ? isCurrent : !!marketing?.popular;
		const label = busy
			? t("billing.plans.processing", "Processing…")
			: cta === "subscribe" && trialUsed ? t("billing.plans.ctaSubscribe", "Subscribe") : cta === "switch" ? switchLabel(plan) : ctaLabel[cta];
		return {
			name: plan.name,
			display: plan.display_name,
			blurb: marketing?.blurb ?? plan.description,
			source: plan,
			flatPrice: isPerChannelPlan(plan) ? undefined : Number(plan.price),
			features: cardFeatures(plan.name, t) ?? [...planLimitLines(t, plan), ...planIncludes(t, plan.name)].map((line) => ({ label: line, added: false })),
			badge: isCurrent ? t("billing.plans.currentBadge", "Current Plan") : highlighted ? t("billing.cards.popular", "POPULAR") : null,
			highlighted,
			action: isCurrent ? null : {
				label,
				variant: cta === "subscribe" ? SUBSCRIBE_BUTTONS[plan.name?.toLowerCase()] ?? "primary" : cta === "downgrade" ? "outline" : "primary",
				onClick: () => handlePlanCta(plan, cta),
				disabled: busy || !priceId,
			},
			note: isCurrent
				? undefined
				: !priceId
					? t("billing.cards.unavailable", "This plan can't be selected right now. Please contact support.")
					: cta === "subscribe" && !trialUsed ? t("billing.cards.trialNote", "7-day free trial · nothing charged today") : undefined,
			footer: isCurrent && isActive && !isLegacy ? currentPlanControls(plan) : undefined,
		};
	});

	return (
		<div className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-12">
				<div className="text-center mb-8">
					<h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
						{isActive ? t("billing.plans.manageTitle", "Manage Your Plan") : t("billing.plans.chooseTitle", "Choose Your Growth Plan")}
					</h1>
					{!isActive && (
						<p className="text-lg text-muted-foreground max-w-2xl mx-auto">
							{trialUsed
								? t("billing.plans.trialEndedIntro", "Your free trial has ended. Pick the tier that fits how you grow.")
								: user?.card_required === false
									? t("billing.plans.trialIntroNoCard", "7-day free trial — no card needed — then pick the tier that fits how you grow.")
									: t("billing.plans.trialIntro", "7-day free trial — add a card, nothing is charged until it ends — then pick the tier that fits how you grow.")}
						</p>
					)}
					{hasBillingAccount && !isPastDue && (
						<Button variant="link" size="sm" className="mt-2" disabled={openingPortal} onClick={openBillingPortal}>
							{openingPortal ? t("billing.plans.opening", "Opening…") : t("billing.plans.billingHistory", "Billing history & payment method")}
							<ExternalLink className="w-4 h-4 ml-1" />
						</Button>
					)}
				</div>

				{isPastDue && (
					<div className="max-w-3xl mx-auto mb-8 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
						<div className="flex items-start gap-3">
							<AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
							<div className="flex-1">
								<p className="font-semibold text-foreground">{t("billing.plans.pastDueTitle", "Your last payment failed")}</p>
								<p className="text-sm text-muted-foreground mt-0.5">
									{t("billing.plans.pastDueBody", "Update your payment method to settle the outstanding invoice and restore full access.")}
								</p>
							</div>
							<div className="flex flex-col gap-2">
								<Button size="sm" variant="cta" disabled={openingPortal} onClick={openBillingPortal}>
									{openingPortal ? t("billing.plans.opening", "Opening…") : t("billing.plans.updatePayment", "Update payment method")}
								</Button>
								{pastDueSubId && (
									<AlertDialog open={showPastDueCancel} onOpenChange={setShowPastDueCancel}>
										<AlertDialogTrigger asChild>
											<Button size="sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10" disabled={isCancelling}>
												{isCancelling ? t("billing.plans.cancelling", "Cancelling...") : t("billing.plans.pastDueCancel", "Cancel subscription")}
											</Button>
										</AlertDialogTrigger>
										<AlertDialogContent>
											<AlertDialogHeader>
												<AlertDialogTitle className="flex items-center gap-2">
													<AlertTriangle className="w-5 h-5 text-destructive" />
													{t("billing.plans.pastDueCancelTitle", "Cancel your subscription?")}
												</AlertDialogTitle>
												<AlertDialogDescription>
													{t("billing.plans.pastDueCancelBody", "Your last payment didn't go through, so there's no paid time left. Cancelling ends your subscription now. You can subscribe again at any time.")}
												</AlertDialogDescription>
											</AlertDialogHeader>
											<CancelReasonFields feedback={cancelFeedback} onFeedback={setCancelFeedback} comment={cancelComment} onComment={setCancelComment} disabled={isCancelling} />
											<AlertDialogFooter>
												<AlertDialogCancel disabled={isCancelling}>{t("billing.plans.keepSubscription", "Keep Subscription")}</AlertDialogCancel>
												<AlertDialogAction onClick={handlePastDueCancel} disabled={isCancelling || !cancelFeedback} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
													{isCancelling ? t("billing.plans.cancelling", "Cancelling...") : t("billing.plans.yesCancel", "Yes, Cancel")}
												</AlertDialogAction>
											</AlertDialogFooter>
										</AlertDialogContent>
									</AlertDialog>
								)}
							</div>
						</div>
					</div>
				)}

				{plansLoading ? (
					<p className="text-center text-muted-foreground">{t("billing.plans.loading", "Loading plans…")}</p>
				) : (
					<>
						{/* A grandfathered subscriber: the plan they hold at the price they pay, then the per-channel plans. */}
						{isLegacy && current && (
							<Card className="relative max-w-3xl mx-auto mb-10 rounded-[22px] border-[var(--vm-red)] bg-white shadow-[0_0_0_1px_var(--vm-red)]">
								<div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
									<Badge className="bg-[var(--vm-red)] hover:bg-[var(--vm-red)] text-white px-4 py-1 rounded-full text-sm font-semibold">
										<CheckCircle2 className="w-3 h-3 mr-1" />
										{t("billing.plans.yourCurrentPlan", "Your current plan")}
									</Badge>
								</div>
								<CardHeader className="text-center pb-2">
									<CardTitle className="text-2xl font-bold text-foreground">
										{t("billing.plans.legacyPlanTitle", "{{plan}} · {{price}} (legacy pricing)", { plan: current.display_name, price: `${money(legacyAmount)}${suffixLabel(t, "month")}` })}
									</CardTitle>
									<CardDescription>
										{t("billing.plans.legacyPlanBody", "You keep this price for as long as you stay on it. The plans below bill per connected channel instead; switch whenever you like.")}
									</CardDescription>
									{planChannels?.limit != null && (
										<p className="text-sm font-medium text-foreground mt-2" data-testid="legacy-channel-limit">
											{t("billing.plans.legacyChannelLimit", { limit: planChannels.limit, used: planChannels.connected + heldChannels.length, defaultValue: "Includes {{limit}} channels · {{used}} in use. Switch to per-channel pricing to add more." })}
										</p>
									)}
								</CardHeader>
								<CardContent className="max-w-sm mx-auto">
									{currentPlanControls(current)}
								</CardContent>
							</Card>
						)}

						<PricingPlans
							plans={cards}
							channels={shownChannels}
							onChannelsChange={plans.some(isPerChannelPlan) ? (n) => setPreviewChannels(n === channels ? null : n) : undefined}
							interval={billingInterval}
							onIntervalChange={setBillingInterval}
							labels={pricingLabels}
							note={channelNote}
						/>
					</>
				)}

				<div className="text-center mt-12">
					<div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
						<div className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /><span>{t("billing.plans.cancelAnytime", "Cancel anytime")}</span></div>
						<div className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /><span>{t("billing.plans.prorated", "Upgrades & downgrades are prorated")}</span></div>
						<div className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /><span>{t("billing.plans.moneyBack", "30-day money back")}</span></div>
					</div>
				</div>
			</div>

			{/* Confirm before a (billed, prorated) upgrade or downgrade. */}
			<AlertDialog open={!!pendingChange} onOpenChange={(open) => { if (!open) setPendingChange(null); }}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle className="flex items-center gap-2">
							{pendingChange?.cta === "downgrade" && <AlertTriangle className="w-5 h-5 text-orange-500" />}
							{pendingChange?.cta === "downgrade"
								? t("billing.plans.downgradeTitle", "Downgrade to {{plan}}?", { plan: pendingChange?.plan.display_name })
								: pendingChange?.cta === "switch"
									? t("billing.plans.switchTitle", "Switch {{plan}} to {{interval}} per-channel billing?", { plan: pendingChange?.plan.display_name, interval: billingInterval === "year" ? t("billing.plans.intervalYearly", "yearly") : t("billing.plans.intervalMonthly", "monthly") })
									: t("billing.plans.upgradeTitle", "Upgrade to {{plan}}?", { plan: pendingChange?.plan.display_name })}
						</AlertDialogTitle>
						<AlertDialogDescription className="space-y-3">
							{pendingChange?.cta === "downgrade" ? (
								<p>
									{t("billing.plans.downgradeBodyChannels", { count: channels, defaultValue_one: "You'll switch to {{plan}} now: {{price}} for your {{count}} channel. Stripe applies a prorated credit toward your next invoice, and your plan limits drop to the new tier — if you're over the new offer cap you'll be asked to delete offers first.", defaultValue_other: "You'll switch to {{plan}} now: {{price}} for your {{count}} channels. Stripe applies a prorated credit toward your next invoice, and your plan limits drop to the new tier — if you're over the new offer cap you'll be asked to delete offers first.", plan: pendingChange?.plan.display_name, price: pendingChange ? cardPriceLabel(pendingChange.plan) : "" })}
								</p>
							) : pendingChange?.cta === "switch" ? (
								<p>
									{noneConnected
										? t("billing.cards.switchBodyMinimum", { price: pendingChange ? cardPriceLabel(pendingChange.plan) : "", defaultValue: "You'll pay {{price}} from now on, prorated from today: every plan includes 1 channel. Your first channel is included; each one you connect after it is added to your plan." })
										: heldChannels.length > 0
										? t("billing.cards.switchBodyWithHeld", { count: channels, price: pendingChange ? cardPriceLabel(pendingChange.plan) : "", defaultValue_one: "You'll pay {{price}} for the {{count}} channel on your plan from now on, prorated from today. Each channel you connect is added to your plan.", defaultValue_other: "You'll pay {{price}} for the {{count}} channels on your plan from now on, prorated from today. Each channel you connect is added to your plan." })
										: t("billing.plans.switchBodyChannels", { count: channels, defaultValue_one: "You'll pay {{price}} for your {{count}} connected channel from now on, prorated from today. Each channel you connect is added to your plan; each one you disconnect is taken off.", defaultValue_other: "You'll pay {{price}} for your {{count}} connected channels from now on, prorated from today. Each channel you connect is added to your plan; each one you disconnect is taken off.", price: pendingChange ? cardPriceLabel(pendingChange.plan) : "" })}
								</p>
							) : (
								<p>
									{t("billing.plans.upgradeBodyChannels", { count: channels, defaultValue_one: "You'll move to {{plan}} right away: {{price}} for your {{count}} channel. The prorated difference for the rest of this billing period is added to your next invoice.", defaultValue_other: "You'll move to {{plan}} right away: {{price}} for your {{count}} channels. The prorated difference for the rest of this billing period is added to your next invoice.", plan: pendingChange?.plan.display_name, price: pendingChange ? cardPriceLabel(pendingChange.plan) : "" })}
								</p>
							)}
							{heldChannels.length > 0 && (
								<p>
									{t("billing.cards.heldInDialog", { count: heldChannels.length, date: heldUntil ?? "", defaultValue_one: "That includes {{count}} channel you posted to this billing period and then disconnected; it comes off at renewal on {{date}}.", defaultValue_other: "That includes {{count}} channels you posted to this billing period and then disconnected; they come off at renewal on {{date}}." })}
								</p>
							)}
							{pendingChange && shownChannels !== channels && isPerChannelPlan(pendingChange.plan) && (
								<p data-testid="comparing-note">
									{t("billing.cards.comparingInDialog", { count: shownChannels, price: `${money(channelPrice(pendingChange.plan, billingInterval, shownChannels) ?? 0)}${suffixLabel(t, billingInterval)}`, defaultValue_one: "You were comparing prices for {{count}} channel: that's {{price}} once {{count}} is connected. Your plan bills the channels you connect, and each one you connect adds its rate.", defaultValue_other: "You were comparing prices for {{count}} channels: that's {{price}} once {{count}} are connected. Your plan bills the channels you connect, and each one you connect adds its rate." })}{" "}
									<Link to="/dashboard/connections" className="font-semibold underline underline-offset-2">{t("billing.cards.connectChannels", "Connect channels")}</Link>
								</p>
							)}
							{active?.cancelled_at && (
								<p>
									{t("billing.plans.changeKeepsCancellation", "Your subscription stays cancelled and ends on {{date}}.", {
										date: expiryLabel ?? t("billing.plans.billingPeriodEnds", "your billing period ends"),
									})}
								</p>
							)}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{t("billing.plans.keepCurrentPlan", "Keep current plan")}</AlertDialogCancel>
						<AlertDialogAction onClick={confirmChangePlan}>
							{pendingChange?.cta === "downgrade" ? t("billing.plans.yesDowngrade", "Yes, downgrade") : pendingChange?.cta === "switch" ? t("billing.plans.yesSwitch", "Yes, switch") : t("billing.plans.yesUpgrade", "Yes, upgrade")}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
};

export default Plans;
