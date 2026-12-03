// The per-channel pricing section: the channel stepper and monthly/yearly
// switch that price the cards, and the plan cards themselves. One component
// for the public /pricing page and the in-app Billing page, so a plan looks and
// is priced the same in both. Each page supplies the words (Billing in the UI
// language) and what a card's button does; the numbers come from
// src/lib/pricing-tiers.ts.
import type { ReactNode } from "react";
import { Check, Plus } from "lucide-react";
import { Btn, type Variant } from "@/pages/landing/LandingChrome";
import { ChannelStepper } from "@/components/pricing/ChannelStepper";
import { IntervalToggle } from "@/components/pricing/IntervalToggle";
import { channelPrice, money, rateLine, type Interval } from "@/lib/pricing-tiers";
import type { CardFeature } from "@/lib/plan-cards";

export interface PricingPlanCard {
  /** The plan's key ("creator"). Its tier table is looked up by this name unless `source` carries one. */
  name: string;
  display: string;
  blurb?: string | null;
  /** An /api/plans row: its `channel_tiers` win over the bundled table. */
  source?: Parameters<typeof channelPrice>[0];
  /** The monthly price of a plan that is not sold per channel. */
  flatPrice?: number;
  features: CardFeature[];
  /** The pill in the card's corner: "POPULAR", "Current Plan". */
  badge?: string | null;
  /** Outlined in red and lifted. */
  highlighted?: boolean;
  /** The card's button; none on the plan the user already holds. */
  action?: { label: string; variant?: Variant; onClick: () => void; disabled?: boolean } | null;
  /** The small line under the button. */
  note?: ReactNode;
  /** Anything below the feature list's header block (Billing: renewal date and cancel). */
  footer?: ReactNode;
}

export interface PricingLabels {
  /** The stepper's label. */
  channels: string;
  monthly: string;
  yearly: string;
  /** What follows the big price: "/mo for 3 channels". */
  priceSuffix: (interval: Interval, channels: number) => string;
  /** What follows a flat plan's price: "/mo". */
  flatSuffix: string;
  /** The line under a yearly price: "$5.83/mo billed yearly · 2 months free". */
  billedYearly: (perMonth: string) => string;
}

const CSS = `
@media (max-width: 860px) {
  .vm-plans .vm-pricing-grid { grid-template-columns: 1fr !important; max-width: 480px !important; }
  .vm-plans .vm-pricing-grid > div { transform: none !important; }
  .vm-plans .vm-controls { flex-direction: column; align-items: center; }
}
`;

const FG = "var(--ink-on-paper-1)";
const MUTED = "var(--ink-on-paper-3)";

function PlanCard({ card, channels, interval, labels }: { card: PricingPlanCard; channels: number; interval: Interval; labels: PricingLabels }) {
  const source = card.source ?? card.name;
  const perChannelTotal = channelPrice(source, interval, channels);
  const total = perChannelTotal ?? card.flatPrice ?? 0;
  const hl = !!card.highlighted;
  const subLine = perChannelTotal === null
    ? null
    : interval === "year" ? labels.billedYearly(money(Math.round((total / 12) * 100) / 100)) : rateLine(source, "month");
  return (
    <div data-plan={card.name} data-highlighted={hl || undefined} style={{ background: "var(--paper-0)", border: `1px solid ${hl ? "var(--vm-red)" : "var(--line-1)"}`, borderRadius: 22, padding: 26, position: "relative", textAlign: "left", boxShadow: hl ? "0 0 0 1px var(--vm-red), 0 22px 44px -22px rgba(10,10,12,.22)" : "0 1px 2px rgba(10,10,12,.04)", transform: hl ? "translateY(-10px)" : "none" }}>
      {card.badge && <span data-testid={`plan-badge-${card.name}`} style={{ position: "absolute", top: 18, right: 18, background: "var(--vm-red)", color: "#fff", fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, padding: "4px 9px", borderRadius: 999 }}>{card.badge}</span>}
      <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: FG, margin: 0 }}>{card.display}</h3>
      {card.blurb && <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: MUTED, marginTop: 4 }}>{card.blurb}</div>}
      <div data-testid={`plan-price-${card.name}`} style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "20px 0 4px", flexWrap: "wrap" }}>
        <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 44, letterSpacing: "-.03em", color: FG }}>{money(total)}</span>
        <span style={{ fontFamily: "var(--font-body)", fontSize: 14, color: MUTED }}>{perChannelTotal === null ? labels.flatSuffix : labels.priceSuffix(interval, channels)}</span>
      </div>
      <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: MUTED, minHeight: 18 }}>{subLine}</div>
      {card.action && (
        <Btn variant={card.action.variant ?? "primary"} onClick={card.action.onClick} disabled={card.action.disabled} style={{ width: "100%", marginTop: 18, whiteSpace: "normal" }}>{card.action.label}</Btn>
      )}
      {card.note && <div style={{ fontFamily: "var(--font-body)", fontSize: 12, color: MUTED, textAlign: "center", marginTop: 8 }}>{card.note}</div>}
      {card.footer && <div style={{ marginTop: 18 }}>{card.footer}</div>}
      <ul style={{ listStyle: "none", padding: 0, margin: "22px 0 0", display: "flex", flexDirection: "column", gap: 11 }}>
        {card.features.map((f) => {
          const Icon = f.added ? Plus : Check;
          return (
            <li key={f.label} data-added={f.added || undefined} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontFamily: "var(--font-body)", fontSize: 14, lineHeight: 1.35, fontWeight: f.added ? 600 : 400, color: f.added ? FG : "var(--ink-on-paper-2)" }}>
              <Icon size={16} strokeWidth={f.added ? 3 : 2} color={f.added ? "var(--vm-red)" : MUTED} aria-hidden style={{ flexShrink: 0, marginTop: 1 }} /><span>{f.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The controls and the cards. Pass `onChannelsChange` to let the visitor pick
 * a channel count (the public page); leave it out where the count is a fact
 * (Billing prices the channels the user has connected) and say so in `note`.
 */
export function PricingPlans({ plans, channels, onChannelsChange, interval, onIntervalChange, labels, note }: {
  plans: PricingPlanCard[];
  channels: number;
  onChannelsChange?: (n: number) => void;
  interval: Interval;
  onIntervalChange: (i: Interval) => void;
  labels: PricingLabels;
  note?: ReactNode;
}) {
  return (
    <div className="vm-plans">
      <style>{CSS}</style>
      <div className="vm-controls" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
        {onChannelsChange && <ChannelStepper value={channels} onChange={onChannelsChange} label={labels.channels} />}
        <IntervalToggle value={interval} onChange={onIntervalChange} monthly={labels.monthly} yearly={labels.yearly} />
      </div>
      {note && <p style={{ fontFamily: "var(--font-body)", fontSize: 14, color: "var(--ink-on-paper-2)", textAlign: "center", margin: "12px auto 0", maxWidth: 560 }}>{note}</p>}
      <div className="vm-pricing-grid" style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(Math.max(plans.length, 1), 3)},1fr)`, gap: 16, maxWidth: 1000, margin: "48px auto 0", alignItems: "start" }}>
        {plans.map((card) => <PlanCard key={card.name} card={card} channels={channels} interval={interval} labels={labels} />)}
      </div>
    </div>
  );
}
