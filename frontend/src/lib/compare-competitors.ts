// Competitor profiles for the comparison pages (src/lib/compare-pages.ts).
//
// Every fact here was read from the product's own public website on the date in
// `checked`, with the pages used listed in `sources`. "unknown" means the site
// didn't say — the page renders it as "Not listed", never as a cross. Prices are
// USD per month as shown on the pricing page (annual-only prices say so in the
// plan note). Re-check a profile by re-reading its sources and bumping `checked`.
import type { ProductProfile } from "./compare-pages";

export const COMPETITORS: ProductProfile[] = [
  {
    key: "postiz",
    name: "Postiz",
    website: "https://postiz.com",
    summary:
      "Postiz is an open-source social media scheduler that publishes to about 30 channels, with a team inbox, analytics and an AI copilot. It is built for teams and developers who want agents and automations to drive posting through its MCP server, CLI and public API.",
    pricing: {
      free_plan: false,
      trial: "7-day free trial, start for $0",
      billing_unit: "flat",
      plans: [
        { name: "Standard", price: 29, period: "month" },
        { name: "Team", price: 39, period: "month" },
        { name: "Pro", price: 49, period: "month" },
        { name: "Ultimate", price: 99, period: "month" },
      ],
      starting_price: "$29 per month",
      source: "https://postiz.com/pricing",
    },
    channels: {
      youtube: "yes", tiktok: "yes", instagram: "yes", facebook: "yes", x: "yes", linkedin: "yes", threads: "yes", bluesky: "yes", pinterest: "yes", telegram: "yes",
      other: ["Reddit", "Google Business Profile", "Dribbble", "Discord", "Slack", "Kick", "Twitch", "Mastodon", "Lemmy", "Farcaster", "Nostr", "VK", "Medium", "Dev.to", "Hashnode", "WordPress", "ListMonk"],
    },
    features: {
      scheduling: { v: "yes" },
      content_calendar: { v: "yes" },
      cross_posting: { v: "yes" },
      per_channel_captions: { v: "yes" },
      first_comment: { v: "yes" },
      x_threads: { v: "yes" },
      youtube_thumbnails: { v: "yes" },
      account_groups: { v: "yes", note: "Customers / workspaces" },
      drafts: { v: "yes" },
      bulk_csv: { v: "unknown" },
      media_library: { v: "yes" },
      approvals: { v: "unknown" },
      team_members: { v: "yes" },
      social_inbox: { v: "yes" },
      evergreen_recycling: { v: "unknown" },
      auto_repost: { v: "yes", note: "Auto repost and auto plug plugins" },
      post_analytics: { v: "yes" },
      tracked_links: { v: "partial", note: "Via a short-link provider integration" },
      revenue_attribution: { v: "no" },
      conversion_tracking: { v: "no" },
      outlier_research: { v: "no" },
      ai_content_breakdowns: { v: "no" },
      ai_writing: { v: "yes", note: "AI copilot" },
      public_api: { v: "yes" },
      openapi_spec: { v: "unknown" },
      mcp_server: { v: "yes" },
      agent_oauth: { v: "unknown" },
      api_keys: { v: "yes" },
      claude_connector: { v: "unknown" },
      chatgpt_app: { v: "unknown" },
      llms_txt: { v: "unknown" },
      agent_docs_markdown: { v: "unknown" },
      agent_skill: { v: "yes", note: "OpenClaw / ClawHub skills" },
      cli: { v: "yes" },
      zapier: { v: "yes" },
      make: { v: "yes" },
      n8n: { v: "yes" },
      webhooks: { v: "yes" },
      open_source: { v: "yes", note: "AGPL-3.0" },
      self_hosted: { v: "yes" },
    },
    best_for: "Teams and developers who want the widest channel list and a self-hostable, automation-heavy scheduler.",
    sources: ["https://postiz.com/pricing", "https://postiz.com/compare", "https://docs.postiz.com"],
    checked: "2026-12-02",
  },
];
