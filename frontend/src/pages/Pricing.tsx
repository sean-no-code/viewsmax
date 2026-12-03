// The public pricing page: per-channel plans priced live for a channel count
// and interval, a static price table, the feature comparison and the FAQ.
// English only (the localized homepages link here, so no language picker).
// Copy in src/lib/pricing-page.ts, numbers in src/lib/pricing-tiers.ts.
// Prerendered at build time (src/lib/static-page-body.tsx), so the first
// render — one channel, monthly — is what crawlers and AI agents read.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Btn, LandingNav, LandingFooter } from "@/pages/landing/LandingChrome";
import { ChannelStepper } from "@/components/pricing/ChannelStepper";
import { IntervalToggle } from "@/components/pricing/IntervalToggle";
import { PlanCards } from "@/components/pricing/PlanCards";
import { PriceAtAGlance } from "@/components/pricing/PriceAtAGlance";
import { FeatureTable } from "@/components/pricing/FeatureTable";
import { PricingFaq } from "@/components/pricing/PricingFaq";
import { useSeo } from "@/hooks/useSeo";
import { AT_A_GLANCE, CHANNEL_NOTE, COMPARE, PRICING_CTA, PRICING_HERO, PRICING_PATH, PRICING_SEO, buildPricingJsonLd } from "@/lib/pricing-page";
import type { Interval } from "@/lib/pricing-tiers";

const AUTH = "/auth";

const PRICING_CSS = `
.vm-pricing a { transition: color var(--dur); }
.vm-pricing .vm-faq summary::-webkit-details-marker { display: none; }
.vm-pricing .vm-faq[open] .vm-faq-chev { transform: rotate(180deg); }
/* Desktop: clip to the rounded corners so the plan header can stick under the nav.
   Phones: the four columns don't fit, so the table scrolls sideways instead. */
.vm-pricing .vm-feature-table { overflow: clip; }
@media (max-width: 860px) {
  .vm-pricing .vm-feature-table { overflow: auto hidden; }
  .vm-pricing .vm-feature-table table { min-width: 640px; }
  .vm-pricing .vm-feature-table th { position: static !important; }
  .vm-pricing .vm-pricing-grid { grid-template-columns: 1fr !important; max-width: 480px !important; }
  .vm-pricing .vm-pricing-grid > div { transform: none !important; }
  .vm-pricing .vm-controls { flex-direction: column; align-items: center; }
}
`;

function SectionHeading({ eyebrow, title, sub }: { eyebrow?: string; title: string; sub?: string }) {
  return (
    <div style={{ textAlign: "center", maxWidth: 680, margin: "0 auto" }}>
      {eyebrow && <div className="vm-eyebrow" style={{ color: "var(--vm-red)" }}>{eyebrow}</div>}
      <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "clamp(26px,3.6vw,40px)", letterSpacing: "-.03em", lineHeight: 1.06, color: "var(--ink-on-paper-1)", margin: "12px 0 0" }}>{title}</h2>
      {sub && <p style={{ fontFamily: "var(--font-body)", fontSize: 16.5, color: "var(--ink-on-paper-2)", lineHeight: 1.5, margin: "14px auto 0", maxWidth: 580 }}>{sub}</p>}
    </div>
  );
}

export default function Pricing() {
  const navigate = useNavigate();
  const [channels, setChannels] = useState(1);
  const [interval, setInterval] = useState<Interval>("month");

  useSeo({ ...PRICING_SEO, canonicalPath: PRICING_PATH, ogImage: "https://viewsmax.com/og-image.png", jsonLd: buildPricingJsonLd() });

  return (
    <div className="vm-pricing" data-prerender-ready style={{ background: "var(--paper-1)", minHeight: "100vh" }}>
      <style>{PRICING_CSS}</style>
      <LandingNav />

      {/* Hero: headline + the two controls that price the cards. */}
      <section style={{ position: "relative", maxWidth: 1200, margin: "0 auto", padding: "72px 24px 0", textAlign: "center" }}>
        <div className="vm-eyebrow" style={{ color: "var(--vm-red)" }}>{PRICING_HERO.eyebrow}</div>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(34px,5.4vw,62px)", letterSpacing: "-.035em", lineHeight: 1, color: "var(--ink-on-paper-1)", margin: "14px 0 0" }}>{PRICING_HERO.title}</h1>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 18, color: "var(--ink-on-paper-2)", lineHeight: 1.5, margin: "18px auto 0", maxWidth: 600 }}>{PRICING_HERO.sub}</p>
        <div className="vm-controls" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 20, flexWrap: "wrap", marginTop: 34 }}>
          <ChannelStepper value={channels} onChange={setChannels} label={PRICING_HERO.channelsLabel} />
          <IntervalToggle value={interval} onChange={setInterval} monthly={PRICING_HERO.monthly} yearly={PRICING_HERO.yearly} />
        </div>
      </section>

      <section style={{ maxWidth: 1200, margin: "0 auto", padding: "48px 24px 0" }}>
        <PlanCards channels={channels} interval={interval} />
      </section>

      {/* What a channel is */}
      <section style={{ maxWidth: 760, margin: "0 auto", padding: "56px 24px 0" }}>
        <div style={{ background: "var(--paper-0)", border: "1px solid var(--line-1)", borderRadius: 18, padding: "22px 26px" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 19, color: "var(--ink-on-paper-1)", margin: 0 }}>{CHANNEL_NOTE.title}</h2>
          <p style={{ fontFamily: "var(--font-body)", fontSize: 15.5, lineHeight: 1.55, color: "var(--ink-on-paper-2)", margin: "10px 0 0" }}>{CHANNEL_NOTE.body}</p>
        </div>
      </section>

      {/* Static totals */}
      <section style={{ maxWidth: 1000, margin: "0 auto", padding: "88px 24px 0" }}>
        <SectionHeading title={AT_A_GLANCE.title} sub={AT_A_GLANCE.sub} />
        <div style={{ marginTop: 32 }}><PriceAtAGlance /></div>
      </section>

      {/* Feature comparison */}
      <section id="compare" style={{ maxWidth: 1100, margin: "0 auto", padding: "96px 24px 0", scrollMarginTop: 80 }}>
        <SectionHeading eyebrow={COMPARE.eyebrow} title={COMPARE.title} sub={COMPARE.sub} />
        <div style={{ marginTop: 36 }}><FeatureTable /></div>
      </section>

      {/* FAQ */}
      <section style={{ maxWidth: 1100, margin: "0 auto", padding: "96px 24px 0" }}>
        <SectionHeading eyebrow="FAQ" title="Questions about pricing" />
        <div style={{ marginTop: 32 }}><PricingFaq /></div>
      </section>

      {/* CTA band (same shape as the homepage's) */}
      <section style={{ maxWidth: 1200, margin: "0 auto", padding: "96px 24px 96px" }}>
        <div style={{ background: "var(--vm-red)", borderRadius: 30, padding: "clamp(40px,6vw,72px)", textAlign: "center", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,.16) 1px, transparent 1px)", backgroundSize: "24px 24px", opacity: .5 }} />
          <div style={{ position: "relative" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "clamp(32px,5vw,60px)", letterSpacing: "-.035em", lineHeight: .98, color: "#fff", margin: 0 }}>{PRICING_CTA.title[0]}<br />{PRICING_CTA.title[1]}</h2>
            <p style={{ fontFamily: "var(--font-body)", fontSize: 18, color: "rgba(255,255,255,.92)", margin: "20px auto 0", maxWidth: 480 }}>{PRICING_CTA.body}</p>
            <div style={{ marginTop: 30, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}><Btn variant="dark" size="lg" onClick={() => navigate(AUTH)}>{PRICING_CTA.cta}</Btn></div>
            <div style={{ fontFamily: "var(--font-body)", fontSize: 13, color: "rgba(255,255,255,.85)", marginTop: 10 }}>{PRICING_HERO.trial}</div>
          </div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}
