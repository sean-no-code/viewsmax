// Build-time prerender for the per-agent setup guides (/claude, /chatgpt, ...)
// in src/lib/agent-pages.ts, the /mcp landing page in src/lib/mcp-page.ts and
// the comparison pages (/compare, /compare/buffer, ...) in
// src/lib/compare-pages.ts, plus their plain-markdown twins (/claude.md,
// /mcp.md, /compare/buffer.md) and the comparisons' JSON twins.
//
// Runs right after scripts/prerender-seo.ts (see `postbuild` in package.json)
// and injects head tags the same way: real <title>, meta, canonical, and
// JSON-LD baked into dist/<path>/index.html, which S3 serves with HTTP 200.
// Kept as its own script so prerender-seo.ts stays untouched by these pages.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { AGENT_LIST, briefPath, buildAgentJsonLd, buildAgentMarkdown } from "../src/lib/agent-pages";
import { MCP_MD_PATH, MCP_PATH, buildMcpJsonLd, buildMcpMarkdown, mcpContent } from "../src/lib/mcp-page";
import { HOME_LOCALES, localizedPath } from "../src/pages/landing/locales";
import { hreflangLinks } from "../src/lib/locale-seo";
import {
  COMPARE_HUB_SEO, COMPARE_JSON_PATH, COMPARE_MD_PATH, COMPARE_PATH, COMPARE_SITEMAP_MARKER, COMPETITOR_LIST,
  buildCompareHubJsonLd, buildCompareHubMarkdown, buildCompareIndexJson, buildCompareJson, buildCompareJsonLd, buildCompareMarkdown,
  compareJsonPath, compareMdPath, compareSeo, llmsTxtComparePages, sitemapComparePages,
} from "../src/lib/compare-pages";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(rootDir, "dist");
const ORIGIN = "https://viewsmax.com";
const OG_IMAGE = `${ORIGIN}/og-image.png`;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Strip the generic head tags baked into index.html so per-route tags don't duplicate them.
const cleanHead = (html: string) =>
  html
    .replace(/\s*<meta name="description"[^>]*>/gi, "")
    .replace(/\s*<meta name="keywords"[^>]*>/gi, "")
    .replace(/\s*<meta property="og:[^"]*"[^>]*>/gi, "")
    .replace(/\s*<meta name="twitter:[^"]*"[^>]*>/gi, "")
    .replace(/\s*<link rel="canonical"[^>]*>/gi, "")
    .replace(/\s*<link rel="alternate" hreflang[^>]*>/gi, "") // homepage-only, added by prerender-seo.ts
    .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, "");

const shell = cleanHead(readFileSync(join(distDir, "index.html"), "utf8"));

interface Seo {
  title: string;
  description: string;
  keywords: string;
}

// Translated pages (/mcp and /ru/mcp, ...) also carry their language: <html lang>,
// og:locale and the hreflang set naming every version.
interface Locale {
  htmlLang: string;
  ogLocale: string;
  hreflang: string;
}

function writeRoute(path: string, { title, description, keywords }: Seo, jsonLd: Record<string, unknown>[], locale?: Locale) {
  const url = `${ORIGIN}${path}`;
  const head =
    `\n  <meta name="description" content="${esc(description)}" />` +
    `\n  <meta name="keywords" content="${esc(keywords)}" />` +
    `\n  <link rel="canonical" href="${url}" />` +
    `\n  <meta property="og:title" content="${esc(title)}" />` +
    `\n  <meta property="og:description" content="${esc(description)}" />` +
    `\n  <meta property="og:type" content="website" />` +
    `\n  <meta property="og:url" content="${url}" />` +
    `\n  <meta property="og:image" content="${OG_IMAGE}" />` +
    `\n  <meta name="twitter:card" content="summary_large_image" />` +
    `\n  <meta name="twitter:title" content="${esc(title)}" />` +
    `\n  <meta name="twitter:description" content="${esc(description)}" />` +
    `\n  <meta name="twitter:image" content="${OG_IMAGE}" />` +
    (locale ? `\n  <meta property="og:locale" content="${locale.ogLocale}" />` + locale.hreflang : "") +
    jsonLd.map((d) => `\n  <script type="application/ld+json">${JSON.stringify(d)}</script>`).join("");

  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace("</head>", `${head}\n</head>`);
  if (locale) html = html.replace('<html lang="en">', `<html lang="${locale.htmlLang}">`);

  const outDir = join(distDir, path.replace(/^\//, ""));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "index.html"), html);
  console.log(`prerendered ${path}`);
}

// Plain-markdown twin, alongside /ai.md, for agents that read docs directly
// and for the page's "View plain text" link.
function writeMd(path: string, markdown: string) {
  writeFileSync(join(distDir, path.replace(/^\//, "")), markdown);
  console.log(`wrote ${path}`);
}

for (const a of AGENT_LIST) {
  writeRoute(a.slug, a.seo, buildAgentJsonLd(a));
  writeMd(briefPath(a), buildAgentMarkdown(a));
}

// /mcp in every homepage language. The markdown twin below stays English.
const mcpHreflang = hreflangLinks(MCP_PATH);
for (const l of HOME_LOCALES) {
  const path = localizedPath(l, MCP_PATH);
  const content = mcpContent(l.code, l.htmlLang);
  writeRoute(path, content.seo, buildMcpJsonLd(content, path, l.path), { htmlLang: l.htmlLang, ogLocale: l.ogLocale, hreflang: mcpHreflang });
}
writeMd(MCP_MD_PATH, buildMcpMarkdown());

// /compare and one page per competitor, each with a Markdown and a JSON twin.
writeRoute(COMPARE_PATH, COMPARE_HUB_SEO, buildCompareHubJsonLd());
writeMd(COMPARE_MD_PATH, buildCompareHubMarkdown());
writeMd(COMPARE_JSON_PATH, JSON.stringify(buildCompareIndexJson(), null, 2));
for (const c of COMPETITOR_LIST) {
  writeRoute(c.slug, compareSeo(c), buildCompareJsonLd(c));
  writeMd(compareMdPath(c), buildCompareMarkdown(c));
  writeMd(compareJsonPath(c), JSON.stringify(buildCompareJson(c), null, 2));
}

// The comparison pages' sitemap entries go where public/sitemap-pages.xml has
// the marker. Fail the build rather than ship a sitemap without them.
const sitemapFile = join(distDir, "sitemap-pages.xml");
const sitemap = readFileSync(sitemapFile, "utf8");
if (!sitemap.includes(COMPARE_SITEMAP_MARKER)) throw new Error(`sitemap-pages.xml: no ${COMPARE_SITEMAP_MARKER}`);
writeFileSync(sitemapFile, sitemap.replace(COMPARE_SITEMAP_MARKER, () => sitemapComparePages()));
console.log("prerendered sitemap comparison pages");

// Same for the per-page links under "## Comparisons" in public/llms.txt.
const llmsFile = join(distDir, "llms.txt");
const llms = readFileSync(llmsFile, "utf8");
if (!llms.includes(COMPARE_SITEMAP_MARKER)) throw new Error(`llms.txt: no ${COMPARE_SITEMAP_MARKER}`);
writeFileSync(llmsFile, llms.replace(COMPARE_SITEMAP_MARKER, () => llmsTxtComparePages()));
console.log("prerendered llms.txt comparison pages");
