import { useTranslation } from "react-i18next";
import type { Interval } from "@/lib/pricing-tiers";
import { YEARLY_MONTHS_FREE } from "@/lib/pricing-tiers";

/**
 * Monthly / yearly switch for the per-channel plan cards (billing page and the
 * onboarding checkout). Yearly is ten times monthly, so two months come free.
 */
export default function IntervalToggle({ value, onChange, className = "" }: { value: Interval; onChange: (v: Interval) => void; className?: string }) {
  const { t } = useTranslation();
  const base = "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors";
  const on = "bg-foreground text-background shadow";
  const off = "text-muted-foreground hover:text-foreground";
  return (
    <div role="radiogroup" aria-label={t("billing.interval.label", "Billing period")} className={`inline-flex items-center gap-1 rounded-full border bg-muted/40 p-1 ${className}`}>
      <button type="button" role="radio" aria-checked={value === "month"} className={`${base} ${value === "month" ? on : off}`} onClick={() => onChange("month")}>
        {t("billing.interval.monthly", "Monthly")}
      </button>
      <button type="button" role="radio" aria-checked={value === "year"} className={`${base} ${value === "year" ? on : off}`} onClick={() => onChange("year")}>
        {t("billing.interval.yearly", "Yearly · {{months}} months free", { months: YEARLY_MONTHS_FREE })}
      </button>
    </div>
  );
}
