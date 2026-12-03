import { ChevronDown } from "lucide-react";
import { FAQ } from "@/lib/pricing-page";

/** The pricing FAQ as native <details>, so the answers are in the HTML and readable without JavaScript. */
export function PricingFaq() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 760, margin: "0 auto" }}>
      {FAQ.map((item) => (
        <details key={item.q} className="vm-faq" style={{ background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: 14, padding: "0 20px" }}>
          <summary style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, cursor: "pointer", listStyle: "none", padding: "16px 0", fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--ink-on-paper-1)" }}>
            {item.q}
            <ChevronDown size={18} className="vm-faq-chev" style={{ flexShrink: 0, color: "var(--ink-on-paper-3)", transition: "transform var(--dur)" }} />
          </summary>
          <p style={{ margin: "0 0 18px", fontFamily: "var(--font-body)", fontSize: 15, lineHeight: 1.55, color: "var(--ink-on-paper-2)" }}>{item.a}</p>
        </details>
      ))}
    </div>
  );
}
