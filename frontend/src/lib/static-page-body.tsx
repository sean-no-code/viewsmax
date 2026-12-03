// Body HTML for the public pages, rendered at build time.
//
// scripts/prerender-bodies.ts bakes this into dist/<path>/index.html so a fetch
// that doesn't run JavaScript (AI crawlers, the Claude and ChatGPT plugin
// directory reviews, search engines before they render) still gets the page
// text. In the browser React renders the same page over it on load.
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import Index from "@/pages/Index";
import Privacy from "@/pages/Privacy";
import Terms from "@/pages/Terms";
import ConnectAI from "@/pages/ConnectAI";
import McpLanding from "@/pages/McpLanding";
import Pricing from "@/pages/Pricing";
import { PRICING_PATH } from "@/lib/pricing-page";
import RevenueCalculator from "@/pages/RevenueCalculator";
import ThumbnailPreview from "@/pages/ThumbnailPreview";
import FreeToolsHub from "@/pages/free-tools/FreeToolsHub";
import YoutubeTranscript from "@/pages/free-tools/YoutubeTranscript";
import TiktokTranscript from "@/pages/free-tools/TiktokTranscript";
import InstagramTranscript from "@/pages/free-tools/InstagramTranscript";
import AgentPage from "@/components/agents/AgentPage";
import { AGENT_LIST } from "@/lib/agent-pages";
import { MCP_PATH } from "@/lib/mcp-page";
import ChannelPage from "@/pages/channels/ChannelPage";
import ChannelsHub from "@/pages/channels/ChannelsHub";
import { CHANNEL_LIST, CHANNELS_PATH } from "@/lib/channel-pages";
import ComparePage from "@/pages/compare/ComparePage";
import CompareHub from "@/pages/compare/CompareHub";
import { COMPARE_PATH, COMPETITOR_LIST } from "@/lib/compare-pages";
import { HOME_LOCALES, localizedPath } from "@/pages/landing/locales";

// Every public content route in App.tsx (not /auth — a login form has nothing
// to read). Each needs a dist/<path>/index.html written by
// prerender-seo.ts or prerender-agents.ts first — prerender-bodies.ts fails the
// build if one is missing.
const PAGES: Record<string, ReactElement> = {
  "/": <Index />,
  ...Object.fromEntries(HOME_LOCALES.filter((l) => l.path !== "/").map((l) => [l.path, <Index locale={l.code} />])),
  [PRICING_PATH]: <Pricing />,
  "/privacy": <Privacy />,
  "/terms": <Terms />,
  "/ai": <ConnectAI />,
  [MCP_PATH]: <McpLanding />,
  ...Object.fromEntries(HOME_LOCALES.filter((l) => l.path !== "/").map((l) => [localizedPath(l, MCP_PATH), <McpLanding locale={l.code} />])),
  "/youtube-monetization-calculator": <RevenueCalculator />,
  "/thumbnail-preview": <ThumbnailPreview />,
  "/free-tools": <FreeToolsHub />,
  "/free-tools/youtube-transcript": <YoutubeTranscript />,
  "/free-tools/tiktok-transcript": <TiktokTranscript />,
  "/free-tools/instagram-transcript": <InstagramTranscript />,
  ...Object.fromEntries(AGENT_LIST.map((a) => [a.slug, <AgentPage agent={a.key} />])),
  [CHANNELS_PATH]: <ChannelsHub />,
  ...Object.fromEntries(CHANNEL_LIST.map((c) => [c.slug, <ChannelPage channel={c.key} />])),
  [COMPARE_PATH]: <CompareHub />,
  ...Object.fromEntries(COMPETITOR_LIST.map((c) => [c.slug, <ComparePage competitor={c.key} />])),
};

export const STATIC_BODY_PATHS = Object.keys(PAGES);

export function renderStaticPageBody(path: string): string | null {
  const page = PAGES[path];
  if (!page) return null;
  return renderToStaticMarkup(<StaticRouter location={path}>{page}</StaticRouter>);
}
