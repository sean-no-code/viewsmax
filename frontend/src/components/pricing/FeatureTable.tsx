import { Check, Minus } from "lucide-react";
import { PRICING_PLANS, perChannelFrom, money } from "@/lib/pricing-tiers";
import { FEATURE_SECTIONS, type FeatureCell } from "@/lib/pricing-page";

const LINE = "1px solid var(--line-1)";
const CELL: React.CSSProperties = { padding: "20px 22px", borderBottom: LINE, fontFamily: "var(--font-body)", fontSize: 15, verticalAlign: "middle" };
/** A plan column: centred, ruled off from the feature column, the popular plan tinted. */
const planCell = (popular: boolean): React.CSSProperties => ({ ...CELL, textAlign: "center", borderLeft: LINE, background: popular ? "var(--paper-1)" : "var(--paper-0)" });
const HEAD: React.CSSProperties = { position: "sticky", top: 64, zIndex: 2, borderBottom: "2px solid var(--line-2)" };

function Cell({ value, included }: { value: FeatureCell; included: string }) {
  if (value === true) return <span aria-label={included} style={{ color: "var(--ink-on-paper-1)", display: "inline-flex" }}><Check size={20} strokeWidth={2.25} /></span>;
  if (value === false) return <span aria-label="Not included" style={{ color: "var(--ink-on-paper-3)", display: "inline-flex" }}><Minus size={18} /></span>;
  return <span style={{ fontWeight: 600, fontSize: 13.5, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--ink-on-paper-1)" }}>{value}</span>;
}

/**
 * The feature comparison table under the cards: one feature per row, its name
 * as the title and a line of explanation underneath. The header row of plan
 * names stays visible while the table scrolls (sticky under the site nav).
 */
export function FeatureTable() {
  return (
    <div className="vm-feature-table" style={{ border: LINE, borderRadius: 18, background: "var(--paper-0)" }}>
      <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
        <thead>
          <tr>
            <th scope="col" style={{ ...CELL, ...HEAD, background: "var(--paper-0)", textAlign: "left", fontWeight: 700, fontSize: 13, color: "var(--ink-on-paper-3)", textTransform: "uppercase", letterSpacing: ".08em" }}>Features</th>
            {PRICING_PLANS.map((p) => (
              <th key={p.name} scope="col" style={{ ...planCell(p.popular), ...HEAD, width: "18%" }}>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 17, color: "var(--ink-on-paper-1)" }}>{p.display}</div>
                <div style={{ fontSize: 12.5, color: "var(--ink-on-paper-3)", fontWeight: 500 }}>from {money(perChannelFrom(p.name) ?? 0)}/mo per channel</div>
              </th>
            ))}
          </tr>
        </thead>
        {FEATURE_SECTIONS.map((section) => (
          <tbody key={section.title}>
            <tr>
              <th scope="rowgroup" colSpan={PRICING_PLANS.length + 1} style={{ textAlign: "left", background: "var(--ink-on-paper-1)", color: "var(--paper-0)", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 15, letterSpacing: "-.01em", padding: "13px 22px" }}>{section.title}</th>
            </tr>
            {section.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" style={{ ...CELL, textAlign: "left", fontWeight: 400 }}>
                  <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17, letterSpacing: "-.015em", lineHeight: 1.25, color: "var(--ink-on-paper-1)" }}>{row.label}</div>
                  <div style={{ fontSize: 14.5, lineHeight: 1.5, color: "var(--ink-on-paper-2)", marginTop: 4, maxWidth: 440 }}>{row.desc}</div>
                </th>
                {PRICING_PLANS.map((p) => (
                  <td key={p.name} style={planCell(p.popular)}><Cell value={row.cells[p.name]} included={`Included in ${p.display}`} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
