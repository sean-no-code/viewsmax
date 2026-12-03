import { Minus, Plus } from "lucide-react";
import { MAX_CHANNELS, MIN_CHANNELS } from "@/lib/pricing-tiers";

const BTN: React.CSSProperties = {
  width: 40, height: 40, borderRadius: 999, border: "1px solid var(--line-2)", background: "var(--paper-0)",
  color: "var(--ink-on-paper-1)", display: "grid", placeItems: "center", cursor: "pointer",
};

/** How many channels to price: −/+ around a number input, 1–MAX_CHANNELS. */
export function ChannelStepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const clamp = (n: number) => Math.min(MAX_CHANNELS, Math.max(MIN_CHANNELS, Math.round(n) || MIN_CHANNELS));
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <label htmlFor="pricing-channels" style={{ fontFamily: "var(--font-body)", fontWeight: 600, fontSize: 15, color: "var(--ink-on-paper-2)" }}>{label}</label>
      <button type="button" aria-label="Fewer channels" style={BTN} disabled={value <= MIN_CHANNELS} onClick={() => onChange(clamp(value - 1))}>
        <Minus size={16} />
      </button>
      <input
        id="pricing-channels"
        type="number"
        inputMode="numeric"
        min={MIN_CHANNELS}
        max={MAX_CHANNELS}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        style={{ width: 64, height: 40, textAlign: "center", borderRadius: 10, border: "1px solid var(--line-2)", background: "var(--paper-0)", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 18, color: "var(--ink-on-paper-1)" }}
      />
      <button type="button" aria-label="More channels" style={BTN} disabled={value >= MAX_CHANNELS} onClick={() => onChange(clamp(value + 1))}>
        <Plus size={16} />
      </button>
    </div>
  );
}
