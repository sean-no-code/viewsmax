import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ComparePage from "@/pages/compare/ComparePage";
import CompareHub from "@/pages/compare/CompareHub";
import { CHANNEL_LIST } from "@/lib/channel-pages";
import {
  COMPARE_PATH, COMPETITOR_LIST, FEATURE_ROWS, TRI_TEXT, VIEWSMAX,
  buildCompareJson, buildCompareJsonLd, buildCompareMarkdown, buildCompareHubMarkdown, compareMdPath, faq, llmsTxtComparePages, sitemapComparePages, verdict,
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
    expect(tables.length).toBe(5); // channels + 4 feature groups
    const channels = tables[0];
    for (const ch of CHANNEL_LIST) expect(within(channels).getByRole("rowheader", { name: new RegExp(`^${ch.name}$`) })).toBeInTheDocument();
    const allText = tables.map((t) => t.textContent).join(" ");
    for (const r of FEATURE_ROWS) expect(allText).toContain(r.label);
    // The value words are in the DOM, not only icons.
    const words = Object.values(TRI_TEXT);
    const cells = screen.getAllByRole("cell").map((c) => c.textContent ?? "");
    for (const c of cells) expect(words.some((w) => c.startsWith(w))).toBe(true);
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
