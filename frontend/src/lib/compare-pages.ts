// Config for the comparison pages (/compare and /compare/buffer, /compare/hootsuite, ...).
//
// One profile per product drives the shared <ComparePage>, the /compare hub,
// the build-time prerender (head tags + JSON-LD + body), a Markdown twin
// (/compare/buffer.md), a JSON twin (/compare/buffer.json), the sitemap entries
// and the llms.txt list. The pages are written to be read by AI agents as much
// as by people: every claim is a plain sentence or a table cell with a text
// value ("Yes", "No", "Partial", "Not listed"), never only an icon.
//
// ViewsMax's own facts come from the code that enforces them (see VIEWSMAX
// below). Competitor facts come from each product's public website, checked on
// the date each profile carries, with the pages used listed under `sources`.
// A fact we could not find is "unknown" and renders as "Not listed" — it is
// never shown as a cross. Competitor profiles live in compare-competitors.ts.
//
// No import.meta.env access at module scope: scripts/prerender-agents.ts
// imports this file under plain Node.
import { CHANNEL_LIST, type ChannelKey } from "./channel-pages";
import { MCP_TOOLS } from "./agent-pages";
import { PRICING_PLANS, PRICING_TIERS, channelPrice, money as usd } from "./pricing-tiers";
import { COMPETITORS } from "./compare-competitors";

export const COMPARE_PATH = "/compare";
export const COMPARE_MD_PATH = `${COMPARE_PATH}.md`;
export const COMPARE_JSON_PATH = `${COMPARE_PATH}.json`;
export const ORIGIN = "https://viewsmax.com";
const SIGNUP = "/auth?tab=signup";
const FEEDBACK_URL = "https://discord.gg/Wwe57w3Dv5";

// public/sitemap-pages.xml holds this marker where the comparison entries go
// (scripts/prerender-agents.ts writes them).
export const COMPARE_SITEMAP_MARKER = "<!-- comparison pages: written by scripts/prerender-agents.ts -->";

/** "yes" / "no" / "partial" are stated facts; "unknown" means the product's site doesn't say. */
export type Tri = "yes" | "no" | "partial" | "unknown";

export interface Cell {
  v: Tri;
  note?: string;
}

export interface Plan {
  name: string;
  /** Per period in `currency` (USD unless stated); null when quote-only. */
  price: number | null;
  currency?: "USD" | "EUR" | "GBP";
  period?: "month" | "year";
  /** "per channel", "per user", ... when the price multiplies. */
  unit?: string;
  note?: string;
}

/** The channel counts the "price by number of channels" table compares at. */
export const CHANNEL_COUNTS = [1, 10, 50, 100] as const;
export type ChannelCount = (typeof CHANNEL_COUNTS)[number];

/** The cheapest listed plan that lets one user publish to N channels; price null = no listed plan covers N. */
export interface PriceAt {
  price: number | null;
  plan: string | null;
  note?: string;
}

export interface Pricing {
  free_plan: boolean | null;
  trial: string | null;
  billing_unit: string | null;
  plans: Plan[];
  /** The cheapest paid plan as a fragment: "$6 per channel per month", "Custom". */
  starting_price: string;
  source?: string;
  /** Monthly cost at each of CHANNEL_COUNTS, for one user, in `price_currency`. */
  price_at?: Record<`${ChannelCount}`, PriceAt>;
  price_currency?: "USD" | "EUR" | "GBP";
}

export type FeatureGroupKey = "publishing" | "analytics" | "agents" | "platform";

export type FeatureKey =
  | "scheduling" | "content_calendar" | "cross_posting" | "per_channel_captions" | "first_comment" | "x_threads"
  | "youtube_thumbnails" | "account_groups" | "drafts" | "bulk_csv" | "media_library" | "approvals" | "team_members"
  | "social_inbox" | "evergreen_recycling" | "auto_repost"
  | "post_analytics" | "tracked_links" | "revenue_attribution" | "conversion_tracking" | "outlier_research"
  | "ai_content_breakdowns" | "ai_writing"
  | "public_api" | "openapi_spec" | "mcp_server" | "agent_oauth" | "api_keys" | "claude_connector" | "chatgpt_app"
  | "llms_txt" | "agent_docs_markdown" | "agent_skill" | "cli" | "zapier" | "make" | "n8n" | "webhooks"
  | "open_source" | "self_hosted";

export interface FeatureRow {
  key: FeatureKey;
  group: FeatureGroupKey;
  label: string;
  /** What a "Yes" means, so an agent can compare like with like. */
  definition: string;
}

export const FEATURE_GROUPS: { key: FeatureGroupKey; title: string; blurb: string }[] = [
  { key: "publishing", title: "Publishing", blurb: "Composing, scheduling and publishing posts." },
  { key: "analytics", title: "Analytics, revenue and research", blurb: "What each tool tells you after the post goes out, and before you write it." },
  { key: "agents", title: "AI agent and developer access", blurb: "How Claude, ChatGPT, Cursor and your own code can drive the product." },
  { key: "platform", title: "Platform", blurb: "Licensing and hosting." },
];

export const FEATURE_ROWS: FeatureRow[] = [
  { key: "scheduling", group: "publishing", label: "Scheduled posts", definition: "Queue a post for a future date and time." },
  { key: "content_calendar", group: "publishing", label: "Content calendar", definition: "A calendar view of scheduled and published posts." },
  { key: "cross_posting", group: "publishing", label: "Cross-posting", definition: "One post published to several channels in one step." },
  { key: "per_channel_captions", group: "publishing", label: "Per-channel captions", definition: "Edit the text per channel before it publishes." },
  { key: "first_comment", group: "publishing", label: "First comment / comment chain", definition: "A comment posted automatically right after the post." },
  { key: "x_threads", group: "publishing", label: "X threads", definition: "Publish a multi-post X thread as one scheduled item." },
  { key: "youtube_thumbnails", group: "publishing", label: "Custom YouTube thumbnails", definition: "Upload the thumbnail with the scheduled video." },
  { key: "account_groups", group: "publishing", label: "Brands / workspaces", definition: "Group connected accounts and post to the group at once." },
  { key: "drafts", group: "publishing", label: "Drafts", definition: "Save a post without scheduling it." },
  { key: "bulk_csv", group: "publishing", label: "Bulk CSV scheduling", definition: "Schedule many posts from a spreadsheet." },
  { key: "media_library", group: "publishing", label: "Media library", definition: "A reusable store of uploaded images and video." },
  { key: "approvals", group: "publishing", label: "Approval workflow", definition: "Posts can require sign-off before publishing." },
  { key: "team_members", group: "publishing", label: "Team seats", definition: "Invite collaborators into the same workspace." },
  { key: "social_inbox", group: "publishing", label: "Social inbox", definition: "Comments and messages from every channel in one inbox." },
  { key: "evergreen_recycling", group: "publishing", label: "Evergreen recycling", definition: "Automatically re-queue posts from a library." },
  { key: "auto_repost", group: "publishing", label: "Auto-repost on performance", definition: "Repost or promote a post automatically once it performs." },
  { key: "post_analytics", group: "analytics", label: "Post and channel analytics", definition: "Views, engagement and follower numbers per post and channel." },
  { key: "tracked_links", group: "analytics", label: "Tracked links", definition: "Built-in short links with click tracking." },
  { key: "revenue_attribution", group: "analytics", label: "Revenue per post", definition: "Sales revenue attributed to the post that caused it." },
  { key: "conversion_tracking", group: "analytics", label: "Conversion goals", definition: "Email sign-ups, booked calls or purchases tracked per post." },
  { key: "outlier_research", group: "analytics", label: "Outlier research", definition: "Find videos that massively out-performed their channel's average." },
  { key: "ai_content_breakdowns", group: "analytics", label: "AI content breakdowns", definition: "An AI explanation of why a piece of content worked." },
  { key: "ai_writing", group: "analytics", label: "AI writing tools", definition: "Built-in AI for captions, titles, scripts or thumbnails." },
  { key: "public_api", group: "agents", label: "Public REST API", definition: "A documented HTTP API for your own code." },
  { key: "openapi_spec", group: "agents", label: "OpenAPI spec", definition: "A machine-readable description of the API." },
  { key: "mcp_server", group: "agents", label: "MCP server", definition: "A Model Context Protocol server AI agents connect to directly." },
  { key: "agent_oauth", group: "agents", label: "OAuth for agents", definition: "An OAuth flow an MCP client can complete without copying keys." },
  { key: "api_keys", group: "agents", label: "API keys", definition: "Per-user keys for scripts and agents that can't do OAuth." },
  { key: "claude_connector", group: "agents", label: "Claude connector directory", definition: "Listed in Claude's connector directory for one-click setup." },
  { key: "chatgpt_app", group: "agents", label: "ChatGPT app", definition: "Listed as a ChatGPT app or plugin." },
  { key: "llms_txt", group: "agents", label: "llms.txt", definition: "Serves an llms.txt index for AI crawlers." },
  { key: "agent_docs_markdown", group: "agents", label: "Markdown docs for agents", definition: "Plain-text or Markdown versions of its pages." },
  { key: "agent_skill", group: "agents", label: "Agent skill", definition: "A published skill file (OpenClaw, Claude skills, ...)." },
  { key: "cli", group: "agents", label: "CLI", definition: "A command-line tool." },
  { key: "zapier", group: "agents", label: "Zapier", definition: "An official Zapier integration." },
  { key: "make", group: "agents", label: "Make", definition: "An official Make (Integromat) integration." },
  { key: "n8n", group: "agents", label: "n8n", definition: "An official n8n node." },
  { key: "webhooks", group: "agents", label: "Outgoing webhooks", definition: "Calls your URL when a post publishes or fails." },
  { key: "open_source", group: "platform", label: "Open source", definition: "The source code is published under an open-source licence." },
  { key: "self_hosted", group: "platform", label: "Self-hosting", definition: "You can run it on your own server." },
];

export const FEATURE_BY_KEY: Record<FeatureKey, FeatureRow> = Object.fromEntries(FEATURE_ROWS.map((r) => [r.key, r])) as Record<FeatureKey, FeatureRow>;

export interface ProductProfile {
  key: string;
  name: string;
  website: string;
  /** Two neutral sentences: what it is and who it is for. */
  summary: string;
  pricing: Pricing;
  channels: Record<ChannelKey, Tri> & { other: string[] };
  features: Record<FeatureKey, Cell>;
  best_for: string;
  sources: string[];
  /** ISO date the facts were last checked against the product's site. */
  checked: string;
}

export interface Competitor extends ProductProfile {
  /** Full path, e.g. "/compare/buffer". */
  slug: string;
}

// ViewsMax plans are billed per connected channel on graduated bands
// (src/lib/pricing-tiers.ts, a copy of backend config/pricing.php). Everything
// below is computed from that table, so a price change there updates every page.
const POSTS: Record<string, string> = { starter: "400 posts a month", creator: "unlimited posts, analytics", agency: "unlimited posts, analytics, offers and revenue attribution" };

function bandLine(name: (typeof PRICING_PLANS)[number]["name"]): string {
  const [, b2, b3, b4] = PRICING_TIERS[name].month.map((b) => usd(b.unit_amount / 100));
  return `then ${b2} each for channels 2-10, ${b3} for 11-50, ${b4} beyond`;
}

/** What ViewsMax costs per month at N channels on each plan. */
export const viewsmaxPriceAt = (n: number) =>
  PRICING_PLANS.map((p) => ({ plan: p.display, name: p.name, price: channelPrice(p.name, "month", n)! }));

const VIEWSMAX_PRICING: Pricing = {
  free_plan: false,
  trial: "7-day free trial of any plan, nothing charged today",
  billing_unit: "per channel",
  plans: PRICING_PLANS.map((p) => ({
    name: p.display,
    price: PRICING_TIERS[p.name].month[0].unit_amount / 100,
    period: "month" as const,
    unit: "for the first channel",
    note: `${bandLine(p.name)}; ${POSTS[p.name]}`,
  })),
  starting_price: `${usd(PRICING_TIERS.starter.month[0].unit_amount / 100)} per month for one channel (Starter)`,
  source: `${ORIGIN}/pricing`,
  price_at: Object.fromEntries(
    CHANNEL_COUNTS.map((n) => {
      const [cheapest] = viewsmaxPriceAt(n);
      return [String(n), { price: cheapest.price, plan: cheapest.plan, note: "Per-channel graduated pricing" }];
    }),
  ) as Record<`${ChannelCount}`, PriceAt>,
  price_currency: "USD",
};

const ALL_YES = Object.fromEntries(CHANNEL_LIST.map((c) => [c.key, "yes"])) as Record<ChannelKey, Tri>;

// ViewsMax, from the code that enforces each fact. Keep in step with the
// composer (PLATFORM_CAPS), api-service post types, the MCP tool list and
// public/pricing.md.
export const VIEWSMAX: ProductProfile = {
  key: "viewsmax",
  name: "ViewsMax",
  website: ORIGIN,
  summary:
    "ViewsMax is a social media scheduler with revenue attribution: compose once, publish to ten channels, and see which post produced each click, sign-up, booked call and sale. It ships an MCP server and REST API so AI agents can research outliers, draft, schedule and read results on a user's behalf.",
  pricing: VIEWSMAX_PRICING,
  channels: { ...ALL_YES, other: [] },
  features: {
    scheduling: { v: "yes" },
    content_calendar: { v: "yes", note: "Month and week views" },
    cross_posting: { v: "yes", note: "Any mix of the ten channels, each checked against its own limits" },
    per_channel_captions: { v: "yes", note: "Caption override per channel" },
    first_comment: { v: "yes", note: "Comment chains on X, LinkedIn, Instagram and Threads" },
    x_threads: { v: "yes", note: "Split with --- in the composer" },
    youtube_thumbnails: { v: "yes" },
    account_groups: { v: "yes", note: "Brands: post to a named group of accounts at once" },
    drafts: { v: "yes" },
    bulk_csv: { v: "no" },
    media_library: { v: "no" },
    approvals: { v: "no" },
    team_members: { v: "no" },
    social_inbox: { v: "no" },
    evergreen_recycling: { v: "no" },
    auto_repost: { v: "yes", note: "Boosts: auto-repost and auto-promo on X at a like threshold" },
    post_analytics: { v: "yes", note: "Creator and Agency plans" },
    tracked_links: { v: "yes", note: "Agency plan: every link in a post is swapped for a tracked one" },
    revenue_attribution: { v: "yes", note: "Agency plan: revenue per post, channel and offer" },
    conversion_tracking: { v: "yes", note: "Agency plan: clicks, email sign-ups, booked calls, purchases" },
    outlier_research: { v: "yes", note: "YouTube, TikTok and Instagram" },
    ai_content_breakdowns: { v: "yes", note: "Hook, structure and why it over-performed" },
    ai_writing: { v: "yes", note: "Titles, scripts and thumbnails" },
    public_api: { v: "yes", note: "api.viewsmax.com/docs" },
    openapi_spec: { v: "yes", note: "api.viewsmax.com/docs.openapi" },
    mcp_server: { v: "yes", note: `${MCP_TOOLS.length} tools over Streamable HTTP` },
    agent_oauth: { v: "yes", note: "OAuth 2.1 + PKCE with dynamic client registration" },
    api_keys: { v: "yes", note: "Settings → AI Assistant Access" },
    claude_connector: { v: "yes", note: "claude.ai/directory/viewsmax" },
    chatgpt_app: { v: "yes", note: "ChatGPT plugin directory" },
    llms_txt: { v: "yes", note: "viewsmax.com/llms.txt" },
    agent_docs_markdown: { v: "yes", note: "Every public page has a .md twin" },
    agent_skill: { v: "yes", note: "OpenClaw skill" },
    cli: { v: "no" },
    zapier: { v: "no" },
    make: { v: "no" },
    n8n: { v: "no" },
    webhooks: { v: "no" },
    open_source: { v: "yes", note: "AGPL-3.0, github.com/sean-no-code/viewsmax" },
    self_hosted: { v: "yes", note: "docker compose up" },
  },
  best_for: "Creators and small teams who sell something from their content and want an AI agent to run the posting.",
  sources: [`${ORIGIN}/pricing`, `${ORIGIN}/pricing.md`, `${ORIGIN}/mcp.md`, `${ORIGIN}/channels`],
  checked: "2026-12-03",
};

export const compareSlug = (key: string) => `${COMPARE_PATH}/${key}`;

/** The product's bare domain: "https://www.buffer.com/" -> "buffer.com". */
export const domainOf = (p: Pick<ProductProfile, "website">) => p.website.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];

// Competitor logos are each product's own site icon, loaded in the visitor's
// browser from Google's favicon service at 128px. To self-host instead, save
// public/logos/competitors/<key>.png and return `/logos/competitors/${p.key}.png`.
export const logoUrl = (p: Pick<ProductProfile, "key" | "website">): string | null =>
  p.key === "viewsmax" ? null : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domainOf(p))}&sz=128`;
export const compareMdPath = (c: Competitor) => `${c.slug}.md`;
export const compareJsonPath = (c: Competitor) => `${c.slug}.json`;

export const COMPETITOR_LIST: Competitor[] = COMPETITORS.map((p) => ({ ...p, slug: compareSlug(p.key) }));
export const COMPETITORS_BY_KEY: Record<string, Competitor> = Object.fromEntries(COMPETITOR_LIST.map((c) => [c.key, c]));

/* ---------- Text helpers: the same words on the page, in the Markdown and in the JSON ---------- */

export const TRI_TEXT: Record<Tri, string> = { yes: "Yes", no: "No", partial: "Partial", unknown: "Not listed" };

export const cellText = (cell: Cell | undefined): string => {
  if (!cell) return TRI_TEXT.unknown;
  return cell.note ? `${TRI_TEXT[cell.v]} — ${cell.note}` : TRI_TEXT[cell.v];
};

const SYMBOL = { USD: "$", EUR: "€", GBP: "£" } as const;
const money = (n: number, currency: keyof typeof SYMBOL = "USD") => `${SYMBOL[currency]}${Number.isInteger(n) ? n : n.toFixed(2)}`;

export const planText = (p: Plan): string => {
  if (p.price == null) return `${p.name}: custom pricing${p.note ? ` (${p.note})` : ""}`;
  const unit = p.unit && p.unit !== "flat" ? ` ${p.unit}` : "";
  const period = p.period === "year" ? " per year" : " per month";
  return `${p.name}: ${money(p.price, p.currency)}${unit}${period}${p.note ? ` (${p.note})` : ""}`;
};

/** The cheapest paid plan's monthly price, or null when only custom / none listed. */
export function cheapestPaid(p: ProductProfile): number | null {
  const prices = p.pricing.plans
    .filter((pl) => pl.price != null && pl.price > 0)
    .map((pl) => (pl.period === "year" ? pl.price! / 12 : pl.price!));
  return prices.length ? Math.min(...prices) : null;
}

const isCustom = (p: ProductProfile) => /^custom/i.test(p.pricing.starting_price);
/** "$29 per month" or "Custom pricing": the hub cards and the llms.txt line. */
export const priceLabel = (p: ProductProfile) => (isCustom(p) ? "Custom pricing" : p.pricing.starting_price);
/** "starts at $29 per month" or "has custom pricing (from $999 ...)", for a sentence. */
export const startsAt = (p: ProductProfile) => {
  if (!isCustom(p)) return `starts at ${p.pricing.starting_price}`;
  const rest = p.pricing.starting_price.replace(/^custom/i, "").trim();
  return `has custom pricing${rest ? ` ${rest}` : ""}`;
};

export const channelNames = (keys: ChannelKey[]) => keys.map((k) => CHANNEL_LIST.find((c) => c.key === k)!.name);

/** Of the ten channels ViewsMax posts to, the ones `p` lists as supported. */
export const sharedChannels = (p: ProductProfile): ChannelKey[] => CHANNEL_LIST.filter((c) => p.channels[c.key] === "yes").map((c) => c.key);

/** Channels ViewsMax has and `p` says it doesn't (unknown is left out: it may simply be unlisted). */
export const channelsOnlyViewsMax = (p: ProductProfile): ChannelKey[] => CHANNEL_LIST.filter((c) => p.channels[c.key] === "no").map((c) => c.key);

export const channelsUnlisted = (p: ProductProfile): ChannelKey[] => CHANNEL_LIST.filter((c) => p.channels[c.key] === "unknown").map((c) => c.key);

export const channelCount = (p: ProductProfile) => sharedChannels(p).length + p.channels.other.length;

/** "Media library" -> "media library"; "CLI", "ChatGPT app", "X threads", "OAuth for agents" and brand names keep their case. */
const KEEP_CASE = new Set(["Zapier", "Make", "Claude", "Markdown"]);
const prose = (label: string) => {
  const first = label.split(" ")[0];
  return /^[A-Z][a-z]+$/.test(first) && !KEEP_CASE.has(first) ? label[0].toLowerCase() + label.slice(1) : label;
};

const list = (items: string[]) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

/* ---------- Rows: one model for the HTML table, the Markdown table and the JSON ---------- */

export interface Row {
  key: string;
  label: string;
  definition?: string;
  viewsmax: Cell;
  other: Cell;
}

export const channelRows = (c: ProductProfile): Row[] =>
  CHANNEL_LIST.map((ch) => ({ key: ch.key, label: ch.name, viewsmax: { v: VIEWSMAX.channels[ch.key] }, other: { v: c.channels[ch.key] } }));

export const featureRows = (group: FeatureGroupKey, c: ProductProfile): Row[] =>
  FEATURE_ROWS.filter((r) => r.group === group).map((r) => ({
    key: r.key,
    label: r.label,
    definition: r.definition,
    viewsmax: VIEWSMAX.features[r.key],
    other: c.features[r.key] ?? { v: "unknown" },
  }));

/* ---------- Price by number of channels ---------- */

export interface PriceRow {
  channels: ChannelCount;
  /** ViewsMax's three plans at this count, cheapest first. */
  viewsmax: { plan: string; price: number }[];
  /** The competitor's cheapest listed plan at this count; undefined when not researched. */
  other?: PriceAt;
}

export const priceRows = (c: ProductProfile): PriceRow[] =>
  CHANNEL_COUNTS.map((n) => ({ channels: n, viewsmax: viewsmaxPriceAt(n).map(({ plan, price }) => ({ plan, price })), other: c.pricing.price_at?.[`${n}`] }));

/** "$29.50", "€18" — a competitor price in its own currency. */
export const priceText = (price: number, currency: "USD" | "EUR" | "GBP" = "USD") =>
  currency === "USD" ? usd(price) : money(price, currency);

/** The competitor cell as one line: "$50 (Essentials) — 10 × $5", or the reason there is no price. */
export function otherPriceText(c: ProductProfile, at: PriceAt | undefined): string {
  if (!at) return "Not researched";
  if (at.price == null) return at.note ? `No listed price — ${at.note}` : "No listed price";
  const base = `${priceText(at.price, c.pricing.price_currency)} per month${at.plan ? ` (${at.plan})` : ""}`;
  return at.note ? `${base} — ${at.note}` : base;
}

export const viewsmaxPriceText = (n: number) => viewsmaxPriceAt(n).map((p) => `${p.plan} ${usd(p.price)}`).join(", ");

/* ---------- Feature counts: the at-a-glance list ---------- */

export interface FeatureTally {
  yes: number;
  partial: number;
  no: number;
  unknown: number;
  total: number;
}

export function tally(p: ProductProfile): FeatureTally {
  const t: FeatureTally = { yes: 0, partial: 0, no: 0, unknown: 0, total: FEATURE_ROWS.length };
  for (const r of FEATURE_ROWS) t[p.features[r.key]?.v ?? "unknown"] += 1;
  return t;
}

/** "33 of 40 features" plus partial / not-listed counts when there are any. */
export function tallyText(p: ProductProfile): string {
  const t = tally(p);
  const extra = [t.partial ? `${t.partial} partial` : "", t.unknown ? `${t.unknown} not listed` : ""].filter(Boolean).join(", ");
  return `${t.yes} of ${t.total} features${extra ? ` (${extra})` : ""}`;
}

/* ---------- Verdict and FAQ, generated from the data so they stay honest ---------- */

// Which ViewsMax advantages to lead with when a competitor lacks them.
const VIEWSMAX_LEAD: FeatureKey[] = [
  "revenue_attribution", "conversion_tracking", "outlier_research", "mcp_server", "agent_oauth", "claude_connector", "chatgpt_app",
  "ai_content_breakdowns", "open_source", "self_hosted", "auto_repost", "first_comment", "youtube_thumbnails", "x_threads",
  "per_channel_captions", "tracked_links", "account_groups", "llms_txt", "agent_docs_markdown",
];

export interface Verdict {
  viewsmax: string[];
  other: string[];
}

export function verdict(c: ProductProfile): Verdict {
  const vm: string[] = [];
  for (const k of VIEWSMAX_LEAD) {
    const theirs = c.features[k]?.v ?? "unknown";
    // "partial" means they have something; leave it to the table rather than claim a gap.
    if (VIEWSMAX.features[k].v !== "yes" || theirs === "yes" || theirs === "partial") continue;
    const label = prose(FEATURE_BY_KEY[k].label);
    vm.push(theirs === "no" ? `you want ${label} (${c.name} doesn't offer it)` : `you want ${label} (${c.name} doesn't list it)`);
    if (vm.length === 5) break;
  }
  const vmChannels = channelsOnlyViewsMax(c);
  if (vmChannels.length) vm.push(`you post to ${list(channelNames(vmChannels))}`);

  const other: string[] = [];
  for (const r of FEATURE_ROWS) {
    if (c.features[r.key]?.v === "yes" && VIEWSMAX.features[r.key].v === "no") other.push(`you need ${prose(r.label)}`);
  }
  if (c.channels.other.length) other.push(`you post to ${list(c.channels.other)}`);
  const theirs = cheapestPaid(c);
  const ours = cheapestPaid(VIEWSMAX)!;
  if (theirs != null && theirs < ours) {
    const perSeat = c.pricing.billing_unit && c.pricing.billing_unit !== "flat";
    other.push(`you want the lower entry price${perSeat ? " for a small setup" : ""}: ${c.pricing.starting_price}`);
  }
  if (c.pricing.free_plan && c.features.scheduling.v === "yes") other.push("you want a free plan that schedules posts");
  return { viewsmax: vm, other };
}

export interface FaqItem {
  q: string;
  a: string;
}

export function faq(c: Competitor): FaqItem[] {
  const shared = sharedChannels(c);
  const vmOnly = channelsOnlyViewsMax(c);
  const unlisted = channelsUnlisted(c);
  const theirs = cheapestPaid(c);
  const mcp = c.features.mcp_server?.v ?? "unknown";
  const api = c.features.public_api?.v ?? "unknown";
  const rev = c.features.revenue_attribution?.v ?? "unknown";

  const channelsAnswer =
    `Both post to ${list(channelNames(shared))}.` +
    (vmOnly.length ? ` ViewsMax also posts to ${list(channelNames(vmOnly))}, which ${c.name} doesn't support.` : "") +
    (unlisted.length ? ` ${c.name}'s site doesn't list ${list(channelNames(unlisted))}.` : "") +
    (c.channels.other.length ? ` ${c.name} additionally posts to ${list(c.channels.other)}, which ViewsMax doesn't.` : "");

  const priceAnswer =
    `ViewsMax starts at ${VIEWSMAX.pricing.starting_price} (${VIEWSMAX.pricing.trial}). ` +
    `${c.name} ${startsAt(c)}${theirs != null && c.pricing.billing_unit && c.pricing.billing_unit !== "flat" ? `, billed ${c.pricing.billing_unit}` : ""}.` +
    (c.pricing.free_plan ? ` ${c.name} has a free plan.` : c.pricing.free_plan === false ? ` ${c.name} has no free plan.` : "") +
    (c.pricing.trial ? ` ${c.name}: ${c.pricing.trial}.` : "") +
    priceRows(c)
      .map((r) => ` At ${r.channels} ${r.channels === 1 ? "channel" : "channels"}: ViewsMax ${viewsmaxPriceText(r.channels)}; ${c.name} ${otherPriceText(c, r.other)}.`)
      .join("");

  const agentAnswer =
    `ViewsMax has an MCP server with ${MCP_TOOLS.length} tools, OAuth 2.1 for agents, API keys and a REST API with an OpenAPI spec, and is listed in the Claude connector directory and the ChatGPT plugin directory. ` +
    (mcp === "yes"
      ? `${c.name} also offers an MCP server${c.features.mcp_server.note ? ` (${c.features.mcp_server.note})` : ""}.`
      : mcp === "no"
        ? `${c.name} has no MCP server${api === "yes" ? ", but it does have a public API an agent can call" : ""}.`
        : `${c.name}'s site doesn't mention an MCP server${api === "yes" ? "; it does have a public API" : ""}.`);

  const revenueAnswer =
    "ViewsMax swaps every link in a post for a tracked link and attributes clicks, email sign-ups, booked calls and purchases back to the post, channel and offer that caused them. " +
    (rev === "yes" ? `${c.name} also reports revenue per post.` : rev === "no" ? `${c.name} reports engagement analytics but not revenue per post.` : `${c.name}'s site doesn't describe revenue attribution per post.`);

  return [
    {
      q: `Is ViewsMax a good ${c.name} alternative?`,
      a: `${VIEWSMAX.summary} ViewsMax is best for ${prose(VIEWSMAX.best_for)} ${c.summary} ${c.name} is best for ${prose(c.best_for)}`,
    },
    { q: `How does ViewsMax pricing compare with ${c.name}?`, a: priceAnswer },
    { q: `Which channels do ViewsMax and ${c.name} post to?`, a: channelsAnswer },
    { q: `Can an AI agent like Claude or ChatGPT use ${c.name}?`, a: agentAnswer },
    { q: `Does ${c.name} show revenue per post?`, a: revenueAnswer },
    {
      q: "Where do the facts on this page come from?",
      a: `ViewsMax facts come from the product itself. ${c.name} facts were taken from its public website (${c.sources.join(", ")}) on ${c.checked}. "Not listed" means the site didn't state it. If something is out of date, tell us on Discord (${FEEDBACK_URL}) and we'll fix it.`,
    },
  ];
}

/** Plain sentences an agent can lift as-is: the summary block at the top of each page. */
export function agentSummary(c: Competitor): string[] {
  const shared = sharedChannels(c);
  const mcp = c.features.mcp_server?.v ?? "unknown";
  return [
    `ViewsMax posts to ${CHANNEL_LIST.length} channels. ${c.name} posts to ${shared.length} of those ${CHANNEL_LIST.length}${c.channels.other.length ? ` plus ${c.channels.other.length} other${c.channels.other.length === 1 ? "" : "s"} (${list(c.channels.other)})` : ""}.`,
    `ViewsMax starts at ${VIEWSMAX.pricing.starting_price}; ${c.name} ${startsAt(c)}.`,
    `At 10 channels ViewsMax costs ${viewsmaxPriceText(10)} a month; ${c.name}: ${otherPriceText(c, c.pricing.price_at?.["10"])}.`,
    `Features: ViewsMax has ${tallyText(VIEWSMAX)}; ${c.name} has ${tallyText(c)}.`,
    `ViewsMax attributes revenue, sign-ups and booked calls to the post that caused them; ${c.name}: ${cellText(c.features.revenue_attribution)}.`,
    `ViewsMax has an MCP server (${MCP_TOOLS.length} tools), OAuth for agents and a REST API; ${c.name} MCP server: ${TRI_TEXT[mcp].toLowerCase()}, public API: ${TRI_TEXT[c.features.public_api?.v ?? "unknown"].toLowerCase()}.`,
    `${c.name} facts checked ${c.checked}; ViewsMax facts checked ${VIEWSMAX.checked}.`,
  ];
}

/* ---------- SEO, JSON-LD ---------- */

const YEAR = 2026;

export const compareSeo = (c: Competitor) => ({
  title: `ViewsMax vs ${c.name} (${YEAR}): Pricing, Channels, AI Agent Access | ViewsMax`,
  description: `${c.name} vs ViewsMax, fact by fact: pricing from ${priceLabel(c).toLowerCase()} vs ${VIEWSMAX.pricing.starting_price}, ${channelCount(c)} vs ${CHANNEL_LIST.length} channels, MCP server and API access, revenue attribution per post. Sources and dates included.`.slice(0, 300),
  keywords: `viewsmax vs ${c.name.toLowerCase()}, ${c.name.toLowerCase()} alternative, ${c.name.toLowerCase()} vs viewsmax, ${c.name.toLowerCase()} pricing, ${c.name.toLowerCase()} mcp, social media scheduler comparison`,
});

export const COMPARE_HUB_SEO = {
  title: `Compare ViewsMax with ${COMPETITOR_LIST.length} Social Media Schedulers (${YEAR}) | ViewsMax`,
  description: `Side-by-side comparisons of ViewsMax with ${COMPETITOR_LIST.length} social media tools: pricing, channels, publishing features, analytics, revenue attribution and AI agent access (MCP, API). Every page has a Markdown and JSON version for AI agents.`,
  keywords: "social media scheduler comparison, viewsmax alternatives, buffer alternative, hootsuite alternative, postiz alternative, mcp social media scheduler",
};

const softwareApp = (p: ProductProfile) => ({
  "@type": "SoftwareApplication",
  name: p.name,
  url: p.website,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  ...(cheapestPaid(p) != null ? { offers: { "@type": "Offer", price: cheapestPaid(p), priceCurrency: "USD" } } : {}),
});

export function buildCompareJsonLd(c: Competitor): Record<string, unknown>[] {
  const url = `${ORIGIN}${c.slug}`;
  const seo = compareSeo(c);
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: seo.title,
      description: seo.description,
      url,
      dateModified: c.checked,
      isPartOf: { "@type": "WebSite", name: "ViewsMax", url: `${ORIGIN}/` },
      about: [softwareApp(VIEWSMAX), softwareApp(c)],
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Compare", item: `${ORIGIN}${COMPARE_PATH}` },
        { "@type": "ListItem", position: 2, name: `ViewsMax vs ${c.name}`, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq(c).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
}

export function buildCompareHubJsonLd(): Record<string, unknown>[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: COMPARE_HUB_SEO.title,
      description: COMPARE_HUB_SEO.description,
      url: `${ORIGIN}${COMPARE_PATH}`,
      isPartOf: { "@type": "WebSite", name: "ViewsMax", url: `${ORIGIN}/` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: COMPETITOR_LIST.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: `ViewsMax vs ${c.name}`, url: `${ORIGIN}${c.slug}` })),
      },
    },
  ];
}

/* ---------- Markdown and JSON twins ---------- */

const mdCell = (s: string) => s.replace(/\|/g, "/");

const mdTable = (header: [string, string, string], rows: [string, string, string][]) =>
  [`| ${header.join(" | ")} |`, "|---|---|---|", ...rows.map((r) => `| ${r.map(mdCell).join(" | ")} |`)].join("\n");

export function buildCompareMarkdown(c: Competitor): string {
  const v = verdict(c);
  const groups = FEATURE_GROUPS.flatMap((g) => [
    "",
    `## ${g.title}`,
    "",
    g.blurb,
    "",
    mdTable(["Feature", "ViewsMax", c.name], featureRows(g.key, c).map((r) => [`${r.label} — ${r.definition}`, cellText(r.viewsmax), cellText(r.other)])),
  ]);
  return [
    `# ViewsMax vs ${c.name} (${YEAR})`,
    "",
    `A fact-by-fact comparison for people and AI agents. Human version: ${ORIGIN}${c.slug}. JSON: ${ORIGIN}${compareJsonPath(c)}. All comparisons: ${ORIGIN}${COMPARE_MD_PATH}.`,
    "",
    "## Summary",
    "",
    ...agentSummary(c).map((s) => `- ${s}`),
    "",
    "## What each product is",
    "",
    `**ViewsMax** (${VIEWSMAX.website}): ${VIEWSMAX.summary} Best for: ${VIEWSMAX.best_for}`,
    "",
    `**${c.name}** (${c.website}): ${c.summary} Best for: ${c.best_for}`,
    "",
    "## Pricing",
    "",
    mdTable(
      ["", "ViewsMax", c.name],
      [
        ["Starting price", VIEWSMAX.pricing.starting_price, c.pricing.starting_price],
        ["Free plan", VIEWSMAX.pricing.free_plan ? "Yes" : "No", c.pricing.free_plan == null ? "Not listed" : c.pricing.free_plan ? "Yes" : "No"],
        ["Free trial", VIEWSMAX.pricing.trial ?? "No", c.pricing.trial ?? "Not listed"],
        ["Billing unit", VIEWSMAX.pricing.billing_unit ?? "Not listed", c.pricing.billing_unit ?? "Not listed"],
        ["Plans", VIEWSMAX.pricing.plans.map(planText).join("; "), c.pricing.plans.length ? c.pricing.plans.map(planText).join("; ") : "Not listed"],
      ],
    ),
    "",
    "## Price by number of channels",
    "",
    `Monthly price for one user. ViewsMax is billed per connected channel on graduated bands; yearly is 10 × monthly. ${c.name}: the cheapest listed plan that covers that many channels.`,
    "",
    [
      `| Channels | ${PRICING_PLANS.map((pl) => `ViewsMax ${pl.display}`).join(" | ")} | ${c.name} |`,
      `|---|${PRICING_PLANS.map(() => "---|").join("")}---|`,
      ...priceRows(c).map((r) => `| ${r.channels} | ${r.viewsmax.map((v) => usd(v.price)).join(" | ")} | ${mdCell(otherPriceText(c, r.other))} |`),
    ].join("\n"),
    "",
    "## Feature comparison",
    "",
    `- ViewsMax: ${tallyText(VIEWSMAX)}`,
    `- ${c.name}: ${tallyText(c)}`,
    "",
    "Every feature is listed with its definition in the tables below.",
    "",
    "## Channels",
    "",
    mdTable(["Channel", "ViewsMax", c.name], channelRows(c).map((r) => [r.label, cellText(r.viewsmax), cellText(r.other)])),
    "",
    `Other channels ${c.name} posts to: ${c.channels.other.length ? c.channels.other.join(", ") : "none listed"}. ViewsMax: none beyond the ten above.`,
    ...groups,
    "",
    "## Verdict",
    "",
    `Choose ViewsMax if ${v.viewsmax.length ? v.viewsmax.join("; ") : "you want revenue attribution per post and an MCP server for your AI agent"}.`,
    "",
    `Choose ${c.name} if ${v.other.length ? v.other.join("; ") : "its workflow already fits your team"}.`,
    "",
    "## FAQ",
    "",
    ...faq(c).flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Sources",
    "",
    `- ViewsMax: ${VIEWSMAX.sources.join(", ")} (checked ${VIEWSMAX.checked})`,
    `- ${c.name}: ${c.sources.join(", ")} (checked ${c.checked})`,
    "",
    `Start ViewsMax: ${ORIGIN}${SIGNUP}`,
    "",
  ].join("\n");
}

export function buildCompareJson(c: Competitor): Record<string, unknown> {
  return {
    title: `ViewsMax vs ${c.name}`,
    url: `${ORIGIN}${c.slug}`,
    markdown: `${ORIGIN}${compareMdPath(c)}`,
    index: `${ORIGIN}${COMPARE_JSON_PATH}`,
    values: { yes: "stated as supported", no: "stated as not supported", partial: "supported with limits (see note)", unknown: "the product's site doesn't say" },
    summary: agentSummary(c),
    price_by_channels: {
      basis: "Monthly price for one user. ViewsMax: per-channel graduated pricing, yearly = 10 × monthly. Competitor: cheapest listed plan covering that many channels; price null = no listed plan covers it.",
      rows: priceRows(c).map((r) => ({ channels: r.channels, viewsmax: r.viewsmax, [c.key]: r.other ?? null })),
      [`${c.key}_currency`]: c.pricing.price_currency ?? "USD",
    },
    feature_counts: { viewsmax: tally(VIEWSMAX), [c.key]: tally(c) },
    verdict: verdict(c),
    faq: faq(c),
    channels: Object.fromEntries(channelRows(c).map((r) => [r.key, { label: r.label, viewsmax: r.viewsmax, [c.key]: r.other }])),
    features: Object.fromEntries(FEATURE_ROWS.map((r) => [r.key, { group: r.group, label: r.label, definition: r.definition, viewsmax: VIEWSMAX.features[r.key], [c.key]: c.features[r.key] ?? { v: "unknown" } }])),
    products: { viewsmax: VIEWSMAX, [c.key]: stripSlug(c) },
  };
}

const stripSlug = ({ slug: _slug, ...p }: Competitor): ProductProfile => p;

export function buildCompareHubMarkdown(): string {
  return [
    `# ViewsMax comparisons (${YEAR})`,
    "",
    `ViewsMax compared with ${COMPETITOR_LIST.length} social media tools, fact by fact: pricing, channels, publishing features, analytics and revenue attribution, AI agent access (MCP server, OAuth, API). Each page has a Markdown twin (append .md) and a JSON twin (append .json). Index JSON: ${ORIGIN}${COMPARE_JSON_PATH}. Human version: ${ORIGIN}${COMPARE_PATH}.`,
    "",
    `ViewsMax in one line: ${VIEWSMAX.summary}`,
    "",
    "## Pages",
    "",
    ...COMPETITOR_LIST.map(
      (c) => `- [ViewsMax vs ${c.name}](${ORIGIN}${compareMdPath(c)}): ${c.name} ${startsAt(c)}, posts to ${sharedChannels(c).length}/${CHANNEL_LIST.length} ViewsMax channels${c.channels.other.length ? ` + ${c.channels.other.length} others` : ""}, MCP server: ${TRI_TEXT[c.features.mcp_server?.v ?? "unknown"].toLowerCase()}, revenue per post: ${TRI_TEXT[c.features.revenue_attribution?.v ?? "unknown"].toLowerCase()}.`,
    ),
    "",
    "## How to read the values",
    "",
    "- Yes / No: stated on the product's own site.",
    "- Partial: supported with a limit, given in the note.",
    "- Not listed: the site doesn't say. It is never counted against a product.",
    "",
    `Competitor facts were checked on the date each page states. Corrections: ${FEEDBACK_URL}.`,
    "",
  ].join("\n");
}

export function buildCompareIndexJson(): Record<string, unknown> {
  return {
    title: "ViewsMax comparisons",
    url: `${ORIGIN}${COMPARE_PATH}`,
    markdown: `${ORIGIN}${COMPARE_MD_PATH}`,
    features: FEATURE_ROWS,
    viewsmax: VIEWSMAX,
    comparisons: COMPETITOR_LIST.map((c) => ({
      name: c.name,
      url: `${ORIGIN}${c.slug}`,
      markdown: `${ORIGIN}${compareMdPath(c)}`,
      json: `${ORIGIN}${compareJsonPath(c)}`,
      checked: c.checked,
      starting_price: c.pricing.starting_price,
      shared_channels: sharedChannels(c).length,
      other_channels: c.channels.other,
      mcp_server: c.features.mcp_server?.v ?? "unknown",
      revenue_attribution: c.features.revenue_attribution?.v ?? "unknown",
    })),
  };
}

/** Sitemap <url> entries for the hub and every comparison page. */
export const sitemapComparePages = () =>
  [COMPARE_PATH, ...COMPETITOR_LIST.map((c) => c.slug)]
    .map((p) => `  <url>\n    <loc>${ORIGIN}${p}</loc>\n    <lastmod>${VIEWSMAX.checked}</lastmod>\n  </url>`)
    .join("\n");

/** One llms.txt line per comparison page, pointing at the Markdown twin. */
export const llmsTxtComparePages = () =>
  COMPETITOR_LIST.map((c) => `- [ViewsMax vs ${c.name}](${ORIGIN}${compareMdPath(c)}): ${c.name}: ${priceLabel(c)}; MCP server: ${TRI_TEXT[c.features.mcp_server?.v ?? "unknown"].toLowerCase()}`).join("\n");
