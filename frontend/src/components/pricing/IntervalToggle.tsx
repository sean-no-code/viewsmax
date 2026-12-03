import type { Interval } from "@/lib/pricing-tiers";

/** Monthly / yearly switch, styled as a pill segmented control. */
export function IntervalToggle({ value, onChange, monthly, yearly }: {
  value: Interval; onChange: (i: Interval) => void; monthly: string; yearly: string;
}) {
  const opt = (interval: Interval, label: string) => {
    const on = value === interval;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => onChange(interval)}
        style={{
          padding: "9px 16px", borderRadius: 999, border: "none", cursor: "pointer",
          fontFamily: "var(--font-body)", fontWeight: 700, fontSize: 14,
          background: on ? "var(--ink-900)" : "transparent", color: on ? "#fff" : "var(--ink-on-paper-2)",
          transition: "background var(--dur), color var(--dur)",
        }}
      >
        {label}
      </button>
    );
  };
  return (
    <div role="radiogroup" aria-label="Billing interval" style={{ display: "inline-flex", gap: 4, padding: 4, borderRadius: 999, background: "var(--paper-0)", border: "1px solid var(--line-1)" }}>
      {opt("month", monthly)}
      {opt("year", yearly)}
    </div>
  );
}
