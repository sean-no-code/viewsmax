// /compare: every product ViewsMax is compared with, each linking to its own
// page (src/lib/compare-pages.ts). Prerendered at build time, with /compare.md
// and /compare.json twins for AI agents.
import { Link } from "react-router-dom";
import { ArrowRight, FileJson, FileText } from "lucide-react";
import { LandingNav, LandingFooter } from "@/pages/landing/LandingChrome";
import { CARD, PRIMARY_BTN } from "@/components/agents/primitives";
import { CompetitorLogo } from "./logos";
import { useSeo } from "@/hooks/useSeo";
import { COMPARE_HUB_SEO, COMPARE_JSON_PATH, COMPARE_MD_PATH, COMPARE_PATH, COMPETITOR_LIST, buildCompareHubJsonLd, priceLabel } from "@/lib/compare-pages";

const SIGNUP = "/auth?tab=signup";

export default function CompareHub() {
  useSeo({ ...COMPARE_HUB_SEO, canonicalPath: COMPARE_PATH, ogImage: "https://viewsmax.com/og-image.png", jsonLd: buildCompareHubJsonLd() });
  const sorted = [...COMPETITOR_LIST].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div data-prerender-ready className="flex min-h-screen flex-col bg-paper-1 font-body text-ink-on-paper-1">
      <LandingNav />
      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
        <div className="flex flex-col items-center text-center">
          <span className="inline-flex items-center rounded-full border border-line-1 bg-paper-0 px-3.5 py-[7px] text-xs font-bold text-ink-on-paper-2">
            {COMPETITOR_LIST.length} comparisons · sources on every page
          </span>
          <h1 className="mb-4 mt-[22px] font-display text-[clamp(34px,5vw,56px)] font-extrabold leading-[1.02] tracking-[-0.03em] [text-wrap:balance]">
            Compare ViewsMax with the tools you're weighing up
          </h1>
          <p className="max-w-[680px] text-[19px] leading-[1.5] text-ink-on-paper-2 [text-wrap:pretty]">
            Pricing, channels, publishing features, analytics, revenue attribution and AI agent access, fact by fact. Competitor facts come from their own websites, with the date they were checked. Nothing is marked against a product its site doesn't mention.
          </p>
          <Link to={SIGNUP} className={`${PRIMARY_BTN} mt-8`}>Start for $0</Link>
          <p className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] font-semibold text-ink-on-paper-3">
            <span>For AI agents:</span>
            <a href={COMPARE_MD_PATH} className="inline-flex items-center gap-1 hover:text-ink-on-paper-1"><FileText className="h-3.5 w-3.5" aria-hidden /> Markdown index</a>
            <a href={COMPARE_JSON_PATH} className="inline-flex items-center gap-1 hover:text-ink-on-paper-1"><FileJson className="h-3.5 w-3.5" aria-hidden /> JSON index</a>
            <span>Any page: append .md or .json</span>
          </p>
        </div>

        <section className="mt-14" aria-labelledby="pages-h">
          <h2 id="pages-h" className="font-display text-[26px] font-extrabold leading-[1.06] tracking-[-0.025em]">ViewsMax vs. the rest</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {sorted.map((c) => (
              <li key={c.key}>
                <Link to={c.slug} className={`${CARD} group flex h-full items-center gap-3 p-4 transition-[border-color,box-shadow] hover:border-ink-on-paper-1 hover:shadow-[4px_4px_0_0_var(--vm-red)]`}>
                  <CompetitorLogo p={c} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">vs {c.name}</span>
                    <span className="block truncate text-[12.5px] text-ink-on-paper-2">{priceLabel(c) === "Custom pricing" ? "Custom pricing" : `from ${priceLabel(c)}`}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-on-paper-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            ["Stated in words", "Every cell says Yes, No, Partial or Not listed, with a note where a limit applies. Icons never carry the meaning alone."],
            ["Sourced and dated", "Each page lists the competitor pages it was read from and the date. If a fact drifts, tell us and we correct it."],
            ["Readable by agents", "Markdown and JSON twins of every page, JSON-LD in the head, and an entry in llms.txt. Claude, ChatGPT and Perplexity can cite them directly."],
          ].map(([t, d]) => (
            <article key={t} className={`${CARD} p-6`}>
              <h2 className="font-display text-[19px] font-bold leading-tight tracking-[-0.01em]">{t}</h2>
              <p className="mt-2 text-[15px] leading-[1.5] text-ink-on-paper-2">{d}</p>
            </article>
          ))}
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
