import { Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Btn, type Variant } from "@/pages/landing/LandingChrome";
import { PRICING_PLANS, channelPrice, intervalSuffix, money, rateLine, type Interval } from "@/lib/pricing-tiers";
import { CARD_FEATURES, PRICING_HERO } from "@/lib/pricing-page";

const AUTH = "/auth";
const VARIANTS: Record<string, Variant> = { starter: "outline", creator: "primary", agency: "dark" };

/** The three plan cards, priced live for `channels` channels per `interval`. */
export function PlanCards({ channels, interval }: { channels: number; interval: Interval }) {
  const navigate = useNavigate();
  return (
    <div className="vm-pricing-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, maxWidth: 1000, margin: "0 auto", alignItems: "start" }}>
      {PRICING_PLANS.map((p) => {
        const hl = p.popular;
        const total = channelPrice(p.name, interval, channels) ?? 0;
        const perMonth = interval === "year" ? total / 12 : total;
        const fg = hl ? "var(--fg-1)" : "var(--ink-on-paper-1)";
        const muted = hl ? "var(--fg-3)" : "var(--ink-on-paper-3)";
        return (
          <div key={p.name} data-plan={p.name} style={{ background: hl ? "var(--ink-900)" : "var(--paper-0)", border: hl ? "none" : "1px solid var(--line-1)", borderRadius: 22, padding: 26, position: "relative", boxShadow: hl ? "var(--shadow-lg)" : "none", transform: hl ? "translateY(-10px)" : "none" }}>
            {hl && <span style={{ position: "absolute", top: 18, right: 18, background: "var(--vm-red)", color: "#fff", fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, padding: "4px 9px", borderRadius: 999 }}>{PRICING_HERO.popular}</span>}
            <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 20, color: fg, margin: 0 }}>{p.display}</h3>
            <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: muted, marginTop: 4 }}>{p.blurb}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "20px 0 4px", flexWrap: "wrap" }}>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: 44, letterSpacing: "-.03em", color: fg }}>{money(total)}</span>
              <span style={{ fontFamily: "var(--font-body)", fontSize: 14, color: muted }}>{intervalSuffix(interval)} {PRICING_HERO.forChannels(channels)}</span>
            </div>
            <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: muted, minHeight: 18 }}>
              {interval === "year" ? `${money(Math.round(perMonth * 100) / 100)}/mo billed yearly · 2 months free` : rateLine(p.name, "month")}
            </div>
            <Btn variant={VARIANTS[p.name]} onClick={() => navigate(AUTH)} style={{ width: "100%", marginTop: 18 }}>{PRICING_HERO.cta}</Btn>
            <div style={{ fontFamily: "var(--font-body)", fontSize: 12, color: muted, textAlign: "center", marginTop: 8 }}>{PRICING_HERO.trial}</div>
            <ul style={{ listStyle: "none", padding: 0, margin: "22px 0 0", display: "flex", flexDirection: "column", gap: 11 }}>
              {CARD_FEATURES[p.name].map((f) => (
                <li key={f} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontFamily: "var(--font-body)", fontSize: 14, lineHeight: 1.35, color: hl ? "var(--fg-2)" : "var(--ink-on-paper-2)" }}>
                  <Check size={16} color={hl ? "var(--vm-volt)" : "var(--vm-red)"} style={{ flexShrink: 0, marginTop: 1 }} /><span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
