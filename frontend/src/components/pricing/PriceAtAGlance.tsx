import { PRICING_PLANS, channelPrice, money } from "@/lib/pricing-tiers";
import { AT_A_GLANCE } from "@/lib/pricing-page";

const TH: React.CSSProperties = { padding: "12px 14px", textAlign: "left", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: 12, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--ink-on-paper-3)", borderBottom: "1px solid var(--line-1)", whiteSpace: "nowrap" };
const TD: React.CSSProperties = { padding: "12px 14px", fontFamily: "var(--font-body)", fontSize: 15, color: "var(--ink-on-paper-1)", borderBottom: "1px solid var(--line-1)", whiteSpace: "nowrap" };

/**
 * Static totals at common channel counts — real text, so a reader without
 * JavaScript (crawlers, AI agents, the prerendered HTML) still gets prices.
 */
export function PriceAtAGlance() {
  return (
    <div style={{ overflowX: "auto", border: "1px solid var(--line-1)", borderRadius: 18, background: "var(--paper-0)" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
        <thead>
          <tr>
            <th scope="col" rowSpan={2} style={{ ...TH, verticalAlign: "bottom" }}>{AT_A_GLANCE.channelsHeader}</th>
            {PRICING_PLANS.map((p) => (
              <th key={p.name} scope="colgroup" colSpan={2} style={{ ...TH, textAlign: "center", borderBottom: "none", color: "var(--ink-on-paper-1)", fontSize: 14, letterSpacing: 0, textTransform: "none" }}>{p.display}</th>
            ))}
          </tr>
          <tr>
            {PRICING_PLANS.flatMap((p) => [
              <th key={`${p.name}-m`} scope="col" style={{ ...TH, textAlign: "right" }}>Monthly</th>,
              <th key={`${p.name}-y`} scope="col" style={{ ...TH, textAlign: "right" }}>Yearly</th>,
            ])}
          </tr>
        </thead>
        <tbody>
          {AT_A_GLANCE.counts.map((n) => (
            <tr key={n}>
              <th scope="row" style={{ ...TD, fontWeight: 700, textAlign: "left" }}>{n} {n === 1 ? "channel" : "channels"}</th>
              {PRICING_PLANS.flatMap((p) => [
                <td key={`${p.name}-m`} style={{ ...TD, textAlign: "right", fontWeight: 600 }}>{money(channelPrice(p.name, "month", n) ?? 0)}<span style={{ color: "var(--ink-on-paper-3)", fontSize: 12 }}>/mo</span></td>,
                <td key={`${p.name}-y`} style={{ ...TD, textAlign: "right", color: "var(--ink-on-paper-2)" }}>{money(channelPrice(p.name, "year", n) ?? 0)}<span style={{ color: "var(--ink-on-paper-3)", fontSize: 12 }}>/yr</span></td>,
              ])}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
