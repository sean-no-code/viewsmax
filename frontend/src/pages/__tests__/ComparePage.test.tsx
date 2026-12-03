import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ComparePage from "@/pages/compare/ComparePage";
import CompareHub from "@/pages/compare/CompareHub";
import { CHANNEL_LIST } from "@/lib/channel-pages";
import { channelPrice } from "@/lib/pricing-tiers";
import {
  CHANNEL_COUNTS, COMPARE_PATH, COMPETITOR_LIST, FEATURE_ROWS, TRI_TEXT, VIEWSMAX, priceRows, tally,
  buildCompareJson, buildCompareJsonLd, domainOf, logoUrl, buildCompareMarkdown, buildCompareHubMarkdown, compareMdPath, faq, llmsTxtComparePages, sitemapComparePages, verdict,
} from "@/lib/compare-pages";

const first = COMPETITOR_LIST[0];

const renderPage = (key = first.key) =>
  render(
    <MemoryRouter>
      <ComparePage competitor={key} />
    </MemoryRouter>,
  );

describe("comparison data", () => {
  it("has a complete, consistent profile for every competitor", () => {
    expect(COMPETITOR_LIST.length).toBeGreaterThan(0);
    const slugs = new Set<string>();
    for (const c of COMPETITOR_LIST) {
      expect(c.slug).toBe(`${COMPARE_PATH}/${c.key}`);
      expect(slugs.has(c.slug)).toBe(false);
      slugs.add(c.slug);
      expect(c.key).toMatch(/^[a-z0-9-]+$/);
      expect(c.summary.length).toBeGreaterThan(40);
      expect(c.best_for.length).toBeGreaterThan(10);
      expect(c.sources.length).toBeGreaterThan(0);
      expect(c.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.pricing.starting_price.length).toBeGreaterThan(0);
      for (const ch of CHANNEL_LIST) expect(["yes", "no", "unknown"]).toContain(c.channels[ch.key]);
      for (const r of FEATURE_ROWS) {
        const cell = c.features[r.key];
        expect(cell, `${c.key}.${r.key}`).toBeDefined();
        expect(["yes", "no", "partial", "unknown"]).toContain(cell.v);
      }
    }
  });

  it("prices ViewsMax from the shared per-channel calculator", () => {
    expect(VIEWSMAX.pricing.billing_unit).toBe("per channel");
    expect(VIEWSMAX.pricing.free_plan).toBe(false);
    expect(VIEWSMAX.pricing.starting_price).toMatch(/^\$4 per month for one channel/);
    for (const r of priceRows(COMPETITOR_LIST[0])) {
      expect(r.viewsmax.map((v) => v.price)).toEqual(["starter", "creator", "agency"].map((p) => channelPrice(p, "month", r.channels)));
    }
    // The figures the public /pricing page states.
    expect(channelPrice("creator", "month", 10)).toBe(29.5);
    expect(channelPrice("creator", "month", 100)).toBe(119.5);
  });

  it("has a researched price (or a stated reason for none) at every channel count", () => {
    for (const c of COMPETITOR_LIST) {
      for (const n of CHANNEL_COUNTS) {
        const at = c.pricing.price_at?.[`${n}`];
        expect(at, `${c.key} @ ${n}`).toBeDefined();
        if (at!.price == null) expect(at!.note, `${c.key} @ ${n} needs a reason`).toBeTruthy();
        else expect(at!.price).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("tallies every feature exactly once", () => {
    for (const p of [VIEWSMAX, ...COMPETITOR_LIST]) {
      const t = tally(p);
      expect(t.yes + t.partial + t.no + t.unknown).toBe(FEATURE_ROWS.length);
    }
  });

  it("states every ViewsMax fact with a definite value", () => {
    for (const r of FEATURE_ROWS) expect(["yes", "no", "partial"]).toContain(VIEWSMAX.features[r.key].v);
    for (const ch of CHANNEL_LIST) expect(VIEWSMAX.channels[ch.key]).toBe("yes");
  });

  it("never counts an unlisted fact against the competitor in the verdict", () => {
    for (const c of COMPETITOR_LIST) {
      const v = verdict(c);
      for (const line of v.viewsmax) {
        if (line.includes("doesn't list")) expect(line).not.toContain("doesn't offer");
      }
      // "Choose <them> if" only names things their site states.
      for (const r of FEATURE_ROWS) {
        if (c.features[r.key].v !== "yes") expect(v.other.join(" ")).not.toContain(`you need ${r.label}`);
      }
    }
  });

  it("builds a markdown twin with every row and the sources", () => {
    for (const c of COMPETITOR_LIST) {
      const md = buildCompareMarkdown(c);
      expect(md.startsWith(`# ViewsMax vs ${c.name}`)).toBe(true);
      for (const r of FEATURE_ROWS) expect(md).toContain(`| ${r.label} — ${r.definition} |`);
      expect(md).toContain("## Price by number of channels");
      for (const n of CHANNEL_COUNTS) expect(md).toMatch(new RegExp(`^\\| ${n} \\| \\$`, "m"));
      expect(md).toContain("## Feature comparison");
      for (const ch of CHANNEL_LIST) expect(md).toContain(`| ${ch.name} |`);
      for (const s of c.sources) expect(md).toContain(s);
      expect(md).toContain(`checked ${c.checked}`);
      expect(md).toContain(`https://viewsmax.com${c.slug}`);
    }
    const hub = buildCompareHubMarkdown();
    for (const c of COMPETITOR_LIST) expect(hub).toContain(`https://viewsmax.com${compareMdPath(c)}`);
  });

  it("builds a JSON twin that carries both products and the value legend", () => {
    const j = buildCompareJson(first) as { products: Record<string, unknown>; features: Record<string, { viewsmax: unknown }>; values: Record<string, string> };
    expect(Object.keys(j.products)).toEqual(["viewsmax", first.key]);
    expect(Object.keys(j.features)).toHaveLength(FEATURE_ROWS.length);
    expect(j.values.unknown).toMatch(/doesn't say/);
  });

  it("emits WebPage, BreadcrumbList and FAQPage JSON-LD", () => {
    const types = buildCompareJsonLd(first).map((d) => d["@type"]);
    expect(types).toEqual(["WebPage", "BreadcrumbList", "FAQPage"]);
    const faqLd = buildCompareJsonLd(first)[2] as { mainEntity: unknown[] };
    expect(faqLd.mainEntity).toHaveLength(faq(first).length);
  });

  it("lists the hub and every page in the sitemap and llms.txt fragments", () => {
    const sm = sitemapComparePages();
    expect(sm).toContain(`<loc>https://viewsmax.com${COMPARE_PATH}</loc>`);
    for (const c of COMPETITOR_LIST) expect(sm).toContain(`<loc>https://viewsmax.com${c.slug}</loc>`);
    expect(llmsTxtComparePages().split("\n")).toHaveLength(COMPETITOR_LIST.length);
  });
});

describe("ComparePage", () => {
  it("names both products in the heading and links the agent twins", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(`ViewsMax vs ${first.name}`);
    expect(screen.getByRole("link", { name: /markdown version/i })).toHaveAttribute("href", `${first.slug}.md`);
    expect(screen.getByRole("link", { name: /json version/i })).toHaveAttribute("href", `${first.slug}.json`);
  });

  it("renders every channel and feature row as a table with text values", () => {
    renderPage();
    const tables = screen.getAllByRole("table");
    expect(tables.length).toBe(6); // price by channels + channels + 4 feature groups
    const channels = tables[1];
    for (const ch of CHANNEL_LIST) expect(within(channels).getByRole("rowheader", { name: new RegExp(`^${ch.name}$`) })).toBeInTheDocument();
    const allText = tables.map((t) => t.textContent).join(" ");
    for (const r of FEATURE_ROWS) expect(allText).toContain(r.label);
    // The value words are in the DOM, not only icons.
    const words = Object.values(TRI_TEXT);
    const cells = tables.slice(1).flatMap((t) => within(t).getAllByRole("cell")).map((c) => c.textContent ?? "");
    for (const c of cells) expect(words.some((w) => c.startsWith(w))).toBe(true);
  });

  it("prices 1, 10, 50 and 100 channels for all three ViewsMax plans and the competitor", () => {
    renderPage();
    const table = screen.getByRole("table", { name: /price by number of channels/i });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(CHANNEL_COUNTS.length);
    expect(within(rows[1]).getByRole("rowheader")).toHaveTextContent("10 channels");
    expect(rows[1]).toHaveTextContent("$29.50"); // Creator at 10 channels
    for (const h of ["Starter", "Creator", "Agency", first.name]) expect(within(table).getAllByRole("columnheader").some((c) => c.textContent?.includes(h))).toBe(true);
  });

  it("lists every feature for both products with a count", () => {
    renderPage();
    for (const name of ["ViewsMax", first.name]) {
      const list = screen.getByRole("list", { name: `${name} features` });
      expect(within(list).getAllByRole("listitem")).toHaveLength(FEATURE_ROWS.length);
    }
    const vmCard = screen.getByRole("list", { name: "ViewsMax features" }).closest("article")!;
    expect(vmCard).toHaveTextContent(`${tally(VIEWSMAX).yes} of ${FEATURE_ROWS.length} features`);
  });

  it("shows the verdict, the FAQ and the sources with the checked date", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: /choose viewsmax if/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: new RegExp(`choose ${first.name} if`, "i") })).toBeInTheDocument();
    for (const f of faq(first)) expect(screen.getByText(f.q)).toBeInTheDocument();
    const sources = screen.getByRole("heading", { name: /^sources$/i }).closest("section")!;
    expect(sources).toHaveTextContent(`checked ${first.checked}`);
    for (const s of first.sources) expect(within(sources).getByRole("link", { name: s })).toHaveAttribute("href", s);
  });

  it("links back to the hub from the breadcrumb", () => {
    renderPage();
    expect(within(screen.getByRole("navigation", { name: /breadcrumb/i })).getByRole("link", { name: /compare/i })).toHaveAttribute("href", COMPARE_PATH);
  });
});

describe("logos", () => {
  it("points every competitor at its own site icon and falls back to its initial", () => {
    for (const c of COMPETITOR_LIST) expect(logoUrl(c)).toContain(`domain=${encodeURIComponent(domainOf(c))}`);
    expect(logoUrl(VIEWSMAX)).toBeNull();

    const { container } = render(
      <MemoryRouter>
        <CompareHub />
      </MemoryRouter>,
    );
    const cardLink = screen.getAllByRole("link").find((l) => l.getAttribute("href") === first.slug)!;
    const img = cardLink.querySelector("img")!;
    expect(img.getAttribute("src")).toBe(logoUrl(first));
    fireEvent.error(img);
    expect(cardLink.querySelector("img")).toBeNull();
    expect(cardLink).toHaveTextContent(first.name.charAt(0).toUpperCase());
    expect(container.querySelectorAll('img[src*="s2/favicons"]').length).toBe(COMPETITOR_LIST.length - 1);
  });
});

describe("CompareHub", () => {
  it("links every comparison page and the agent indexes", () => {
    render(
      <MemoryRouter>
        <CompareHub />
      </MemoryRouter>,
    );
    const hrefs = screen.getAllByRole("link").map((l) => l.getAttribute("href"));
    for (const c of COMPETITOR_LIST) expect(hrefs).toContain(c.slug);
    expect(hrefs).toContain("/compare.md");
    expect(hrefs).toContain("/compare.json");
  });
});
