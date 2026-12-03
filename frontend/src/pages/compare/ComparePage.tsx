// Shared page for the comparisons (/compare/buffer, /compare/hootsuite, ...).
// Content comes from src/lib/compare-pages.ts; the layout is the house style
// (primitives shared with the agent and channel guides). Prerendered at build
// time with head tags and body, plus a Markdown and a JSON twin, so an AI agent
// fetching the URL gets the facts without running JavaScript. Every table cell
// carries its value as text ("Yes", "No", "Partial", "Not listed").
import { Link } from "react-router-dom";
import { ArrowRight, Check, FileJson, FileText, Minus, CircleHelp, CircleDot } from "lucide-react";
import { LandingNav, LandingFooter } from "@/pages/landing/LandingChrome";
import { Accordion, CARD, H2, OUTLINE_BTN, PRIMARY_BTN } from "@/components/agents/primitives";
import { useSeo } from "@/hooks/useSeo";
import { CHANNEL_LIST } from "@/lib/channel-pages";
import {
  COMPARE_PATH, COMPETITOR_LIST, COMPETITORS_BY_KEY, FEATURE_GROUPS, FEATURE_ROWS, TRI_TEXT, VIEWSMAX,
  agentSummary, buildCompareJsonLd, channelRows, compareJsonPath, compareMdPath, compareSeo, faq, featureRows, planText, priceRows, priceText, tallyText, verdict,
  type Cell, type Competitor, type PriceRow, type ProductProfile, type Row, type Tri,
} from "@/lib/compare-pages";
import { PRICING_PLANS, money as usd } from "@/lib/pricing-tiers";
import { CompetitorLogo, ProductLogo, ViewsMaxLogo } from "./logos";

const SIGNUP = "/auth?tab=signup";
const OG_IMAGE = "https://viewsmax.com/og-image.png";

const ICON: Record<Tri, typeof Check> = { yes: Check, no: Minus, partial: CircleDot, unknown: CircleHelp };
const TONE: Record<Tri, string> = {
  yes: "text-vm-red",
  no: "text-ink-on-paper-3",
  partial: "text-ink-on-paper-1",
  unknown: "text-ink-on-paper-3",
};

function Value({ cell }: { cell: Cell }) {
  const Icon = ICON[cell.v];
  return (
    <span className="inline-flex items-start gap-1.5">
      <Icon className={`mt-[3px] h-3.5 w-3.5 shrink-0 ${TONE[cell.v]}`} aria-hidden />
      <span>
        <span className={`font-bold ${cell.v === "unknown" ? "text-ink-on-paper-3" : ""}`}>{TRI_TEXT[cell.v]}</span>
        {cell.note && <span className="block text-[13px] leading-snug text-ink-on-paper-2">{cell.note}</span>}
      </span>
    </span>
  );
}

/** Three-column comparison table: the row, ViewsMax, the competitor. */
function CompareTable({ caption, first, name, rows }: { caption: string; first: string; name: string; rows: Row[] }) {
  return (
    <div className={`${CARD} mt-6 overflow-x-auto`}>
      <table className="w-full border-collapse text-left text-[15px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line-1 text-xs font-bold uppercase tracking-[0.08em] text-ink-on-paper-3">
            <th scope="col" className="px-5 py-3 font-bold">{first}</th>
            <th scope="col" className="px-5 py-3 font-bold text-ink-on-paper-1">ViewsMax</th>
            <th scope="col" className="px-5 py-3 font-bold text-ink-on-paper-1">{name}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-line-1 last:border-b-0 align-top">
              <th scope="row" className="w-[38%] px-5 py-3 font-semibold">
                {r.label}
                {r.definition && <span className="block text-[13px] font-normal leading-snug text-ink-on-paper-3">{r.definition}</span>}
              </th>
              <td className="px-5 py-3"><Value cell={r.viewsmax} /></td>
              <td className="px-5 py-3"><Value cell={r.other} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Monthly cost at 1, 10, 50 and 100 channels: ViewsMax's three plans next to the competitor's cheapest listed plan. */
function OtherPrice({ c, at }: { c: Competitor; at: PriceRow["other"] }) {
  if (!at) return <span className="font-bold text-ink-on-paper-3">Not researched</span>;
  if (at.price == null)
    return (
      <span>
        <span className="font-bold text-ink-on-paper-3">No listed price</span>
        {at.note && <span className="block text-[13px] leading-snug text-ink-on-paper-2">{at.note}</span>}
      </span>
    );
  return (
    <span>
      <span className="font-bold">{priceText(at.price, c.pricing.price_currency)}</span>
      <span className="text-[12px] font-semibold text-ink-on-paper-3">/mo</span>
      {at.plan && <span className="ml-1.5 text-[13px] font-semibold text-ink-on-paper-2">{at.plan}</span>}
      {at.note && <span className="block text-[13px] leading-snug text-ink-on-paper-2">{at.note}</span>}
    </span>
  );
}

function PriceByChannels({ c }: { c: Competitor }) {
  const rows = priceRows(c);
  return (
    <>
    {/* Phones: one card per channel count, so the competitor is never scrolled off-screen. */}
    <ul className="mt-6 space-y-3 sm:hidden" aria-label={`Monthly price by number of channels: ViewsMax vs ${c.name}`}>
      {rows.map((r) => (
        <li key={r.channels} className={`${CARD} p-4`}>
          <div className="font-display text-[17px] font-extrabold">{r.channels} {r.channels === 1 ? "channel" : "channels"}</div>
          <dl className="mt-2 grid grid-cols-3 gap-2 text-[14px]">
            {r.viewsmax.map((v) => (
              <div key={v.plan}>
                <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-ink-on-paper-3">ViewsMax {v.plan}</dt>
                <dd className="font-bold">{usd(v.price)}<span className="text-[12px] font-semibold text-ink-on-paper-3">/mo</span></dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 border-t border-line-1 pt-3 text-[14px]">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-ink-on-paper-3"><CompetitorLogo p={c} size={18} />{c.name}</div>
            <OtherPrice c={c} at={r.other} />
          </div>
        </li>
      ))}
    </ul>
    <div className={`${CARD} mt-6 hidden overflow-x-auto sm:block`}>
      <table className="w-full min-w-[680px] border-collapse text-left text-[15px]">
        <caption className="sr-only">Monthly price by number of channels: ViewsMax vs {c.name}</caption>
        <thead>
          <tr className="border-b border-line-1 text-xs font-bold uppercase tracking-[0.08em] text-ink-on-paper-3">
            <th scope="col" className="px-5 py-3 font-bold">Channels</th>
            {PRICING_PLANS.map((pl) => (
              <th key={pl.name} scope="col" className="px-4 py-3 text-right font-bold text-ink-on-paper-1">
                ViewsMax <span className="block normal-case tracking-normal text-ink-on-paper-3">{pl.display}</span>
              </th>
            ))}
            <th scope="col" className="w-[34%] px-5 py-3 font-bold text-ink-on-paper-1">
              <span className="inline-flex items-center gap-2"><CompetitorLogo p={c} size={22} />{c.name}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.channels} className="border-b border-line-1 align-top last:border-b-0">
              <th scope="row" className="whitespace-nowrap px-5 py-3 font-semibold">{r.channels} {r.channels === 1 ? "channel" : "channels"}</th>
              {r.viewsmax.map((v) => (
                <td key={v.plan} className="whitespace-nowrap px-4 py-3 text-right font-bold">
                  {usd(v.price)}<span className="text-[12px] font-semibold text-ink-on-paper-3">/mo</span>
                </td>
              ))}
              <td className="px-5 py-3"><OtherPrice c={c} at={r.other} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}

/** One product's side of the feature list: every feature with its value, and the count on top. */
function FeatureList({ p, lead }: { p: ProductProfile; lead?: boolean }) {
  return (
    <article className={`${CARD} p-6`}>
      {lead && <div className="-mx-6 -mt-6 mb-5 h-1.5 rounded-t-[18px] bg-vm-red" />}
      <div className="flex items-center gap-3">
        <ProductLogo p={p} size={40} />
        <div>
          <h3 className="font-display text-[22px] font-extrabold leading-tight tracking-[-0.02em]">{p.name}</h3>
          <p className="text-[14px] font-semibold text-ink-on-paper-2">{tallyText(p)}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-[14.5px]" aria-label={`${p.name} features`}>
        {FEATURE_ROWS.map((r) => {
          const cell = p.features[r.key] ?? { v: "unknown" as const };
          const Icon = ICON[cell.v];
          return (
            <li key={r.key} className="flex items-start gap-2">
              <Icon className={`mt-[3px] h-3.5 w-3.5 shrink-0 ${TONE[cell.v]}`} aria-hidden />
              <span className={cell.v === "yes" ? "" : "text-ink-on-paper-2"}>
                {r.label}
                <span className="sr-only">: </span>
                <span className={`ml-1.5 text-[12px] font-bold uppercase tracking-[0.04em] ${cell.v === "yes" ? "text-vm-red" : "text-ink-on-paper-3"}`}>{TRI_TEXT[cell.v]}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function Profile({ p, lead }: { p: Competitor | typeof VIEWSMAX; lead?: boolean }) {
  return (
    <article className={`${CARD} p-6`}>
      {lead && <div className="-mx-6 -mt-6 mb-5 h-1.5 rounded-t-[18px] bg-vm-red" />}
      <div className="flex items-center gap-3">
        <ProductLogo p={p} size={40} />
        <h3 className="font-display text-[22px] font-extrabold tracking-[-0.02em]">{p.name}</h3>
      </div>
      <a href={p.website} target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-ink-on-paper-3 hover:text-ink-on-paper-1">{p.website.replace(/^https?:\/\//, "")}</a>
      <p className="mt-3 text-[15px] leading-[1.55] text-ink-on-paper-2">{p.summary}</p>
      <p className="mt-3 text-[15px] leading-[1.55]"><span className="font-bold">Best for:</span> {p.best_for}</p>
    </article>
  );
}

function PricingCard({ p }: { p: Competitor | typeof VIEWSMAX }) {
  const pr = p.pricing;
  return (
    <div className={`${CARD} p-6`}>
      <div className="flex items-center gap-2.5">
        <ProductLogo p={p} size={32} />
        <h3 className="font-display text-[19px] font-bold tracking-[-0.01em]">{p.name}</h3>
      </div>
      <p className="mt-3 font-display text-[30px] font-black leading-none tracking-[-0.03em]">{pr.starting_price}</p>
      <dl className="mt-4 space-y-2 text-[14px]">
        <div className="flex gap-2"><dt className="w-24 shrink-0 font-bold">Free plan</dt><dd className="text-ink-on-paper-2">{pr.free_plan == null ? "Not listed" : pr.free_plan ? "Yes" : "No"}</dd></div>
        <div className="flex gap-2"><dt className="w-24 shrink-0 font-bold">Free trial</dt><dd className="text-ink-on-paper-2">{pr.trial ?? "Not listed"}</dd></div>
        <div className="flex gap-2"><dt className="w-24 shrink-0 font-bold">Billing</dt><dd className="text-ink-on-paper-2">{pr.billing_unit ?? "Not listed"}</dd></div>
      </dl>
      <ul className="mt-4 space-y-1.5 border-t border-line-1 pt-4 text-[14px]" aria-label={`${p.name} plans`}>
        {pr.plans.length ? pr.plans.map((pl) => <li key={pl.name} className="text-ink-on-paper-2">{planText(pl)}</li>) : <li className="text-ink-on-paper-3">Plans not listed</li>}
      </ul>
      {pr.source && <a href={pr.source} target="_blank" rel="noreferrer" className="mt-4 inline-block text-[12.5px] font-semibold text-ink-on-paper-3 hover:text-ink-on-paper-1">Source: {pr.source.replace(/^https?:\/\//, "")}</a>}
    </div>
  );
}

export default function ComparePage({ competitor }: { competitor: string }) {
  const c = COMPETITORS_BY_KEY[competitor];
  const seo = compareSeo(c);
  useSeo({ ...seo, canonicalPath: c.slug, ogImage: OG_IMAGE, jsonLd: buildCompareJsonLd(c) });
  const v = verdict(c);
  const others = COMPETITOR_LIST.filter((o) => o.key !== c.key).slice(0, 12);

  return (
    <div data-prerender-ready className="flex min-h-screen flex-col bg-paper-1 font-body text-ink-on-paper-1">
      <LandingNav />

      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
        <nav aria-label="Breadcrumb" className="mb-6 text-[13px] font-semibold text-ink-on-paper-3">
          <Link to={COMPARE_PATH} className="hover:text-ink-on-paper-1">Compare</Link>
          <span className="mx-1.5" aria-hidden>/</span>
          <span className="text-ink-on-paper-2" aria-current="page">ViewsMax vs {c.name}</span>
        </nav>

        {/* Hero */}
        <section>
          <div className="flex items-center gap-3">
            <ViewsMaxLogo size={56} />
            <span className="font-display text-[15px] font-extrabold text-ink-on-paper-3">VS</span>
            <CompetitorLogo p={c} size={56} />
            <span className="ml-2 inline-flex items-center rounded-full border border-line-1 bg-paper-0 px-3.5 py-[7px] text-xs font-bold text-ink-on-paper-2">
              Comparison · checked {c.checked}
            </span>
          </div>
          <h1 className="mt-6 font-display text-[clamp(34px,5vw,54px)] font-extrabold leading-[1.02] tracking-[-0.03em] [text-wrap:balance]">
            ViewsMax vs {c.name}
          </h1>
          <p className="mt-5 max-w-[680px] text-[19px] leading-[1.5] text-ink-on-paper-2 [text-wrap:pretty]">
            Pricing, channels, publishing features, analytics and AI agent access, side by side. Facts about {c.name} come from its public website; every value is stated in words, with sources at the bottom.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={SIGNUP} className={PRIMARY_BTN}>Start ViewsMax for $0</Link>
            <a href="#verdict" className={OUTLINE_BTN}>Skip to the verdict</a>
          </div>
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-semibold text-ink-on-paper-3">
            <span>For AI agents:</span>
            <a href={compareMdPath(c)} className="inline-flex items-center gap-1 hover:text-ink-on-paper-1"><FileText className="h-3.5 w-3.5" aria-hidden /> Markdown version</a>
            <a href={compareJsonPath(c)} className="inline-flex items-center gap-1 hover:text-ink-on-paper-1"><FileJson className="h-3.5 w-3.5" aria-hidden /> JSON version</a>
          </p>
        </section>

        {/* Summary: plain sentences an agent can quote */}
        <section className={`${CARD} mt-12 p-6`} aria-labelledby="summary-h">
          <h2 id="summary-h" className="text-xs font-bold uppercase tracking-[0.08em] text-ink-on-paper-3">Summary</h2>
          <ul className="mt-3 space-y-2 text-[15px] leading-[1.55]">
            {agentSummary(c).map((s) => (
              <li key={s} className="flex items-start gap-2"><Check className="mt-[5px] h-3.5 w-3.5 shrink-0 text-vm-red" aria-hidden />{s}</li>
            ))}
          </ul>
        </section>

        {/* Profiles */}
        <section className="mt-20">
          <h2 className={H2}>What each product is</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <Profile p={VIEWSMAX} lead />
            <Profile p={c} />
          </div>
        </section>

        {/* Pricing */}
        <section className="mt-20" id="pricing">
          <h2 className={H2}>Pricing</h2>
          <p className="mt-3 max-w-[680px] text-[16px] leading-[1.5] text-ink-on-paper-2">USD per month as listed on each pricing page. ViewsMax plans are flat: no per-user or per-channel multiplier.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <PricingCard p={VIEWSMAX} />
            <PricingCard p={c} />
          </div>
        </section>

        {/* Price by number of channels */}
        <section className="mt-20" id="price-by-channels">
          <h2 className={H2}>Price by number of channels</h2>
          <p className="mt-3 max-w-[720px] text-[16px] leading-[1.5] text-ink-on-paper-2">
            What one user pays per month to publish to 1, 10, 50 and 100 channels. ViewsMax bills per connected channel and the rate drops as you add more; yearly is ten times monthly. For {c.name}, the cheapest listed plan that covers that many channels.
          </p>
          <PriceByChannels c={c} />
        </section>

        {/* Feature comparison list */}
        <section className="mt-20" id="features">
          <h2 className={H2}>Feature comparison</h2>
          <p className="mt-3 max-w-[720px] text-[16px] leading-[1.5] text-ink-on-paper-2">
            All {FEATURE_ROWS.length} features at a glance. "Not listed" means {c.name}'s site doesn't say; it is not counted against them. The tables further down define each feature and add notes.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <FeatureList p={VIEWSMAX} lead />
            <FeatureList p={c} />
          </div>
        </section>

        {/* Channels */}
        <section className="mt-20" id="channels">
          <h2 className={H2}>Channels</h2>
          <p className="mt-3 max-w-[680px] text-[16px] leading-[1.5] text-ink-on-paper-2">
            The {CHANNEL_LIST.length} channels ViewsMax publishes to, and whether {c.name} lists each one.
            {c.channels.other.length > 0 && <> {c.name} also posts to {c.channels.other.join(", ")}, which ViewsMax doesn't.</>}
          </p>
          <CompareTable caption={`Channels: ViewsMax vs ${c.name}`} first="Channel" name={c.name} rows={channelRows(c)} />
        </section>

        {/* Feature groups */}
        {FEATURE_GROUPS.map((g) => (
          <section key={g.key} className="mt-20" id={g.key}>
            <h2 className={H2}>{g.title}</h2>
            <p className="mt-3 max-w-[680px] text-[16px] leading-[1.5] text-ink-on-paper-2">{g.blurb}</p>
            <CompareTable caption={`${g.title}: ViewsMax vs ${c.name}`} first="Feature" name={c.name} rows={featureRows(g.key, c)} />
          </section>
        ))}

        {/* Verdict */}
        <section className="mt-20 scroll-mt-24" id="verdict">
          <h2 className={H2}>Which should you pick?</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <article className={`${CARD} p-6`}>
              <div className="-mx-6 -mt-6 mb-5 h-1.5 rounded-t-[18px] bg-vm-red" />
              <h3 className="font-display text-[19px] font-bold tracking-[-0.01em]">Choose ViewsMax if…</h3>
              <ul className="mt-3 space-y-2 text-[15px] leading-[1.5] text-ink-on-paper-2">
                {(v.viewsmax.length ? v.viewsmax : ["you want revenue attribution per post and an MCP server for your AI agent"]).map((s) => (
                  <li key={s} className="flex items-start gap-2"><Check className="mt-[4px] h-3.5 w-3.5 shrink-0 text-vm-red" aria-hidden />{s}</li>
                ))}
              </ul>
            </article>
            <article className={`${CARD} p-6`}>
              <h3 className="font-display text-[19px] font-bold tracking-[-0.01em]">Choose {c.name} if…</h3>
              <ul className="mt-3 space-y-2 text-[15px] leading-[1.5] text-ink-on-paper-2">
                {(v.other.length ? v.other : ["its workflow already fits your team"]).map((s) => (
                  <li key={s} className="flex items-start gap-2"><Check className="mt-[4px] h-3.5 w-3.5 shrink-0 text-ink-on-paper-3" aria-hidden />{s}</li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-20">
          <h2 className={H2}>ViewsMax vs {c.name} questions</h2>
          <Accordion items={faq(c)} />
        </section>

        {/* Sources */}
        <section className="mt-20" aria-labelledby="sources-h">
          <h2 id="sources-h" className={H2}>Sources</h2>
          <ul className="mt-6 space-y-2 text-[14px] text-ink-on-paper-2">
            <li><span className="font-bold text-ink-on-paper-1">ViewsMax</span> (checked {VIEWSMAX.checked}): {VIEWSMAX.sources.map((s, i) => <span key={s}>{i > 0 && ", "}<a href={s} className="underline-offset-2 hover:underline">{s}</a></span>)}</li>
            <li><span className="font-bold text-ink-on-paper-1">{c.name}</span> (checked {c.checked}): {c.sources.map((s, i) => <span key={s}>{i > 0 && ", "}<a href={s} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">{s}</a></span>)}</li>
          </ul>
          <p className="mt-4 text-[14px] text-ink-on-paper-3">"Not listed" means {c.name}'s site didn't state it; it is never counted against them. Spotted something out of date? Tell us on Discord and we'll correct it.</p>
        </section>

        {/* Other comparisons */}
        <section className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className={H2}>More comparisons</h2>
            <Link to={COMPARE_PATH} className="inline-flex items-center gap-1 text-[14px] font-bold text-vm-red">All {COMPETITOR_LIST.length} comparisons <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {others.map((o) => (
              <li key={o.key}>
                <Link to={o.slug} className={`${CARD} flex h-full items-center gap-3 p-4 transition-[border-color,box-shadow] hover:border-ink-on-paper-1 hover:shadow-[4px_4px_0_0_var(--vm-red)]`}>
                  <CompetitorLogo p={o} size={32} />
                  <span className="min-w-0 flex-1 truncate font-bold">vs {o.name}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-on-paper-3" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* CTA */}
        <section className="mt-20 rounded-[24px] bg-ink-900 px-6 py-10 text-center text-white sm:px-10 sm:py-14">
          <h2 className="font-display text-[clamp(26px,4vw,40px)] font-extrabold leading-[1.05] tracking-[-0.025em] [text-wrap:balance]">
            Post everywhere. See which post made the sale.
          </h2>
          <p className="mx-auto mt-4 max-w-[520px] text-[16px] leading-[1.5] text-white/70">Connect your channels, schedule the week, and let your AI agent do the rest over MCP.</p>
          <Link to={SIGNUP} className={`${PRIMARY_BTN} mt-8 shadow-none`}>Start for $0</Link>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
