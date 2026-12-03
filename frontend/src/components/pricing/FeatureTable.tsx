import { Check, Minus } from "lucide-react";
import { PRICING_PLANS, perChannelFrom, money } from "@/lib/pricing-tiers";
import { FEATURE_SECTIONS, type FeatureCell } from "@/lib/pricing-page";

const CELL: React.CSSProperties = { padding: "14px 16px", borderBottom: "1px solid var(--line-1)", fontFamily: "var(--font-body)", fontSize: 15, verticalAlign: "middle" };

function Cell({ value, included }: { value: FeatureCell; included: string }) {
  if (value === true) return <span aria-label={included} style={{ display: "inline-grid", placeItems: "center", width: 24, height: 24, borderRadius: 999, background: "var(--vm-volt-tint-l, rgba(0,0,0,.05))", color: "var(--ink-on-paper-1)" }}><Check size={15} strokeWidth={2.5} /></span>;
  if (value === false) return <span aria-label="Not included" style={{ color: "var(--ink-on-paper-3)", display: "inline-flex" }}><Minus size={16} /></span>;
  return <span style={{ fontWeight: 600, color: "var(--ink-on-paper-1)" }}>{value}</span>;
}

/**
 * The feature comparison table under the cards. The header row of plan names
 * stays visible while the table scrolls (sticky under the site nav).
 */
export function FeatureTable() {
  return (
    <div className="vm-feature-table" style={{ border: "1px solid var(--line-1)", borderRadius: 18, background: "var(--paper-0)" }}>
      <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
        <thead>
          <tr>
            <th scope="col" style={{ ...CELL, position: "sticky", top: 64, zIndex: 2, background: "var(--paper-0)", textAlign: "left", fontWeight: 700, fontSize: 13, color: "var(--ink-on-paper-3)", textTransform: "uppercase", letterSpacing: ".08em", borderBottom: "2px solid var(--line-2)" }}>Features</th>
            {PRICING_PLANS.map((p) => (
              <th key={p.name} scope="col" style={{ ...CELL, position: "sticky", top: 64, zIndex: 2, background: "var(--paper-0)", textAlign: "center", borderBottom: "2px solid var(--line-2)", width: "18%" }}>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--ink-on-paper-1)" }}>{p.display}</div>
                <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-3)", fontWeight: 500 }}>from {money(perChannelFrom(p.name) ?? 0)}/mo per channel</div>
              </th>
            ))}
          </tr>
        </thead>
        {FEATURE_SECTIONS.map((section) => (
          <tbody key={section.title}>
            <tr>
              <th scope="rowgroup" colSpan={PRICING_PLANS.length + 1} style={{ ...CELL, textAlign: "left", background: "var(--paper-1)", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 14, color: "var(--ink-on-paper-1)", padding: "12px 16px" }}>{section.title}</th>
            </tr>
            {section.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" style={{ ...CELL, textAlign: "left", fontWeight: 500, color: "var(--ink-on-paper-2)", lineHeight: 1.4 }}>{row.label}</th>
                {PRICING_PLANS.map((p) => (
                  <td key={p.name} style={{ ...CELL, textAlign: "center" }}><Cell value={row.cells[p.name]} included={`Included in ${p.display}`} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
