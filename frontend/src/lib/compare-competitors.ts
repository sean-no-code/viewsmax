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
    summary: "Postiz is an open-source (AGPL-3.0) social media scheduling platform available as a hosted service or self-hosted via Docker. It targets creators, small teams and developers, and is known for its 30+ channel list, public API and AI-agent tooling (MCP server, CLI, agent skill).",
    pricing: {
      free_plan: false,
      trial: "7-day free trial on every plan",
      billing_unit: "flat",
      plans: [
        {
          name: "Standard",
          price: 29,
          period: "month",
          unit: "flat",
          note: "5 channels; $23/mo billed annually",
        },
        {
          name: "Team",
          price: 39,
          period: "month",
          unit: "flat",
          note: "10 channels, unlimited team members; $31/mo annually",
        },
        {
          name: "Pro",
          price: 49,
          period: "month",
          unit: "flat",
          note: "30 channels; $39/mo annually",
        },
        {
          name: "Ultimate",
          price: 99,
          period: "month",
          unit: "flat",
          note: "100 channels; $79/mo annually",
        },
      ],
      starting_price: "$29 per month for 5 channels",
      source: "https://postiz.com/pricing",
      price_at: {
        "1": {
          price: 29,
          plan: "Standard",
          note: "5 channels included",
        },
        "10": {
          price: 39,
          plan: "Team",
          note: "10 channels included",
        },
        "50": {
          price: 99,
          plan: "Ultimate",
          note: "100 channels included",
        },
        "100": {
          price: 99,
          plan: "Ultimate",
          note: "100 channels included",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Reddit", "Mastodon", "Lemmy", "Farcaster", "Nostr", "Discord", "Slack", "VK", "Google Business Profile", "Dribbble", "Kick", "Twitch", "Whop", "Skool", "Medium", "Dev.to", "Hashnode", "WordPress", "ListMonk", "MeWe"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "per-platform settings in composer and API",
      },
      first_comment: {
        v: "yes",
        note: "comments/threads attached to a post",
      },
      x_threads: {
        v: "yes",
      },
      youtube_thumbnails: {
        v: "partial",
        note: "docs mention video thumbnails; YouTube detail unclear",
      },
      account_groups: {
        v: "yes",
        note: "customer groups",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
        note: "not in docs index",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "partial",
        note: "share preview link for client comments",
      },
      team_members: {
        v: "yes",
        note: "Team plan and above",
      },
      social_inbox: {
        v: "unknown",
        note: "not in docs index",
      },
      evergreen_recycling: {
        v: "yes",
        note: "repeat posts on a cycle",
      },
      auto_repost: {
        v: "yes",
        note: "Plugs: auto-repost/comment on milestones",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "partial",
        note: "short links; click tracking not stated",
      },
      revenue_attribution: {
        v: "no",
        note: "not in docs",
      },
      conversion_tracking: {
        v: "no",
        note: "not in docs",
      },
      outlier_research: {
        v: "no",
        note: "not in docs",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "not in docs",
      },
      ai_writing: {
        v: "yes",
        note: "AI copilot, image and video generation",
      },
      public_api: {
        v: "yes",
        note: "REST; 90-100 create-post requests/hour",
      },
      openapi_spec: {
        v: "yes",
        note: "docs.postiz.com/public-api/openapi.json",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.postiz.com; all plans",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth sign-in; pos_ tokens",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "yes",
      },
      chatgpt_app: {
        v: "yes",
      },
      llms_txt: {
        v: "yes",
        note: "postiz.com and docs.postiz.com",
      },
      agent_docs_markdown: {
        v: "yes",
        note: "docs pages served as .md",
      },
      agent_skill: {
        v: "yes",
        note: "npx skills add gitroomhq/postiz-agent",
      },
      cli: {
        v: "yes",
      },
      zapier: {
        v: "unknown",
        note: "site lists Zapier; no Zapier app found",
      },
      make: {
        v: "yes",
        note: "verified Make app",
      },
      n8n: {
        v: "yes",
        note: "community node n8n-nodes-postiz",
      },
      webhooks: {
        v: "yes",
      },
      open_source: {
        v: "yes",
        note: "AGPL-3.0",
      },
      self_hosted: {
        v: "yes",
        note: "Docker, Helm",
      },
    },
    best_for: "Developers and small teams who want an open-source, self-hostable scheduler with a public API and AI-agent integrations.",
    sources: ["https://postiz.com/pricing", "https://postiz.com/", "https://postiz.com/mcp", "https://postiz.com/llms.txt", "https://docs.postiz.com/llms.txt", "https://docs.postiz.com/public-api/introduction", "https://docs.postiz.com/public-api/openapi.json", "https://www.make.com/integrations/postiz"],
    checked: "2026-12-03",
  },
  {
    key: "buffer",
    name: "Buffer",
    website: "https://buffer.com",
    summary: "Buffer is a social media scheduling and analytics tool priced per channel, with a free tier for up to three channels. It is aimed at creators and small businesses and is known for its simple queue-based publishing, GraphQL API and hosted MCP server.",
    pricing: {
      free_plan: true,
      trial: "14-day free trial on paid plans",
      billing_unit: "per channel",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "3 channels, 10 scheduled posts per channel",
        },
        {
          name: "Essentials",
          price: 5,
          period: "month",
          unit: "per channel",
          note: "1 user; annual discount advertised",
        },
        {
          name: "Team",
          price: 10,
          period: "month",
          unit: "per channel",
          note: "unlimited users, approvals",
        },
      ],
      starting_price: "$5 per channel per month",
      source: "https://buffer.com/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "Free plan schedules up to 3 channels",
        },
        "10": {
          price: 60,
          plan: "Essentials",
          note: "10 × $6 per channel, monthly billing",
        },
        "50": {
          price: 195,
          plan: "Essentials",
          note: "10×$6 + 15×$4 + 25×$3 tiered rates",
        },
        "100": {
          price: 245,
          plan: "Essentials",
          note: "$195 for 50 + 50×$1 above 50",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Mastodon", "Google Business Profile", "Start Page"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Essentials and above",
      },
      x_threads: {
        v: "yes",
        note: "1 thread on Free, unlimited on paid",
      },
      youtube_thumbnails: {
        v: "no",
        note: "YouTube Shorts only; no custom thumbnail",
      },
      account_groups: {
        v: "yes",
        note: "channel groups, Essentials and above",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "partial",
        note: "Ideas and content items",
      },
      approvals: {
        v: "yes",
        note: "Team plan",
      },
      team_members: {
        v: "yes",
        note: "Team plan",
      },
      social_inbox: {
        v: "yes",
        note: "comments and Google reviews; AI replies",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "30-day history on Free, 2 years paid",
      },
      tracked_links: {
        v: "partial",
        note: "custom UTM on paid plans",
      },
      revenue_attribution: {
        v: "no",
        note: "not in plan comparison",
      },
      conversion_tracking: {
        v: "no",
        note: "not in plan comparison",
      },
      outlier_research: {
        v: "no",
        note: "not in plan comparison",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "not in plan comparison",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assistant on all plans",
      },
      public_api: {
        v: "yes",
        note: "GraphQL at api.buffer.com; limits per plan",
      },
      openapi_spec: {
        v: "no",
        note: "GraphQL schema, no OpenAPI",
      },
      mcp_server: {
        v: "yes",
        note: "https://mcp.buffer.com/mcp",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth; PKCE for apps",
      },
      api_keys: {
        v: "yes",
        note: "5 keys on Free",
      },
      claude_connector: {
        v: "yes",
        note: "found via Connectors search per Buffer docs",
      },
      chatgpt_app: {
        v: "partial",
        note: "manual MCP URL setup in ChatGPT",
      },
      llms_txt: {
        v: "yes",
        note: "redirects to developers.buffer.com/llms.txt",
      },
      agent_docs_markdown: {
        v: "yes",
        note: "developer and support docs served as .md",
      },
      agent_skill: {
        v: "partial",
        note: "CLI ships agent skill files; community OpenClaw skills",
      },
      cli: {
        v: "yes",
      },
      zapier: {
        v: "yes",
        note: "official app",
      },
      make: {
        v: "yes",
        note: "action modules only",
      },
      n8n: {
        v: "yes",
        note: "via n8n MCP Client node",
      },
      webhooks: {
        v: "unknown",
        note: "not in developer docs index",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Creators and small businesses who want a low-cost per-channel scheduler with a free tier and solid developer tooling.",
    sources: ["https://buffer.com/pricing", "https://support.buffer.com/articles/supported-channels-LM3P7Y4zsp", "https://support.buffer.com/article/562-using-youtube-shorts-with-buffer", "https://developers.buffer.com/guides/introduction.html", "https://developers.buffer.com/llms.txt", "https://developers.buffer.com/guides/integrations/mcp", "https://buffer.com/integrations/zapier", "https://buffer.com/integrations/make", "https://buffer.com/integrations/n8n", "https://support.buffer.com/article/980-connecting-buffer-to-automation-tools-and-ai-assistants", "https://buffer.com/pricing.md"],
    checked: "2026-12-03",
  },
  {
    key: "hootsuite",
    name: "Hootsuite",
    website: "https://www.hootsuite.com",
    summary: "Hootsuite is an enterprise-oriented social media management suite covering publishing (Perch), inbox (Nest), listening (Lumen) and advocacy (Parliament). It is priced per user and is known for its broad network coverage, team workflows and four hosted MCP servers.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial on Standard, Professional and Advanced",
      billing_unit: "per user",
      plans: [
        {
          name: "Standard",
          price: 149,
          period: "month",
          unit: "per user",
          note: "10 social accounts; $99/user/mo billed annually",
        },
        {
          name: "Professional",
          price: 299,
          period: "month",
          unit: "per user",
          note: "unlimited accounts; $199/user/mo annually",
        },
        {
          name: "Advanced",
          price: 499,
          period: "month",
          unit: "per user",
          note: "approvals, team settings; $399/user/mo annually",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "per user",
          note: "contact sales",
        },
      ],
      starting_price: "$99 per user per month billed annually ($149 monthly)",
      source: "https://www.hootsuite.com/plans",
      price_at: {
        "1": {
          price: 149,
          plan: "Standard",
          note: "Up to 10 social accounts, per user",
        },
        "10": {
          price: 149,
          plan: "Standard",
          note: "Up to 10 social accounts, per user",
        },
        "50": {
          price: 299,
          plan: "Professional",
          note: "Unlimited social accounts, per user",
        },
        "100": {
          price: 299,
          plan: "Professional",
          note: "Unlimited social accounts, per user",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["WhatsApp (inbox only)"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "calendar and list views",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Instagram and Facebook",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "partial",
        note: "team settings on Advanced; not described",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "partial",
        note: "bulk scheduler, 350 posts; file format not stated",
      },
      media_library: {
        v: "yes",
        note: "content library",
      },
      approvals: {
        v: "yes",
        note: "Advanced and above",
      },
      team_members: {
        v: "yes",
        note: "seats billed per user",
      },
      social_inbox: {
        v: "yes",
        note: "unified inbox on all plans",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "yes",
        note: "automatic post boosting, Professional and above",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "Bitly integration, vanity URLs on Professional",
      },
      revenue_attribution: {
        v: "partial",
        note: "ROI reporting on Enterprise",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "no",
        note: "not in plan comparison",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "not in plan comparison",
      },
      ai_writing: {
        v: "yes",
        note: "AI captions; 100 AI credits/month on Standard",
      },
      public_api: {
        v: "yes",
        note: "REST API via developer portal",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.hootsuite.com/perch, nest, lumen, parliament",
      },
      agent_oauth: {
        v: "yes",
        note: "sign in with Hootsuite workspace",
      },
      api_keys: {
        v: "partial",
        note: "app credentials via developer portal",
      },
      claude_connector: {
        v: "yes",
        note: "pre-built connector",
      },
      chatgpt_app: {
        v: "yes",
        note: "pre-built connector",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "yes",
        note: "verified Make app",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
        note: "third-party docs claim webhooks",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Mid-size and enterprise teams that need publishing, inbox, listening and advocacy in one per-seat suite.",
    sources: ["https://www.hootsuite.com/plans", "https://www.hootsuite.com/platform/publish", "https://www.hootsuite.com/integrations/mcp", "https://www.hootsuite.com/llms.txt", "https://hootsuite.com/docs", "https://www.hootsuite.com/whats-new/schedule-your-first-comment-on-instagram-posts-in-create", "https://zapier.com/apps/hootsuite/integrations", "https://www.make.com/integrations/hootsuite"],
    checked: "2026-12-03",
  },
  {
    key: "sprout-social",
    name: "Sprout Social",
    website: "https://sproutsocial.com",
    summary: "Sprout Social is a per-seat social media management platform combining publishing, a Smart Inbox, analytics and listening. It is aimed at mid-market and enterprise teams and is known for reporting depth, customer-care workflows and Salesforce integrations.",
    pricing: {
      free_plan: false,
      trial: "30-day free trial, no credit card",
      billing_unit: "per user",
      plans: [
        {
          name: "Essentials",
          price: 99,
          period: "month",
          unit: "per user",
          note: "5 profiles; $79/seat/mo billed annually",
        },
        {
          name: "Standard",
          price: 199,
          period: "month",
          unit: "per user",
          note: "5 profiles; billing term not stated",
        },
        {
          name: "Professional",
          price: 299,
          period: "month",
          unit: "per user",
          note: "unlimited profiles; billing term not stated",
        },
        {
          name: "Advanced",
          price: 399,
          period: "month",
          unit: "per user",
          note: "API access; billing term not stated",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "per user",
          note: "contact sales",
        },
      ],
      starting_price: "$79 per seat per month billed annually ($99 monthly)",
      source: "https://sproutsocial.com/pricing/",
      price_at: {
        "1": {
          price: 99,
          plan: "Essentials",
          note: "Up to 5 profiles, per seat, monthly billing",
        },
        "10": {
          price: 299,
          plan: "Professional",
          note: "Unlimited profiles per seat; billing term not stated",
        },
        "50": {
          price: 299,
          plan: "Professional",
          note: "Unlimited profiles per seat; billing term not stated",
        },
        "100": {
          price: 299,
          plan: "Professional",
          note: "Unlimited profiles per seat; billing term not stated",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Reddit", "Snapchat", "WhatsApp (inbox only)", "Facebook Messenger (inbox only)"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "optimal send times",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Facebook, LinkedIn, Instagram",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "yes",
        note: "Professional and Advanced; no video",
      },
      media_library: {
        v: "yes",
        note: "Asset Library; Canva, Dropbox, Drive imports",
      },
      approvals: {
        v: "yes",
        note: "message approval workflows",
      },
      team_members: {
        v: "yes",
        note: "per seat",
      },
      social_inbox: {
        v: "yes",
        note: "Smart Inbox, Standard and above",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "URL tracking; Bitly",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assist, Trellis agent",
      },
      public_api: {
        v: "yes",
        note: "Advanced plan; account must be authorized",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "unknown",
        note: "community servers only; official status unclear",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "yes",
        note: "API tokens",
      },
      claude_connector: {
        v: "unknown",
        note: "none found",
      },
      chatgpt_app: {
        v: "unknown",
        note: "none found",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "no",
        note: "only Employee Advocacy product on Zapier",
      },
      make: {
        v: "partial",
        note: "community app by Maxmel Tech",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Larger marketing and customer-care teams that prioritise reporting, inbox workflows and enterprise integrations over price.",
    sources: ["https://sproutsocial.com/pricing/", "https://sproutsocial.com/integrations/", "https://sproutsocial.com/features/social-media-publishing/", "https://api.sproutsocial.com/docs", "https://support.sproutsocial.com/hc/en-us/articles/40034843877901-How-do-I-schedule-a-first-comment-in-Sprout", "https://support.sproutsocial.com/hc/en-us/articles/115005864203", "https://sproutsocial.com/llms.txt", "https://zapier.com/apps/sprout-social/integrations", "https://apps.make.com/sprout-social-h1emgt"],
    checked: "2026-12-03",
  },
  {
    key: "later",
    name: "Later",
    website: "https://later.com",
    summary: "Later is a visual-first social media scheduler built around Instagram and TikTok, sold in plans of 'social sets'. It is aimed at creators, influencers and small brands and is known for its visual planner, Link in Bio and influencer-marketing arm (Later Influence).",
    pricing: {
      free_plan: false,
      trial: "14-day free trial",
      billing_unit: "flat",
      plans: [
        {
          name: "Starter",
          price: 18.75,
          period: "month",
          unit: "flat",
          note: "billed yearly; 1 social set; $25 monthly per third parties",
        },
        {
          name: "Growth",
          price: 37.5,
          period: "month",
          unit: "flat",
          note: "billed yearly; 2 sets; $50 monthly per third parties",
        },
        {
          name: "Scale",
          price: 82.5,
          period: "month",
          unit: "flat",
          note: "billed yearly; 6 sets; $110 monthly per third parties",
        },
      ],
      starting_price: "$18.75 per month billed yearly ($25 billed monthly)",
      source: "https://later.com/pricing/",
      price_at: {
        "1": {
          price: 18.75,
          plan: "Starter",
          note: "Billed yearly; 1 social set, 8 profiles (one per platform)",
        },
        "10": {
          price: 37.5,
          plan: "Growth",
          note: "Billed yearly; 2 sets, 16 profiles (two per platform)",
        },
        "50": {
          price: 93.75,
          plan: "Scale",
          note: "Billed yearly; $82.50 + 1 extra set $11.25 = 56 profiles",
        },
        "100": {
          price: 161.25,
          plan: "Scale",
          note: "Billed yearly; $82.50 + 7 extra sets × $11.25 = 104 profiles",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "no",
      linkedin: "yes",
      threads: "yes",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: ["Snapchat"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "best time to post",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
        note: "up to 10 profiles",
      },
      per_channel_captions: {
        v: "partial",
        note: "tailor post per profile",
      },
      first_comment: {
        v: "yes",
        note: "Instagram auto-publish only",
      },
      x_threads: {
        v: "no",
        note: "X not supported since July 2025",
      },
      youtube_thumbnails: {
        v: "unknown",
        note: "YouTube Shorts only",
      },
      account_groups: {
        v: "yes",
        note: "social sets",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "partial",
        note: "bulk media upload; no CSV found",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Growth and above",
      },
      team_members: {
        v: "yes",
        note: "1-4 users; extra $3.75 each",
      },
      social_inbox: {
        v: "yes",
        note: "Growth and above",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "3 months to 2 years history",
      },
      tracked_links: {
        v: "partial",
        note: "Link in Bio; click tracking not stated",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "5-100 AI credits per month",
      },
      public_api: {
        v: "no",
        note: "only Later Influence reporting API",
      },
      openapi_spec: {
        v: "no",
      },
      mcp_server: {
        v: "no",
        note: "third-party wrappers only",
      },
      agent_oauth: {
        v: "no",
      },
      api_keys: {
        v: "no",
      },
      claude_connector: {
        v: "no",
        note: "none found",
      },
      chatgpt_app: {
        v: "no",
        note: "none found",
      },
      llms_txt: {
        v: "no",
        note: "404",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
        note: "none found",
      },
      cli: {
        v: "no",
        note: "none found",
      },
      zapier: {
        v: "no",
        note: "Zapier lists as not supported",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Instagram- and TikTok-focused creators and small brands who want a visual planner and Link in Bio rather than API access.",
    sources: ["https://later.com/pricing/", "https://later.com/social-media-scheduler/", "https://help.later.com/hc/articles/360060842914", "https://help.later.com/hc/en-us/articles/33709975610135-Ending-Support-for-X-formerly-Twitter", "https://help.later.com/hc/articles/360043099194", "https://docs.reporting.api.later.com/", "https://zapier.com/apps/later-com/integrations", "https://www.socialpilot.co/blog/later-pricing", "https://www.socialync.io/blog/later-pricing-2026"],
    checked: "2026-12-03",
  },
  {
    key: "agorapulse",
    name: "Agorapulse",
    website: "https://www.agorapulse.com",
    summary: "Agorapulse is a per-user social media management platform with publishing, a unified inbox, listening and ROI reporting. It is aimed at agencies and mid-size marketing teams and is known for inbox moderation, Google Analytics-based ROI reports and a hosted MCP server.",
    pricing: {
      free_plan: true,
      trial: "30-day free trial, no credit card",
      billing_unit: "per user",
      plans: [
        {
          name: "Standard",
          price: 99,
          period: "month",
          unit: "per user",
          note: "10 profiles; $79/user/mo billed annually",
        },
        {
          name: "Professional",
          price: 149,
          period: "month",
          unit: "per user",
          note: "first comments, threads; $119/user/mo annually",
        },
        {
          name: "Advanced",
          price: 199,
          period: "month",
          unit: "per user",
          note: "bulk CSV, Zapier; $149/user/mo annually",
        },
        {
          name: "Custom",
          price: null,
          period: "month",
          unit: "per user",
          note: "unlimited profiles, API access; quote",
        },
      ],
      starting_price: "$79 per user per month billed annually ($99 monthly)",
      source: "https://www.agorapulse.com/pricing/",
      price_at: {
        "1": {
          price: 99,
          plan: "Standard",
          note: "10 profiles included, per user, monthly billing",
        },
        "10": {
          price: 99,
          plan: "Standard",
          note: "10 profiles included, per user, monthly billing",
        },
        "50": {
          price: 699,
          plan: "Standard",
          note: "$99 + 40 extra profiles × $15",
        },
        "100": {
          price: 1449,
          plan: "Standard",
          note: "$99 + 90 extra profiles × $15",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Reddit", "Google Business Profile", "Facebook Messenger (inbox only)"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "unified calendar; shared calendars on Advanced",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Professional+; Facebook, Instagram, LinkedIn",
      },
      x_threads: {
        v: "yes",
        note: "Professional and above",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "verified accounts; not Shorts",
      },
      account_groups: {
        v: "partial",
        note: "shared calendars; profile groups not described",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "Advanced; up to 200 posts",
      },
      media_library: {
        v: "yes",
        note: "limited to 10 images on Standard",
      },
      approvals: {
        v: "yes",
        note: "Professional+; multi-step on Custom",
      },
      team_members: {
        v: "yes",
        note: "per user",
      },
      social_inbox: {
        v: "yes",
        note: "all plans",
      },
      evergreen_recycling: {
        v: "partial",
        note: "publishing queues on Advanced",
      },
      auto_repost: {
        v: "partial",
        note: "Facebook post boosting on Custom",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "link shortening/tracking; Bitly",
      },
      revenue_attribution: {
        v: "yes",
        note: "advanced ROI reports, Advanced and above",
      },
      conversion_tracking: {
        v: "partial",
        note: "ROI via Google Analytics integration",
      },
      outlier_research: {
        v: "no",
        note: "not in plan comparison",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "not in plan comparison",
      },
      ai_writing: {
        v: "yes",
        note: "AI writing assistant on all plans",
      },
      public_api: {
        v: "partial",
        note: "Reports Open API; full API on Custom",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "drafts, inbox, listening, reports; scheduling pending",
      },
      agent_oauth: {
        v: "yes",
        note: "sign in with Agorapulse",
      },
      api_keys: {
        v: "yes",
        note: "Analytics Open API key",
      },
      claude_connector: {
        v: "yes",
      },
      chatgpt_app: {
        v: "yes",
        note: "ChatGPT plugin directory per announcement",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "Advanced and Custom; drafts and notes",
      },
      make: {
        v: "unknown",
        note: "none found",
      },
      n8n: {
        v: "unknown",
        note: "none found",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies and marketing teams that want inbox moderation, approvals and ROI reporting alongside publishing.",
    sources: ["https://www.agorapulse.com/pricing/", "https://agorapulse.com/integrations", "https://www.agorapulse.com/llms.txt", "https://www.agorapulse.com/blog/agorapulse-news/agorapulse-mcp-announcement/", "https://support.agorapulse.com/en/articles/9155447-analytics-open-api", "https://support.agorapulse.com/en/articles/12277852-how-to-use-the-zapier-integration-with-agorapulse", "https://support.agorapulse.com/en/articles/8773180-choosing-a-custom-thumbnail-for-a-video", "https://agorapulse.com/release-notes/twitter-threads-first-comments-facebook-linkedin", "https://npmjs.com/package/@agorapulse/mcp"],
    checked: "2026-12-03",
  },
  {
    key: "sendible",
    name: "Sendible",
    website: "https://www.sendible.com",
    summary: "Sendible is an agency-oriented social media management tool organised around client workspaces with unlimited users. It is aimed at agencies and multi-location brands and is known for white-label options, branded reports and content queues.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "Core",
          price: 35,
          period: "month",
          unit: "flat",
          note: "third-party figure; 1 workspace, 6 profiles",
        },
        {
          name: "Plus",
          price: 99,
          period: "month",
          unit: "flat",
          note: "third-party figure; 3 workspaces, 18 profiles",
        },
        {
          name: "Premium",
          price: 199,
          period: "month",
          unit: "flat",
          note: "third-party figure; 7 workspaces, 42 profiles",
        },
        {
          name: "Elite",
          price: 299,
          period: "month",
          unit: "flat",
          note: "third-party figure; 15 workspaces, 90 profiles",
        },
        {
          name: "Enterprise",
          price: 750,
          period: "month",
          unit: "flat",
          note: "third-party figure; 50 workspaces, 300 profiles",
        },
      ],
      starting_price: "$35 per month (third-party figure; site hides amounts)",
      source: "https://www.sendible.com/pricing",
      price_at: {
        "1": {
          price: 35,
          plan: "Core",
          note: "6 profiles; site hides amounts, third-party figure",
        },
        "10": {
          price: 99,
          plan: "Plus",
          note: "18 profiles; site hides amounts, third-party figure",
        },
        "50": {
          price: 299,
          plan: "Elite",
          note: "90 profiles; site hides amounts, third-party figure",
        },
        "100": {
          price: 750,
          plan: "Enterprise",
          note: "300 profiles; site hides amounts, third-party figure",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "unknown",
      telegram: "unknown",
      other: ["Google Business Profile", "WordPress"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "unknown",
        note: "not named on pages read",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Facebook, Instagram, LinkedIn, TikTok",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "custom thumbnails for Instagram and YouTube",
      },
      account_groups: {
        v: "yes",
        note: "client workspaces",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "all plans; images and video per row",
      },
      media_library: {
        v: "yes",
        note: "content libraries on Premium and above",
      },
      approvals: {
        v: "yes",
        note: "Plus and above",
      },
      team_members: {
        v: "yes",
        note: "unlimited users on all plans",
      },
      social_inbox: {
        v: "yes",
        note: "priority inbox, monitoring and replying",
      },
      evergreen_recycling: {
        v: "yes",
        note: "content queues, recycle top posts",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "standard and branded reports",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "unlimited AI credits",
      },
      public_api: {
        v: "partial",
        note: "legacy REST API; developers site redirects home",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "no",
        note: "only via Zapier MCP",
      },
      agent_oauth: {
        v: "no",
        note: "none found",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "no",
        note: "none found",
      },
      chatgpt_app: {
        v: "no",
        note: "none found",
      },
      llms_txt: {
        v: "no",
        note: "404",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
        note: "none found",
      },
      cli: {
        v: "no",
        note: "none found",
      },
      zapier: {
        v: "yes",
        note: "Sendible promotes it; Zapier EN page says unsupported",
      },
      make: {
        v: "unknown",
        note: "none found",
      },
      n8n: {
        v: "unknown",
        note: "none found",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies managing many client workspaces who want unlimited users, approvals and white-label reporting.",
    sources: ["https://www.sendible.com/pricing", "https://www.sendible.com/features", "https://www.sendible.com/integrations", "https://www.sendible.com/integrations/zapier", "https://support.sendible.com/hc/en-us/articles/115000122106", "https://www.sendible.com/changelog", "https://zapier.com/apps/sendible/integrations", "https://contentstudio.io/blog/sendible-pricing", "https://www.socialync.io/blog/sendible-pricing-2026", "https://frontdeskreview.com/software/social-media-management/sendible/"],
    checked: "2026-12-03",
  },
  {
    key: "socialpilot",
    name: "SocialPilot",
    website: "https://www.socialpilot.co",
    summary: "SocialPilot is a budget-oriented social media scheduling tool with client approval workflows, white-label reports and bulk scheduling. It is aimed at agencies and small businesses and is known for low per-account pricing and a hosted MCP server.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "Business",
          price: 32,
          period: "month",
          unit: "flat",
          note: "10 accounts, 2 users; $28/mo billed annually",
        },
        {
          name: "Agency",
          price: 64,
          period: "month",
          unit: "flat",
          note: "20 accounts, 5 users; $56/mo annually",
        },
        {
          name: "Agency Plus",
          price: 160,
          period: "month",
          unit: "flat",
          note: "50 accounts, unlimited users; $140/mo annually",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "custom; API access, SSO",
        },
      ],
      starting_price: "$28 per month billed annually ($32 monthly) for 10 accounts",
      source: "https://www.socialpilot.co/pricing",
      price_at: {
        "1": {
          price: 32,
          plan: "Business",
          note: "10 accounts, 2 users; no smaller plan listed",
        },
        "10": {
          price: 32,
          plan: "Business",
          note: "10 accounts included",
        },
        "50": {
          price: 160,
          plan: "Agency Plus",
          note: "50 accounts included",
        },
        "100": {
          price: 360,
          plan: "Agency Plus",
          note: "$160 + 50 extra accounts × $4",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "queue schedules, repeat posts",
      },
      content_calendar: {
        v: "yes",
        note: "drag-and-drop",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "client groups",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "up to 500 posts",
      },
      media_library: {
        v: "yes",
        note: "Content Library",
      },
      approvals: {
        v: "yes",
        note: "manager approval; client approval Agency+",
      },
      team_members: {
        v: "yes",
        note: "2-unlimited users; $5 extra user",
      },
      social_inbox: {
        v: "yes",
      },
      evergreen_recycling: {
        v: "partial",
        note: "repeat posts; no recycling term",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Pilot; 1,000+ credits",
      },
      public_api: {
        v: "partial",
        note: "Enterprise plan lists API access; no public docs",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.socialpilot.co/mcp; Business plan and above",
      },
      agent_oauth: {
        v: "yes",
        note: "sign in with SocialPilot",
      },
      api_keys: {
        v: "yes",
        note: "API key in MCP URL",
      },
      claude_connector: {
        v: "unknown",
        note: "custom connector documented",
      },
      chatgpt_app: {
        v: "partial",
        note: "via MCP; paid ChatGPT plan",
      },
      llms_txt: {
        v: "yes",
        note: "Yoast-generated",
      },
      agent_docs_markdown: {
        v: "yes",
        note: "pages served with ?format=md",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "unknown",
        note: "none found",
      },
      n8n: {
        v: "unknown",
        note: "none found",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small agencies and businesses that want client approvals, bulk scheduling and an MCP server at a low flat price.",
    sources: ["https://www.socialpilot.co/pricing", "https://www.socialpilot.co/features", "https://www.socialpilot.co/plans", "https://www.socialpilot.co/product-update/mcp-server", "https://www.socialpilot.co/llms.txt", "https://help.socialpilot.co/article/805-how-to-use-zapier-with-socialpilot", "https://help.socialpilot.co/article/890-how-to-connect-socialpilot-with-zapier-using-mcp-server", "https://zapier.com/mcp/socialpilot"],
    checked: "2026-12-03",
  },
  {
    key: "metricool",
    name: "Metricool",
    website: "https://metricool.com",
    summary: "Metricool is a social media planning and analytics platform with publishing, competitor analysis, ads reporting and an inbox. It is used by creators, small businesses and agencies and is known for its analytics and a free plan that includes the MCP.",
    pricing: {
      free_plan: true,
      trial: null,
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "1 brand, 20 posts/month, no X or LinkedIn",
        },
        {
          name: "Starter",
          price: 25,
          period: "month",
          unit: "flat",
          note: "5 brands; $20/month billed annually",
        },
        {
          name: "Advanced",
          price: 67,
          period: "month",
          unit: "flat",
          note: "15 brands; API, Zapier, approvals; $53 annual",
        },
        {
          name: "Custom",
          price: null,
          period: "month",
          unit: "flat",
          note: "Quote-only; white label",
        },
      ],
      starting_price: "$25 per month (Starter, 5 brands); X is a $12 per account add-on",
      source: "https://metricool.com/pricing/",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "1 brand, 20 posts/month; no X or LinkedIn",
        },
        "10": {
          price: 25,
          plan: "Starter",
          note: "2 brands; a brand holds one account on 9 networks",
        },
        "50": {
          price: 45,
          plan: "Starter",
          note: "6 brands of 9 networks; Starter up to 10 brands",
        },
        "100": {
          price: 67,
          plan: "Advanced",
          note: "12 brands of 9 networks; X excluded (paid add-on)",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile", "Twitch", "WordPress/blog"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Instagram documented; other networks not stated",
      },
      x_threads: {
        v: "yes",
        note: "Up to 80 posts; also Threads and Bluesky",
      },
      youtube_thumbnails: {
        v: "partial",
        note: "Video cover frame selectable; custom upload not confirmed",
      },
      account_groups: {
        v: "yes",
        note: "Brands",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
      },
      media_library: {
        v: "unknown",
        note: "Google Drive and Canva integrations",
      },
      approvals: {
        v: "yes",
        note: "Advanced plan",
      },
      team_members: {
        v: "yes",
        note: "Advanced plan",
      },
      social_inbox: {
        v: "yes",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Autolists",
      },
      auto_repost: {
        v: "partial",
        note: "Flows add-on auto-reposts on X",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
        note: "SmartLinks link-in-bio listed",
      },
      revenue_attribution: {
        v: "no",
      },
      conversion_tracking: {
        v: "no",
      },
      outlier_research: {
        v: "no",
      },
      ai_content_breakdowns: {
        v: "no",
      },
      ai_writing: {
        v: "yes",
        note: "AI assistant",
      },
      public_api: {
        v: "yes",
        note: "Advanced and Custom plans",
      },
      openapi_spec: {
        v: "yes",
        note: "Swagger JSON/YAML",
      },
      mcp_server: {
        v: "yes",
        note: "ai.metricool.com/mcp; all plans incl. free",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth or token for MCP",
      },
      api_keys: {
        v: "yes",
        note: "User token + user id",
      },
      claude_connector: {
        v: "yes",
      },
      chatgpt_app: {
        v: "yes",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "yes",
        note: "help.metricool.com .md twins",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "Advanced and Custom plans",
      },
      make: {
        v: "yes",
        note: "Advanced and Custom plans",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Creators and small agencies who want analytics-led planning across many brands with a usable free tier.",
    sources: ["https://metricool.com/pricing/", "https://metricool.com/integrations/", "https://metricool.com/metricool-mcp/", "https://metricool.com/metricool-api-guide/", "https://help.metricool.com/en/article/how-to-schedule-posts-in-batch-with-a-csv-file-in-metricool-3wihqx/", "https://help.metricool.com/how-to-schedule-threads-in-metricool-qq3fr", "https://metricool.com/zapier-with-metricool/", "https://claude.com/connectors/metricool-social-media-management", "https://openai.com/business/plugins/metricool/", "https://metricool.com/llms.txt", "https://help.metricool.com/how-to-connect-social-media-and-ad-platforms-to-metricool-qrkvn.md"],
    checked: "2026-12-03",
  },
  {
    key: "publer",
    name: "Publer",
    website: "https://publer.com",
    summary: "Publer is a low-cost social media scheduler priced per social account, with workspaces, bulk scheduling and RSS automations. It is used by freelancers, creators and small teams and is known for broad network coverage including Telegram, Mastodon and WordPress.",
    pricing: {
      free_plan: true,
      trial: "7-day (Professional) / 14-day (Business) trial",
      billing_unit: "per channel",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "per channel",
          note: "3 accounts, no X, 10 scheduled posts each",
        },
        {
          name: "Professional",
          price: 5,
          period: "month",
          unit: "per channel",
          note: "1 account; extra accounts $4 each",
        },
        {
          name: "Business",
          price: 10,
          period: "month",
          unit: "per channel",
          note: "1 account; extra accounts $7; approvals, API",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "per channel",
          note: "Custom",
        },
      ],
      starting_price: "$5 per month for one social account (Professional)",
      source: "https://publer.com/help/en/article/what-are-publers-plans-and-pricing-15h4yqh/",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "Up to 3 accounts excluding X; 10 scheduled posts each",
        },
        "10": {
          price: 37,
          plan: "Professional",
          note: "$5 + 8 extra × $4; every 10th account free",
        },
        "50": {
          price: 181,
          plan: "Professional",
          note: "$5 + 44 extra × $4; 5 accounts free",
        },
        "100": {
          price: 361,
          plan: "Professional",
          note: "$5 + 89 extra × $4; 10 accounts free",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Mastodon", "Google Business Profile", "WordPress"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
      },
      first_comment: {
        v: "yes",
        note: "Follow-up comments; threaded on X/Threads/Bluesky/Mastodon",
      },
      x_threads: {
        v: "yes",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Workspaces",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "Professional plan and up",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Business plan",
      },
      team_members: {
        v: "yes",
        note: "Professional plan and up",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Recurring posts; Business plan",
      },
      auto_repost: {
        v: "yes",
        note: "Auto-share/delete by performance",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "Auto link shortening and UTM",
      },
      revenue_attribution: {
        v: "no",
      },
      conversion_tracking: {
        v: "no",
      },
      outlier_research: {
        v: "no",
      },
      ai_content_breakdowns: {
        v: "no",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assist",
      },
      public_api: {
        v: "yes",
        note: "Eligible Business and Enterprise customers",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "Beta; ambassadors and Enterprise only",
      },
      agent_oauth: {
        v: "unknown",
        note: "API key auth documented",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
        note: "publer.com/docs/llms.txt",
      },
      agent_docs_markdown: {
        v: "yes",
        note: ".md twins on docs and help",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "All plans per help center",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
        note: "Post callbacks in API docs",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Budget-conscious individuals and small teams who want many networks, including Telegram and Mastodon, priced per account.",
    sources: ["https://publer.com/help/en/article/what-are-publers-plans-and-pricing-15h4yqh/", "https://publer.com/help/en/article/what-social-networks-are-supported-npoun1/", "https://publer.com/docs/llms.txt", "https://publer.com/docs/getting-started/authentication", "https://publer.com/help/en/article/how-to-add-follow-up-comments-to-my-posts-qym287/", "https://publer.com/help/en/article/how-to-schedule-xtwitter-threads-1nwuyrd/", "https://publer.com/help/en/article/how-to-set-up-and-use-publers-mcp-server-14orlq0/", "https://publer.com/help/en/article/how-to-connect-to-zapier-and-automate-your-workflows-18mun8n/", "https://publer.com/blog/auto-comment-share-delete-posts-by-performance/", "https://www.socialync.io/blog/publer-pricing-2026.md"],
    checked: "2026-12-03",
  },
  {
    key: "socialbee",
    name: "SocialBee",
    website: "https://socialbee.com",
    summary: "SocialBee is a category-based social media scheduler that recycles evergreen content from content categories, with AI writing, an inbox and analytics. It is aimed at small businesses, creators and agencies and is known for evergreen posting.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial, no card",
      billing_unit: "flat",
      plans: [
        {
          name: "Bootstrap",
          price: 29,
          period: "month",
          unit: "flat",
          note: "5 profiles, 1 user",
        },
        {
          name: "Accelerate",
          price: 49,
          period: "month",
          unit: "flat",
          note: "10 profiles; CSV, approvals",
        },
        {
          name: "Pro",
          price: 99,
          period: "month",
          unit: "flat",
          note: "25 profiles, 3 users, 5 workspaces",
        },
        {
          name: "Pro50",
          price: 179,
          period: "month",
          unit: "flat",
          note: "50 profiles, agency",
        },
        {
          name: "Pro100",
          price: 329,
          period: "month",
          unit: "flat",
          note: "100 profiles",
        },
        {
          name: "Pro150",
          price: 449,
          period: "month",
          unit: "flat",
          note: "150 profiles",
        },
      ],
      starting_price: "$29 per month (Bootstrap, 5 profiles)",
      source: "https://socialbee.com/pricing/",
      price_at: {
        "1": {
          price: 29,
          plan: "Bootstrap",
          note: "5 profiles, 1 user",
        },
        "10": {
          price: 44,
          plan: "Bootstrap",
          note: "$29 + one 5-profile add-on $15",
        },
        "50": {
          price: 164,
          plan: "Bootstrap",
          note: "$29 + nine 5-profile add-ons × $15",
        },
        "100": {
          price: 314,
          plan: "Bootstrap",
          note: "$29 + nineteen 5-profile add-ons × $15; no cap stated",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile", "Universal Posting via mobile app (Telegram, WhatsApp, Mastodon, Quora)"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
      },
      first_comment: {
        v: "yes",
      },
      x_threads: {
        v: "no",
        note: "Per help center",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "Needs phone-verified YouTube account",
      },
      account_groups: {
        v: "yes",
        note: "Workspaces; Pro plan and up",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "Accelerate plan and up",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "yes",
        note: "Accelerate plan and up",
      },
      team_members: {
        v: "yes",
        note: "Pro plan and up",
      },
      social_inbox: {
        v: "yes",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Content categories re-queue",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "partial",
        note: "UTMs; shortener via Bitly, Rebrandly etc.",
      },
      revenue_attribution: {
        v: "no",
      },
      conversion_tracking: {
        v: "no",
      },
      outlier_research: {
        v: "no",
      },
      ai_content_breakdowns: {
        v: "no",
      },
      ai_writing: {
        v: "yes",
      },
      public_api: {
        v: "no",
      },
      openapi_spec: {
        v: "no",
      },
      mcp_server: {
        v: "no",
        note: "Zapier MCP bridge only",
      },
      agent_oauth: {
        v: "no",
      },
      api_keys: {
        v: "no",
      },
      claude_connector: {
        v: "no",
      },
      chatgpt_app: {
        v: "no",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "no",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "yes",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "no",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small businesses that want an evergreen content queue by category rather than developer or agent access.",
    sources: ["https://socialbee.com/pricing/", "https://socialbee.com/integrations/", "https://socialbee.com/features/", "https://help.socialbee.com/article/80-how-do-i-import-content-via-csv", "https://supergood.ai/api-report-card/socialbee", "https://apps.make.com/socialbee", "https://zapier.com/mcp/socialbee", "https://socialbee.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "vista-social",
    name: "Vista Social",
    website: "https://vistasocial.com",
    summary: "Vista Social is an all-in-one social media management platform with publishing, inbox, listening, reviews, DM automations and reporting. It targets agencies and multi-location brands and is known for broad network support and a large MCP tool set.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial, no card",
      billing_unit: "flat",
      plans: [
        {
          name: "Professional",
          price: 99,
          period: "month",
          unit: "flat",
          note: "15 profiles, 2 users; $950/year",
        },
        {
          name: "Advanced",
          price: 199,
          period: "month",
          unit: "flat",
          note: "30 profiles, 3 users; Zapier",
        },
        {
          name: "Scale",
          price: 449,
          period: "month",
          unit: "flat",
          note: "70 profiles, 4 users; white label",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom; API included",
        },
      ],
      starting_price: "$99 per month (Professional, 15 profiles); X is $29 per profile add-on",
      source: "https://vistasocial.com/llms.txt",
      price_at: {
        "1": {
          price: 99,
          plan: "Professional",
          note: "15 profiles, 2 users",
        },
        "10": {
          price: 99,
          plan: "Professional",
          note: "15 profiles, 2 users",
        },
        "50": {
          price: 449,
          plan: "Scale",
          note: "70 profiles; extra-profile price not listed",
        },
        "100": {
          price: null,
          plan: null,
          note: "Scale caps at 70; extra sets unpriced; Enterprise quote",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Reddit", "Snapchat", "Tumblr", "Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Profile groups",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "CSV and Google Sheets",
      },
      media_library: {
        v: "yes",
        note: "Drive, OneDrive, Dropbox sync",
      },
      approvals: {
        v: "yes",
        note: "Multi-stage on Advanced and up",
      },
      team_members: {
        v: "yes",
      },
      social_inbox: {
        v: "yes",
      },
      evergreen_recycling: {
        v: "partial",
        note: "Queues and RSS Smart Publisher",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "Shortener with custom domain",
      },
      revenue_attribution: {
        v: "no",
      },
      conversion_tracking: {
        v: "no",
      },
      outlier_research: {
        v: "no",
      },
      ai_content_breakdowns: {
        v: "no",
      },
      ai_writing: {
        v: "yes",
        note: "AI credits per plan",
      },
      public_api: {
        v: "yes",
        note: "Enterprise or API add-on",
      },
      openapi_spec: {
        v: "unknown",
        note: "Postman-hosted docs",
      },
      mcp_server: {
        v: "yes",
        note: "All paid plans; 133 tools",
      },
      agent_oauth: {
        v: "partial",
        note: "OAuth 2.0 on request; MCP token in URL",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "Advanced plan and up",
      },
      make: {
        v: "yes",
      },
      n8n: {
        v: "yes",
      },
      webhooks: {
        v: "yes",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies and multi-location brands that want inbox, reviews, listening and publishing in one tool with MCP access.",
    sources: ["https://vistasocial.com/pricing/", "https://vistasocial.com/llms.txt", "https://vistasocial.com/integrations/", "https://vistasocial.com/integrations/mcp/", "https://support.vistasocial.com/hc/en-us/articles/32993061787035-Vista-Social-API", "https://support.vistasocial.com/hc/en-us/articles/46525029430299-Vista-Social-s-Available-MCP-Tools", "https://support.vistasocial.com/hc/en-us/articles/10598636403227-Zapier-Integration-Overview", "https://support.vistasocial.com/hc/en-us/articles/44605437081371"],
    checked: "2026-12-03",
  },
  {
    key: "loomly",
    name: "Loomly",
    website: "https://www.loomly.com",
    summary: "Loomly is a brand-calendar social media platform centred on collaboration, approval workflows and post optimisation tips. It serves marketing teams and agencies and is known for its calendar-per-brand model and team review features.",
    pricing: {
      free_plan: false,
      trial: "Free trial, no card; length not stated",
      billing_unit: "flat",
      plans: [
        {
          name: "Starter",
          price: 65,
          period: "month",
          unit: "flat",
          note: "12 accounts, 3 users; $49 annual",
        },
        {
          name: "Beyond",
          price: 332,
          period: "month",
          unit: "flat",
          note: "60 accounts, unlimited users; $249 annual",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "61+ accounts; custom",
        },
      ],
      starting_price: "$65 per month (Starter, 12 accounts; $49 billed annually)",
      source: "https://www.loomly.com/pricing",
      price_at: {
        "1": {
          price: 65,
          plan: "Starter",
          note: "12 social accounts, 3 users, monthly billing",
        },
        "10": {
          price: 65,
          plan: "Starter",
          note: "12 social accounts, 3 users, monthly billing",
        },
        "50": {
          price: 332,
          plan: "Beyond",
          note: "60 social accounts, monthly billing",
        },
        "100": {
          price: null,
          plan: null,
          note: "61+ accounts: Enterprise only, quote",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: ["Snapchat", "Google Business Profile", "Custom channels"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
      },
      first_comment: {
        v: "unknown",
        note: "LinkedIn first comment mentioned in webinar",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Calendar per brand",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
      },
      team_members: {
        v: "yes",
      },
      social_inbox: {
        v: "yes",
        note: "Interactions",
      },
      evergreen_recycling: {
        v: "partial",
        note: "Repurpose top posts; RSS posts",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "Loom.ly shortener and UTMs",
      },
      revenue_attribution: {
        v: "no",
      },
      conversion_tracking: {
        v: "no",
      },
      outlier_research: {
        v: "no",
      },
      ai_content_breakdowns: {
        v: "no",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assistant",
      },
      public_api: {
        v: "no",
        note: "No developer docs published",
      },
      openapi_spec: {
        v: "no",
      },
      mcp_server: {
        v: "unknown",
        note: "Undocumented endpoint reported by third party",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "no",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "no",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "no",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "no",
        note: "Not on integrations page",
      },
      n8n: {
        v: "no",
        note: "Not on integrations page",
      },
      webhooks: {
        v: "no",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Marketing teams that prioritise approval workflows and brand calendars over automation or agent access.",
    sources: ["https://www.loomly.com/pricing", "https://www.loomly.com/integrations", "https://www.loomly.com/features", "https://www.loomly.com/ai-content-creation", "https://intercom.help/loomly/en/articles/1897339-which-social-media-platforms-does-loomly-support", "https://intercom.help/loomly/en/articles/3647434-how-to-use-zapier-to-connect-loomly-with-other-apps", "https://supergood.ai/api-report-card/loomly"],
    checked: "2026-12-03",
  },
  {
    key: "planable",
    name: "Planable",
    website: "https://planable.io",
    summary: "Planable is a collaboration-first content planning tool with workspaces, multi-level approvals and unlimited users per workspace. It is built for agencies and marketing teams and is known for its review and approval flow and its MCP connector.",
    pricing: {
      free_plan: true,
      trial: "Free: 50 posts total, no time limit",
      billing_unit: "per workspace",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "per workspace",
          note: "50 posts total",
        },
        {
          name: "Basic",
          price: 33,
          period: "month",
          unit: "per workspace",
          note: "60 posts, 4 pages; unlimited users",
        },
        {
          name: "Pro",
          price: 49,
          period: "month",
          unit: "per workspace",
          note: "150 posts, 10 pages; public API",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "per workspace",
          note: "Custom; analytics and inbox included",
        },
      ],
      starting_price: "$33 per workspace per month (Basic); analytics and inbox are add-ons",
      source: "https://planable.io/pricing",
      price_at: {
        "1": {
          price: 33,
          plan: "Basic",
          note: "4 social pages per workspace",
        },
        "10": {
          price: 49,
          plan: "Pro",
          note: "10 social pages per workspace",
        },
        "50": {
          price: 245,
          plan: "Pro",
          note: "5 Pro workspaces × $49, 10 pages each",
        },
        "100": {
          price: 490,
          plan: "Pro",
          note: "10 Pro workspaces × $49, 10 pages each",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile", "Universal content"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Sync on/off per platform",
      },
      first_comment: {
        v: "yes",
        note: "Facebook, Instagram, LinkedIn",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "yes",
      },
      account_groups: {
        v: "yes",
        note: "Workspaces",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Multi-level on Enterprise",
      },
      team_members: {
        v: "yes",
        note: "Unlimited users",
      },
      social_inbox: {
        v: "yes",
        note: "Paid add-on",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Recurring posts",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Paid add-on",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "no",
      },
      conversion_tracking: {
        v: "no",
      },
      outlier_research: {
        v: "no",
      },
      ai_content_breakdowns: {
        v: "no",
      },
      ai_writing: {
        v: "yes",
        note: "Brand context per workspace",
      },
      public_api: {
        v: "yes",
        note: "Pro and Enterprise",
      },
      openapi_spec: {
        v: "unknown",
        note: "Interactive docs at api.planable.io",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.planable.io/mcp; all plans",
      },
      agent_oauth: {
        v: "yes",
        note: "Sign in with Planable authorize flow",
      },
      api_keys: {
        v: "yes",
        note: "Owner/Admin tokens",
      },
      claude_connector: {
        v: "unknown",
        note: "Planable says listed; page not found",
      },
      chatgpt_app: {
        v: "yes",
      },
      llms_txt: {
        v: "no",
        note: "Has /ai-instructions page",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "partial",
        note: "Claude skills articles in MCP ecosystem",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "All plans",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies that need client approvals and unlimited collaborators per workspace, with AI-agent drafting into that flow.",
    sources: ["https://planable.io/pricing", "https://planable.io/integrations", "https://planable.io/features", "https://planable.io/guides/planable-public-api/", "https://planable.io/mcp-ecosystem/", "https://planable.io/guides/planable-mcp-connector-chatgpt/", "https://planable.io/guides/zapier-integration-in-planable/", "https://help.planable.io/hc/en-us/articles/27538577098780-How-to-connect-Planable-MCP-to-your-AI-tools"],
    checked: "2026-12-03",
  },
  {
    key: "typefully",
    name: "Typefully",
    website: "https://typefully.com",
    summary: "Typefully is a writing-first scheduler for X, LinkedIn, Threads, Bluesky, Mastodon and Instagram with a distraction-free editor and X analytics. It is used by creators and founders and is known for thread writing and its agent-friendly API, MCP and skills.",
    pricing: {
      free_plan: true,
      trial: null,
      billing_unit: "per channel",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "per channel",
          note: "10 posts/month, 1 social set; API included",
        },
        {
          name: "Creator",
          price: 99,
          period: "year",
          unit: "per channel",
          note: "Annual only; 1 social set; AI writing",
        },
        {
          name: "Business",
          price: 20,
          period: "month",
          unit: "per channel",
          note: "Per social set; $18 annual; team features",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "per channel",
          note: "Custom",
        },
      ],
      starting_price: "$20 per social set per month (Business); Creator is $99 per year",
      source: "https://opentweet.io/blog/typefully-pricing-2026",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "1 social set, 10 posts/month; third-party figure",
        },
        "10": {
          price: 40,
          plan: "Business",
          note: "2 sets × $20; a set holds one account on 5 networks",
        },
        "50": {
          price: 200,
          plan: "Business",
          note: "10 sets × $20; 5 networks per set",
        },
        "100": {
          price: 400,
          plan: "Business",
          note: "20 sets × $20; Business allows up to 50 sets",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "no",
      tiktok: "no",
      instagram: "yes",
      facebook: "no",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "no",
      telegram: "no",
      other: ["Mastodon", "Substack Notes", "X Articles"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "yes",
      },
      youtube_thumbnails: {
        v: "no",
        note: "No YouTube",
      },
      account_groups: {
        v: "yes",
        note: "Social sets",
      },
      drafts: {
        v: "yes",
        note: "Shareable draft links",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "Business plan",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "X analytics on paid plans",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "no",
      },
      conversion_tracking: {
        v: "no",
      },
      outlier_research: {
        v: "no",
      },
      ai_content_breakdowns: {
        v: "no",
      },
      ai_writing: {
        v: "yes",
        note: "Paid plans",
      },
      public_api: {
        v: "yes",
        note: "v2; all plans incl. free",
      },
      openapi_spec: {
        v: "yes",
        note: "api.typefully.com/v2/openapi.json",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.typefully.com/mcp",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth for MCP",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "yes",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "yes",
        note: "docs/api.md, index.md",
      },
      agent_skill: {
        v: "yes",
        note: "Published agent skills index",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "6 instant triggers",
      },
      make: {
        v: "partial",
        note: "Via webhooks",
      },
      n8n: {
        v: "partial",
        note: "Via webhooks",
      },
      webhooks: {
        v: "yes",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Text-first creators on X, LinkedIn, Threads and Bluesky who want a clean editor plus API, MCP and agent skills.",
    sources: ["https://typefully.com/llms.txt", "https://typefully.com/index.md", "https://typefully.com/docs/api.md", "https://typefully.com/changelog/all-new-api-zapier-integration-mcp-and-126", "https://support.typefully.com/en/articles/13128440-typefully-mcp-server", "https://claude.com/connectors/typefully", "https://opentweet.io/blog/typefully-pricing-2026", "https://support.typefully.com/en/articles/8717640-connect-multiple-accounts", "https://socialk.it/en/vs/typefully"],
    checked: "2026-12-03",
  },
  {
    key: "feedhive",
    name: "FeedHive",
    website: "https://www.feedhive.com",
    summary: "FeedHive is an AI-assisted social media scheduler with post recycling, conditional posting, a visual automation builder and a social inbox. It targets creators, founders and agencies and is known for its agent tooling (REST API, MCP, CLI, webhooks).",
    pricing: {
      free_plan: false,
      trial: "7-day free trial",
      billing_unit: "flat",
      plans: [
        {
          name: "Creator",
          price: 19,
          period: "month",
          unit: "flat",
          note: "4 accounts; $15 annual",
        },
        {
          name: "Brand",
          price: 29,
          period: "month",
          unit: "flat",
          note: "10 accounts, 5 workspaces; $22 annual",
        },
        {
          name: "Business",
          price: 99,
          period: "month",
          unit: "flat",
          note: "100 accounts; $69 annual",
        },
        {
          name: "Agency",
          price: 299,
          period: "month",
          unit: "flat",
          note: "500 accounts, white label; $239 annual",
        },
      ],
      starting_price: "$19 per month (Creator, 4 accounts); site shows EUR in some regions",
      source: "https://www.feedhive.com/pricing",
      price_at: {
        "1": {
          price: 15,
          plan: "Creator",
          note: "Billed yearly; 4 accounts; monthly price not shown",
        },
        "10": {
          price: 22,
          plan: "Brand",
          note: "Billed yearly; 10 accounts",
        },
        "50": {
          price: 69,
          plan: "Business",
          note: "Billed yearly; 100 accounts",
        },
        "100": {
          price: 69,
          plan: "Business",
          note: "Billed yearly; 100 accounts",
        },
      },
      price_currency: "EUR",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile", "Discord"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "yes",
        note: "Thread Builder",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Workspaces",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
        note: "Bulk scheduling listed; CSV not confirmed",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Approval flows",
      },
      team_members: {
        v: "yes",
        note: "Brand plan and up",
      },
      social_inbox: {
        v: "yes",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Recycle posts",
      },
      auto_repost: {
        v: "yes",
        note: "Post Conditions trigger on performance",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "no",
      },
      conversion_tracking: {
        v: "no",
      },
      outlier_research: {
        v: "no",
      },
      ai_content_breakdowns: {
        v: "no",
      },
      ai_writing: {
        v: "yes",
        note: "AI credits per plan",
      },
      public_api: {
        v: "yes",
        note: "api.feedhive.com",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.feedhive.com",
      },
      agent_oauth: {
        v: "yes",
        note: "Sign in with FeedHive for MCP",
      },
      api_keys: {
        v: "yes",
        note: "Account or workspace keys",
      },
      claude_connector: {
        v: "yes",
        note: "Per FeedHive docs",
      },
      chatgpt_app: {
        v: "unknown",
        note: "ChatGPT listed as agent target",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "partial",
        note: "OpenClaw and Claude Code setup pages",
      },
      cli: {
        v: "yes",
        note: "npx @feedhive/cli",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "yes",
      },
      n8n: {
        v: "yes",
      },
      webhooks: {
        v: "yes",
        note: "Published, scheduled, failed, comment events",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Creators and small agencies who want recycling and conditional reposting with full API, CLI and MCP access for agents.",
    sources: ["https://www.feedhive.com/", "https://www.feedhive.com/pricing", "https://www.feedhive.com/integrations", "https://docs.feedhive.com/rest-api/introduction", "https://docs.feedhive.com/mcp", "https://docs.feedhive.com/cli", "https://docs.feedhive.com/webhooks/introduction", "https://docs.feedhive.com/automation-integrations/zapier", "https://www.feedhive.com/llms.txt", "https://socialrails.com/blog/feedhive-pricing"],
    checked: "2026-12-03",
  },
  {
    key: "pallyy",
    name: "Pallyy",
    website: "https://pallyy.com",
    summary: "Pallyy is a hosted social media scheduling and management platform with a calendar, inbox, analytics and client reports. It is aimed at agencies, brands and creators and is known for low flat pricing per brand (social set).",
    pricing: {
      free_plan: true,
      trial: "14-day free trial on paid plans (card required, not charged)",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "1 social set, 15 posts/month, images only",
        },
        {
          name: "Pro",
          price: 25,
          period: "month",
          unit: "flat",
          note: "1 social set, 1 user; +$10 per extra set",
        },
        {
          name: "Agency",
          price: 99,
          period: "month",
          unit: "flat",
          note: "10 social sets, 3 users; +$10 per extra set/user",
        },
        {
          name: "Scale",
          price: 199,
          period: "month",
          unit: "flat",
          note: "30 social sets, 10 users",
        },
      ],
      starting_price: "$25 per month for one social set",
      source: "https://pallyy.com/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "1 set, up to 11 accounts; 15 posts/month",
        },
        "10": {
          price: 0,
          plan: "Free",
          note: "1 set holds up to 11 accounts; 15 posts/month",
        },
        "50": {
          price: 65,
          plan: "Pro",
          note: "5 sets of 11: $25 + 4 extra sets × $10",
        },
        "100": {
          price: 99,
          plan: "Agency",
          note: "10 sets of up to 11 accounts each",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Instagram first comment help article",
      },
      x_threads: {
        v: "unknown",
        note: "X page mentions 25,000-char posts only",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "Cover image on YouTube Shorts",
      },
      account_groups: {
        v: "yes",
        note: "Social sets per brand/client",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
        note: "Paid plans",
      },
      approvals: {
        v: "yes",
        note: "Pro and above",
      },
      team_members: {
        v: "yes",
        note: "Agency and Scale",
      },
      social_inbox: {
        v: "yes",
        note: "Paid plans",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Repeat posts and queue scheduling",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
        note: "Instagram competitor tracking only",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI captions, paid plans",
      },
      public_api: {
        v: "yes",
        note: "REST at app.pallyy.com/api/v1",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "app.pallyy.com/mcp, 14-17 tools",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth 2.1 server run by Pallyy",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "yes",
      },
      chatgpt_app: {
        v: "yes",
        note: "ChatGPT plugin",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "yes",
        note: ".md twins of docs pages",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "unknown",
        note: "No listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
        note: "Hosted SaaS",
      },
      self_hosted: {
        v: "no",
        note: "Hosted SaaS",
      },
    },
    best_for: "Small agencies and brands that want an affordable all-in-one scheduler with inbox, approvals and client reports.",
    sources: ["https://pallyy.com/pricing", "https://pallyy.com/integrations", "https://pallyy.com/features.md", "https://pallyy.com/llms.txt", "https://pallyy.com/docs/api", "https://pallyy.com/docs/api/mcp/claude", "https://pallyy.com/integrations/twitter", "https://pallyy.com/help/video-cover-images"],
    checked: "2026-12-03",
  },
  {
    key: "mixpost",
    name: "Mixpost",
    website: "https://mixpost.app",
    summary: "Mixpost is a Laravel-based social media scheduler offered as a free open-source Lite edition, paid self-hosted Pro/Enterprise licences and a hosted Cloud. It is aimed at individuals, teams and agencies that want to own their data or run a white-label SaaS.",
    pricing: {
      free_plan: true,
      trial: "7-day free trial on Cloud plans (card required)",
      billing_unit: "flat",
      plans: [
        {
          name: "Lite (self-hosted)",
          price: 0,
          unit: "flat",
          note: "Open source; Facebook Pages, Mastodon, X only",
        },
        {
          name: "Pro (self-hosted)",
          price: 299,
          unit: "flat",
          note: "1 year updates; all platforms",
        },
        {
          name: "Enterprise (self-hosted)",
          price: 1199,
          unit: "flat",
          note: "White label, subscriptions, billing",
        },
        {
          name: "Cloud Spark",
          price: 29,
          period: "month",
          unit: "flat",
          note: "1 user, 11 channels; $249/yr",
        },
        {
          name: "Cloud Momentum",
          price: 49,
          period: "month",
          unit: "flat",
          note: "24 channels; adds MCP, API, webhooks",
        },
        {
          name: "Cloud Business",
          price: 79,
          period: "month",
          unit: "flat",
          note: "5 users, 48 channels, approvals",
        },
        {
          name: "Cloud Agency",
          price: 149,
          period: "month",
          unit: "flat",
          note: "Unlimited users, 180 channels",
        },
      ],
      starting_price: "$29 per month (Cloud) or $299 one-time self-hosted Pro",
      source: "https://mixpost.app/pricing",
      price_at: {
        "1": {
          price: 29,
          plan: "Cloud Spark",
          note: "11 channels, 1 user",
        },
        "10": {
          price: 29,
          plan: "Cloud Spark",
          note: "11 channels, 1 user",
        },
        "50": {
          price: 149,
          plan: "Cloud Agency",
          note: "180 channels; self-hosted Pro $299 one-time, unlimited",
        },
        "100": {
          price: 149,
          plan: "Cloud Agency",
          note: "180 channels; self-hosted Pro $299 one-time, unlimited",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Mastodon", "Pixelfed", "Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Post versions per account",
      },
      first_comment: {
        v: "yes",
        note: "Pro/Enterprise",
      },
      x_threads: {
        v: "yes",
        note: "X, Mastodon, Bluesky; Pro/Enterprise",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Workspaces; Pro/Enterprise",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Pro/Enterprise, Cloud Business+",
      },
      team_members: {
        v: "yes",
      },
      social_inbox: {
        v: "partial",
        note: "Mentions endpoint; no unified inbox stated",
      },
      evergreen_recycling: {
        v: "unknown",
        note: "Queue and post templates only",
      },
      auto_repost: {
        v: "partial",
        note: "Conditional follow-up comments on high performers",
      },
      post_analytics: {
        v: "yes",
        note: "Advanced on Pro/Enterprise",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assistant; Pro/Enterprise/Cloud",
      },
      public_api: {
        v: "yes",
        note: "Pro/Enterprise, Cloud Momentum+",
      },
      openapi_spec: {
        v: "yes",
        note: "Downloadable YAML",
      },
      mcp_server: {
        v: "yes",
        note: "Streamable HTTP; Pro v7/Enterprise v8",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth on by default",
      },
      api_keys: {
        v: "yes",
        note: "Personal keys",
      },
      claude_connector: {
        v: "unknown",
        note: "Custom connector documented",
      },
      chatgpt_app: {
        v: "partial",
        note: "Custom MCP connector only",
      },
      llms_txt: {
        v: "no",
        note: "404",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "yes",
      },
      zapier: {
        v: "unknown",
        note: "No listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "yes",
      },
      webhooks: {
        v: "yes",
        note: "Pro/Enterprise, Cloud Momentum+",
      },
      open_source: {
        v: "yes",
        note: "Lite edition, MIT",
      },
      self_hosted: {
        v: "yes",
      },
    },
    best_for: "Teams and agencies that want a self-hosted, one-time-licence scheduler, or developers building a white-label SaaS on it.",
    sources: ["https://mixpost.app/pricing", "https://mixpost.app/features", "https://mixpost.app/self-hosted", "https://github.com/inovector/mixpost", "https://docs.mixpost.app/", "https://docs.mixpost.app/api/", "https://docs.mixpost.app/mcp/"],
    checked: "2026-12-03",
  },
  {
    key: "blotato",
    name: "Blotato",
    website: "https://www.blotato.com",
    summary: "Blotato is a hosted social publishing platform with AI content and video tools, a REST API and a hosted MCP server. It targets solo creators, small businesses and small agencies, and is known for its n8n/Make nodes and AI-agent publishing.",
    pricing: {
      free_plan: false,
      trial: "7-day trial, card required, charged at end; excludes API/MCP",
      billing_unit: "flat",
      plans: [
        {
          name: "Solo",
          price: 29,
          period: "month",
          unit: "flat",
          note: "5 accounts; +$5 per extra account",
        },
        {
          name: "Team",
          price: 97,
          period: "month",
          unit: "flat",
          note: "50 accounts; +$3 per extra account",
        },
        {
          name: "Agency",
          price: 197,
          period: "month",
          unit: "flat",
          note: "100 accounts; +$2 per extra account",
        },
      ],
      starting_price: "$29 per month for 5 accounts",
      source: "https://www.blotato.com/pricing",
      price_at: {
        "1": {
          price: 29,
          plan: "Solo",
          note: "5 accounts included",
        },
        "10": {
          price: 54,
          plan: "Solo",
          note: "$29 + 5 extra × $5",
        },
        "50": {
          price: 97,
          plan: "Team",
          note: "50 accounts included",
        },
        "100": {
          price: 197,
          plan: "Agency",
          note: "100 accounts included",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Slack", "Discord", "Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "Set time or next free slot",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "unknown",
        note: "API posts per account",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Instagram",
      },
      x_threads: {
        v: "yes",
        note: "additionalPosts; also Threads, Bluesky",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "thumbnailUrl; verified channel",
      },
      account_groups: {
        v: "partial",
        note: "Client invite links on Team/Agency",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
        note: "Upload endpoints only",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "partial",
        note: "Client invite links on Team/Agency",
      },
      social_inbox: {
        v: "yes",
        note: "Instagram and Facebook only",
      },
      evergreen_recycling: {
        v: "unknown",
        note: "Recurring weekly slots only",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "8 platforms",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "Plus AI video and images",
      },
      public_api: {
        v: "yes",
        note: "backend.blotato.com/v2; paid plans",
      },
      openapi_spec: {
        v: "yes",
        note: "backend.blotato.com/openapi.json",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.blotato.com/mcp",
      },
      agent_oauth: {
        v: "yes",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "yes",
      },
      chatgpt_app: {
        v: "yes",
        note: "ChatGPT plugin",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "yes",
        note: "help.blotato.com .md pages",
      },
      agent_skill: {
        v: "yes",
        note: "7 Claude skills; ContentSkills pack",
      },
      cli: {
        v: "no",
        note: "Setup via third-party CLI agents only",
      },
      zapier: {
        v: "no",
        note: "No native app; Webhooks by Zapier",
      },
      make: {
        v: "yes",
        note: "Official module",
      },
      n8n: {
        v: "yes",
        note: "Official node",
      },
      webhooks: {
        v: "unknown",
        note: "Polling documented",
      },
      open_source: {
        v: "partial",
        note: "AGPL skill pack only",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Creators and automation builders who publish through n8n, Make or AI agents and want AI image/video generation bundled in.",
    sources: ["https://www.blotato.com/pricing", "https://www.blotato.com/", "https://www.blotato.com/llms.txt", "https://help.blotato.com/api/getting-started", "https://help.blotato.com/rest-api-reference/openapi-reference", "https://www.blotato.com/blog/zapier-social-media-automation", "https://help.blotato.com/api/publish-post/get-post"],
    checked: "2026-12-03",
  },
  {
    key: "ayrshare",
    name: "Ayrshare",
    website: "https://www.ayrshare.com",
    summary: "Ayrshare is an API-first social media posting, analytics and messaging platform for developers and SaaS products. It is known for broad network coverage, multi-user profiles for building social features into other apps, and an official MCP action server.",
    pricing: {
      free_plan: false,
      trial: "28-day trial on Launch plan only",
      billing_unit: "per user",
      plans: [
        {
          name: "Premium",
          price: 149,
          period: "month",
          unit: "per user",
          note: "1 profile, up to 14 accounts, single user",
        },
        {
          name: "Launch",
          price: 299,
          period: "month",
          unit: "flat",
          note: "10 profiles, webhooks, advanced analytics",
        },
        {
          name: "Business",
          price: 599,
          period: "month",
          unit: "flat",
          note: "30 profiles; $499/mo annual; +$8.99/profile",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom, from 300 profiles",
        },
      ],
      starting_price: "$149 per month for one profile",
      source: "https://www.ayrshare.com/pricing/",
      price_at: {
        "1": {
          price: 149,
          plan: "Premium",
          note: "1 profile, up to 14 accounts, single user",
        },
        "10": {
          price: 149,
          plan: "Premium",
          note: "1 profile holds up to 14 accounts, one per network",
        },
        "50": {
          price: 299,
          plan: "Launch",
          note: "4 profiles of 14; Launch allows 10 profiles",
        },
        "100": {
          price: 299,
          plan: "Launch",
          note: "8 profiles of 14; Launch allows 10 profiles",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Reddit", "Snapchat", "Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "scheduleDate, autoSchedule",
      },
      content_calendar: {
        v: "unknown",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Per-network options objects",
      },
      first_comment: {
        v: "yes",
        note: "firstComment",
      },
      x_threads: {
        v: "yes",
        note: "thread, threadNumber",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "thumbNail; verified channel",
      },
      account_groups: {
        v: "yes",
        note: "User profiles, Launch+",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
        note: "Media upload API",
      },
      approvals: {
        v: "yes",
        note: "requiresApproval",
      },
      team_members: {
        v: "yes",
        note: "Unlimited users Launch+",
      },
      social_inbox: {
        v: "partial",
        note: "Comments and messages APIs",
      },
      evergreen_recycling: {
        v: "partial",
        note: "autoRepost at intervals",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "shortenLinks; Max Pack add-on",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "unknown",
      },
      public_api: {
        v: "yes",
        note: "Core product",
      },
      openapi_spec: {
        v: "unknown",
        note: "None found",
      },
      mcp_server: {
        v: "yes",
        note: "api.ayrshare.com/mcp, 27-35 tools",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "yes",
        note: "Bearer API key",
      },
      claude_connector: {
        v: "unknown",
        note: "Claude Code plugin exists",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "yes",
        note: ".md twins of docs",
      },
      agent_skill: {
        v: "yes",
        note: "Claude Code plugin with skills",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "unknown",
        note: "No official listing found",
      },
      make: {
        v: "yes",
      },
      n8n: {
        v: "yes",
      },
      webhooks: {
        v: "yes",
        note: "Launch+",
      },
      open_source: {
        v: "no",
        note: "Hosted API",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Developers and SaaS products embedding social posting for many end users through an API.",
    sources: ["https://www.ayrshare.com/pricing/", "https://www.ayrshare.com/docs/apis/post/social-networks/overview", "https://www.ayrshare.com/docs/apis/post/post", "https://www.ayrshare.com/docs/apis/post/social-networks/youtube", "https://www.ayrshare.com/docs/apis/post/social-networks/x-twitter", "https://www.ayrshare.com/integrations.md", "https://www.ayrshare.com/docs/additional/mcp-action-server", "https://www.ayrshare.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "post-bridge",
    name: "Post Bridge",
    website: "https://www.post-bridge.com",
    summary: "Post Bridge is a social media scheduler for solo founders and small operators with unlimited posts, an API, CLI and MCP server. It is known for flat pricing per connected account and one-click Claude and ChatGPT connectors.",
    pricing: {
      free_plan: true,
      trial: "7-day free trial",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "5 posts/month per FAQ",
        },
        {
          name: "Marketer",
          price: 39,
          period: "month",
          unit: "flat",
          note: "15 accounts; yearly gives 2 months free",
        },
        {
          name: "Operator",
          price: 99,
          period: "month",
          unit: "flat",
          note: "99 accounts, +$1 per extra; team members",
        },
      ],
      starting_price: "$39 per month for 15 accounts",
      source: "https://www.post-bridge.com/pricing",
      price_at: {
        "1": {
          price: 39,
          plan: "Marketer",
          note: "15 accounts; free plan account limit not stated",
        },
        "10": {
          price: 39,
          plan: "Marketer",
          note: "15 accounts included",
        },
        "50": {
          price: 99,
          plan: "Operator",
          note: "99 accounts included",
        },
        "100": {
          price: 100,
          plan: "Operator",
          note: "$99 for 99 + 1 extra × $1",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
      },
      first_comment: {
        v: "yes",
        note: "X only",
      },
      x_threads: {
        v: "no",
        note: "Listed as unsupported",
      },
      youtube_thumbnails: {
        v: "yes",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "partial",
        note: "Bulk video scheduling; CSV not stated",
      },
      media_library: {
        v: "partial",
        note: "Media list/upload via API and MCP",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "Operator plan",
      },
      social_inbox: {
        v: "no",
        note: "Not covered per llms.txt",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "TikTok, YouTube, Instagram, Facebook; beta",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "unknown",
        note: "Content studio; AI not stated",
      },
      public_api: {
        v: "yes",
        note: "api.post-bridge.com, all plans",
      },
      openapi_spec: {
        v: "unknown",
        note: "Scalar reference; spec not confirmed",
      },
      mcp_server: {
        v: "yes",
        note: "16 tools",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth 2.0",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "yes",
      },
      chatgpt_app: {
        v: "yes",
        note: "ChatGPT plugin directory",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "yes",
        note: "OpenClaw and agent-mode skills",
      },
      cli: {
        v: "yes",
        note: "npx postbridge-cli",
      },
      zapier: {
        v: "unknown",
        note: "No listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
        note: "Hosted SaaS",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Solo founders who want cheap unlimited cross-posting plus an MCP/CLI path for AI agents.",
    sources: ["https://www.post-bridge.com/pricing", "https://www.post-bridge.com/", "https://www.post-bridge.com/llms.txt", "https://post-bridge.com/llms-full.txt", "https://post-bridge.com/mcp/docs"],
    checked: "2026-12-03",
  },
  {
    key: "upload-post",
    name: "Upload-Post",
    website: "https://upload-post.com",
    summary: "Upload-Post is a unified social media publishing API covering 22 platforms, with an open-source MCP server, white-label connect pages and no-code integrations. It is aimed at developers, SaaS platforms and agencies that need to post on behalf of many profiles.",
    pricing: {
      free_plan: true,
      trial: null,
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "10 uploads/month, 2 profiles, no TikTok",
        },
        {
          name: "Basic",
          price: 24,
          period: "month",
          unit: "flat",
          note: "5 profiles, 1 seat; $16/mo annual",
        },
        {
          name: "Professional",
          price: 50,
          period: "month",
          unit: "flat",
          note: "25 profiles, 2 seats, white-label; $33/mo annual",
        },
        {
          name: "Advanced",
          price: 147,
          period: "month",
          unit: "flat",
          note: "75 profiles, 5 seats; $118/mo annual",
        },
        {
          name: "Business",
          price: 438,
          period: "month",
          unit: "flat",
          note: "225 profiles, 10 seats; $350/mo annual",
        },
      ],
      starting_price: "$24 per month for 5 profiles",
      source: "https://upload-post.com/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "2 profiles, 10 uploads/month, no TikTok",
        },
        "10": {
          price: 0,
          plan: "Free",
          note: "1 profile, one account per platform (22); no TikTok",
        },
        "50": {
          price: 24,
          plan: "Basic",
          note: "3 profiles of 22 platforms; Basic allows 5",
        },
        "100": {
          price: 24,
          plan: "Basic",
          note: "5 profiles of 22 platforms; Basic allows 5",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Reddit", "Google Business Profile", "Discord", "Slack", "Mastodon", "Nostr", "Lemmy", "Dev.to", "Hashnode", "WordPress", "Whop", "Listmonk"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "scheduled_date or queue slots",
      },
      content_calendar: {
        v: "unknown",
      },
      cross_posting: {
        v: "yes",
        note: "One request, many platforms",
      },
      per_channel_captions: {
        v: "yes",
        note: "Per-platform parameters",
      },
      first_comment: {
        v: "yes",
        note: "LinkedIn, Bluesky",
      },
      x_threads: {
        v: "yes",
        note: "Auto-threads on X and Bluesky",
      },
      youtube_thumbnails: {
        v: "yes",
      },
      account_groups: {
        v: "yes",
        note: "User profiles",
      },
      drafts: {
        v: "partial",
        note: "TikTok and Bluesky drafts only",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "Seats by plan",
      },
      social_inbox: {
        v: "yes",
        note: "Comments and DMs via API/MCP",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
        note: "AI Shorts analyses credits only",
      },
      ai_writing: {
        v: "unknown",
      },
      public_api: {
        v: "yes",
        note: "Core product",
      },
      openapi_spec: {
        v: "yes",
        note: "docs.upload-post.com/openapi.json",
      },
      mcp_server: {
        v: "yes",
        note: "70+ tools, hosted and local",
      },
      agent_oauth: {
        v: "yes",
      },
      api_keys: {
        v: "yes",
        note: "Authorization: Apikey",
      },
      claude_connector: {
        v: "unknown",
        note: "Claude Code plugin page exists",
      },
      chatgpt_app: {
        v: "unknown",
        note: "Listed as MCP client",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "yes",
        note: ".well-known/agent-skills catalog",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "yes",
      },
      n8n: {
        v: "yes",
        note: "Official node",
      },
      webhooks: {
        v: "yes",
      },
      open_source: {
        v: "partial",
        note: "MCP server MIT",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Developers and resellers who need the widest platform coverage behind one API with white-label connect pages.",
    sources: ["https://upload-post.com/pricing", "https://upload-post.com/", "https://upload-post.com/llms-full.txt", "https://docs.upload-post.com/", "https://upload-post.com/zapier-integration-guide"],
    checked: "2026-12-03",
  },
  {
    key: "zernio",
    name: "Zernio",
    website: "https://zernio.com",
    summary: "Zernio (formerly Late) is marketing infrastructure for software products and AI agents: one API key for social posting, inbox, messaging, ads and conversion tracking. It is known for usage-based per-account pricing with no feature gates and a hosted MCP server.",
    pricing: {
      free_plan: true,
      trial: null,
      billing_unit: "per channel",
      plans: [
        {
          name: "Accounts 1-2",
          price: 0,
          period: "month",
          unit: "per channel",
          note: "No card required",
        },
        {
          name: "Accounts 3-10",
          price: 6,
          period: "month",
          unit: "per channel",
          note: "Graduated, metered daily",
        },
        {
          name: "Accounts 11-100",
          price: 3,
          period: "month",
          unit: "per channel",
        },
        {
          name: "Accounts 101+",
          price: 1,
          period: "month",
          unit: "per channel",
          note: "Enterprise from 2,000 accounts",
        },
      ],
      starting_price: "$6 per connected account per month after 2 free accounts",
      source: "https://zernio.com/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Pay per account",
          note: "First 2 accounts free, all features",
        },
        "10": {
          price: 48,
          plan: "Pay per account",
          note: "2 free + 8 × $6",
        },
        "50": {
          price: 168,
          plan: "Pay per account",
          note: "$48 + 40 × $3, graduated",
        },
        "100": {
          price: 318,
          plan: "Pay per account",
          note: "$48 + 90 × $3, graduated",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "unknown",
      other: ["Google Business Profile", "Reddit (temporarily unavailable)", "Snapchat (closed beta)"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "Set time or queue slots",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Per-platform overrides",
      },
      first_comment: {
        v: "yes",
      },
      x_threads: {
        v: "yes",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Profiles per customer",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "yes",
        note: "Changelog: 500 posts via CSV",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "Workspaces",
      },
      social_inbox: {
        v: "yes",
        note: "DMs, comments, messaging",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "Tracking links",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "yes",
        note: "Conversions API, events, tracking links",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "unknown",
      },
      public_api: {
        v: "yes",
        note: "8 SDKs",
      },
      openapi_spec: {
        v: "yes",
        note: "zernio.com/openapi.json",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.zernio.com/mcp",
      },
      agent_oauth: {
        v: "yes",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "yes",
        note: "Markdown page variants",
      },
      agent_skill: {
        v: "yes",
        note: "OpenClaw skill; Claude Code plugin",
      },
      cli: {
        v: "yes",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "yes",
      },
      n8n: {
        v: "yes",
        note: "Verified node",
      },
      webhooks: {
        v: "yes",
      },
      open_source: {
        v: "partial",
        note: "Plugin and agent configs only",
      },
      self_hosted: {
        v: "unknown",
      },
    },
    best_for: "Products and AI agents that need API-first posting, inbox and conversion tracking on their customers' behalf with usage-based pricing.",
    sources: ["https://zernio.com/pricing", "https://zernio.com/", "https://docs.zernio.com/llms.txt", "https://docs.zernio.com/platforms", "https://docs.zernio.com/resources/mcp", "https://docs.zernio.com/resources/integrations/zapier", "https://zernio.com/changelog/bulk-upload-500-social-media-posts-with-csv"],
    checked: "2026-12-03",
  },
  {
    key: "nuelink",
    name: "Nuelink",
    website: "https://nuelink.com",
    summary: "Nuelink is an automation-first social media scheduler that turns products, blog posts, podcasts and reviews into social posts across 12 platforms. It is aimed at e-commerce brands, creators, small businesses and agencies, and includes an API, MCP server and CLI on every plan.",
    pricing: {
      free_plan: false,
      trial: "7-day free trial; 30-day money-back guarantee",
      billing_unit: "flat",
      plans: [
        {
          name: "Standard",
          price: 24,
          period: "month",
          unit: "flat",
          note: "10 channels, 1 brand; $144 first year annual",
        },
        {
          name: "Premium",
          price: 54,
          period: "month",
          unit: "flat",
          note: "30 channels, 3 brands, 3 members",
        },
        {
          name: "Business",
          price: 84,
          period: "month",
          unit: "flat",
          note: "60 channels, 6 brands",
        },
        {
          name: "Agency",
          price: 120,
          period: "month",
          unit: "flat",
          note: "100 channels, 10 brands, branded reports",
        },
        {
          name: "Agency-Plus",
          price: 300,
          period: "month",
          unit: "flat",
          note: "300 channels, 30 brands",
        },
      ],
      starting_price: "$24 per month for 10 channels",
      source: "https://nuelink.com/pricing",
      price_at: {
        "1": {
          price: 24,
          plan: "Standard",
          note: "10 channels, 1 brand",
        },
        "10": {
          price: 24,
          plan: "Standard",
          note: "10 channels, 1 brand",
        },
        "50": {
          price: 84,
          plan: "Business",
          note: "60 channels",
        },
        "100": {
          price: 120,
          plan: "Agency",
          note: "100 channels",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Mastodon", "Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
      },
      first_comment: {
        v: "yes",
      },
      x_threads: {
        v: "yes",
        note: "autoThreadText splits long text",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Brands",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "CSV, Google Sheets",
      },
      media_library: {
        v: "yes",
        note: "Search and reuse media via MCP",
      },
      approvals: {
        v: "no",
        note: "Listed as coming soon, Premium+",
      },
      team_members: {
        v: "yes",
        note: "Premium and above",
      },
      social_inbox: {
        v: "yes",
        note: "Comment management",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Collections with evergreen recycling",
      },
      auto_repost: {
        v: "unknown",
        note: "Auto Repost automation, undescribed",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "Link shortener",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "Nue AI, credits by plan",
      },
      public_api: {
        v: "yes",
        note: "All plans, 24 operations",
      },
      openapi_spec: {
        v: "yes",
        note: "openapi-v1.6.0.yaml",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.nuelink.com/mcp, 24 tools",
      },
      agent_oauth: {
        v: "yes",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "yes",
      },
      chatgpt_app: {
        v: "partial",
        note: "Nuelink plugin mentioned, directory unconfirmed",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "yes",
        note: "npx skills add Nuelink/nuelink-agent",
      },
      cli: {
        v: "yes",
        note: "@nuelink/nuelink-cli",
      },
      zapier: {
        v: "yes",
        note: "Also Zapier MCP",
      },
      make: {
        v: "yes",
      },
      n8n: {
        v: "yes",
      },
      webhooks: {
        v: "no",
        note: "Not in public operation set",
      },
      open_source: {
        v: "no",
        note: "Hosted SaaS",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "E-commerce stores, bloggers and podcasters who want new products and content auto-posted across many channels.",
    sources: ["https://nuelink.com/pricing", "https://nuelink.com/features", "https://nuelink.com/llms.txt", "https://nuelink.com/agents", "https://nuelink.com/features/scheduling", "https://nuelink.com/features/automations", "https://nuelink.com/integrations", "https://docs.nuelink.com/", "https://zapier.com/mcp/nuelink"],
    checked: "2026-12-03",
  },
  {
    key: "contentstudio",
    name: "ContentStudio",
    website: "https://contentstudio.io",
    summary: "ContentStudio is an AI-assisted social media management platform covering publishing, approvals, a social inbox and analytics across twelve networks. It is aimed at agencies, brands and teams, and is known for workspaces per client plus a developer API, MCP server and CLI.",
    pricing: {
      free_plan: false,
      trial: "Free trial; length not stated on pricing page (API plan: 7 days)",
      billing_unit: "flat",
      plans: [
        {
          name: "Standard",
          price: 19,
          period: "month",
          unit: "flat",
          note: "Promotional; regular $29; 5 accounts, 1 user",
        },
        {
          name: "Advanced",
          price: 42,
          period: "month",
          unit: "flat",
          note: "Promotional; regular $69; 10 accounts, 2 users",
        },
        {
          name: "Agency Unlimited",
          price: 69,
          period: "month",
          unit: "flat",
          note: "Promotional; regular $139; unlimited users",
        },
        {
          name: "API plan",
          price: 9,
          period: "month",
          unit: "flat",
          note: "Promotional; regular $19; API page shows $15",
        },
      ],
      starting_price: "$19 per month (Standard, promotional; regular $29)",
      source: "https://contentstudio.io/pricing",
      price_at: {
        "1": {
          price: 29,
          plan: "Standard",
          note: "5 accounts; $19/mo billed yearly",
        },
        "10": {
          price: 69,
          plan: "Advanced",
          note: "10 accounts; $42/mo billed yearly",
        },
        "50": {
          price: null,
          plan: null,
          note: "Agency Unlimited lists 25 accounts; extra account price not listed",
        },
        "100": {
          price: null,
          plan: null,
          note: "Agency Unlimited lists 25 accounts; extra account price not listed",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Google Business Profile", "Tumblr"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "Calendar, list, feed and grid views",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Tailor per network with live previews",
      },
      first_comment: {
        v: "yes",
        note: "Auto first comment on all plans",
      },
      x_threads: {
        v: "unknown",
        note: "Only a blog guide found",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "Custom thumbnails on scheduled posts",
      },
      account_groups: {
        v: "yes",
        note: "Workspaces per brand or client",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "yes",
        note: "Advanced and Agency plans",
      },
      media_library: {
        v: "yes",
        note: "10-25 GB storage by plan",
      },
      approvals: {
        v: "yes",
        note: "Advanced and Agency plans",
      },
      team_members: {
        v: "yes",
        note: "1 / 2 / unlimited users by plan",
      },
      social_inbox: {
        v: "yes",
        note: "Advanced and Agency plans",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Recurring posts; evergreen campaigns Advanced+",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "partial",
        note: "Via Bitly and Replug integrations",
      },
      revenue_attribution: {
        v: "no",
        note: "Not listed",
      },
      conversion_tracking: {
        v: "no",
        note: "Not listed",
      },
      outlier_research: {
        v: "no",
        note: "Not listed",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "yes",
        note: "Text, image and video credits by plan",
      },
      public_api: {
        v: "yes",
        note: "REST v1; 3,000 requests/month on API plan",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "Hosted at mcp.contentstudio.io/mcp; npm package too",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth in Claude; API key elsewhere",
      },
      api_keys: {
        v: "yes",
        note: "X-API-Key header",
      },
      claude_connector: {
        v: "unknown",
        note: "Docs describe adding a custom connector",
      },
      chatgpt_app: {
        v: "yes",
        note: "Installed as a ContentStudio plugin in ChatGPT",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "yes",
        note: "Skills for Claude Code and OpenClaw",
      },
      cli: {
        v: "yes",
        note: "contentstudio-cli on npm, MIT-0",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "yes",
      },
      n8n: {
        v: "yes",
      },
      webhooks: {
        v: "yes",
        note: "HMAC-signed; count toward API quota",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies and teams that want client workspaces, approvals and a social inbox with a full developer API and MCP server.",
    sources: ["https://contentstudio.io/pricing", "https://contentstudio.io/integrations", "https://contentstudio.io/social-media-api", "https://contentstudio.io/llms.txt", "https://docs.contentstudio.io/article/1172-contentstudio-mcp-server", "https://api-prod.contentstudio.io/guide", "https://docs.contentstudio.io/articles/public-webhooks-in-contentstudio-7712cb06"],
    checked: "2026-12-03",
  },
  {
    key: "tailwind",
    name: "Tailwind",
    website: "https://www.tailwindapp.com",
    summary: "Tailwind is a Pinterest-first marketing platform for small businesses, with Pin scheduling, Pinterest SEO keyword tools and Pin engagement boosts. It is known for SmartSchedule timing and its Ghostwriter AI for Pin titles and descriptions.",
    pricing: {
      free_plan: true,
      trial: null,
      billing_unit: "per channel",
      plans: [
        {
          name: "Pin Scheduling & Creation",
          price: 29.99,
          period: "month",
          unit: "per Pinterest account",
          note: "$17.99 billed annually; 300 credits/month",
        },
        {
          name: "Pinterest SEO",
          price: 14.99,
          period: "month",
          unit: "per Pinterest account",
          note: "$11.99 billed annually",
        },
        {
          name: "Pinterest Engagement",
          price: 14.99,
          period: "month",
          unit: "per Pinterest account",
          note: "$11.99 billed annually",
        },
        {
          name: "Bundle",
          price: 29.98,
          period: "month",
          unit: "per Pinterest account",
          note: "Only annual price shown",
        },
      ],
      starting_price: "$14.99 per Pinterest account per month (scheduling plan from $29.99)",
      source: "https://www.tailwindapp.com/pricing",
      price_at: {
        "1": {
          price: 29.99,
          plan: "Pin Scheduling & Creation",
          note: "Per Pinterest account; Pinterest only",
        },
        "10": {
          price: 299.9,
          plan: "Pin Scheduling & Creation",
          note: "10 × $29.99 per Pinterest account",
        },
        "50": {
          price: 1499.5,
          plan: "Pin Scheduling & Creation",
          note: "50 × $29.99 per Pinterest account",
        },
        "100": {
          price: 2999,
          plan: "Pin Scheduling & Creation",
          note: "100 × $29.99 per Pinterest account",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "no",
      tiktok: "no",
      instagram: "unknown",
      facebook: "unknown",
      x: "no",
      linkedin: "no",
      threads: "no",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "no",
        note: "Pinterest only on current site",
      },
      per_channel_captions: {
        v: "no",
        note: "Pinterest only on current site",
      },
      first_comment: {
        v: "no",
        note: "Not listed",
      },
      x_threads: {
        v: "no",
      },
      youtube_thumbnails: {
        v: "no",
      },
      account_groups: {
        v: "unknown",
        note: "Multiple account management mentioned",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "partial",
        note: "Bulk upload; CSV not stated",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "Invite collaborators",
      },
      social_inbox: {
        v: "no",
        note: "Not listed",
      },
      evergreen_recycling: {
        v: "unknown",
        note: "SmartLoop not on current site",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "no",
        note: "Not listed",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "yes",
        note: "Ghostwriter for Pin copy",
      },
      public_api: {
        v: "unknown",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.tailwind.ai; Pinterest posts only",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "3 triggers, 12 actions incl. Schedule Pin",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small businesses and bloggers whose social strategy is centred on Pinterest.",
    sources: ["https://www.tailwindapp.com/pricing", "https://www.tailwindapp.com/features", "https://www.tailwindapp.com/llms.txt", "https://zapier.com/apps/tailwind/integrations"],
    checked: "2026-12-03",
  },
  {
    key: "taplio",
    name: "Taplio",
    website: "https://taplio.com",
    summary: "Taplio is a LinkedIn-only growth tool combining AI post writing, scheduling, analytics, engagement feeds and lead outreach. It is aimed at creators, founders and ghostwriters, and is known for its viral-post inspiration feed and hosted MCP server.",
    pricing: {
      free_plan: false,
      trial: "7-day free trial with Pro access",
      billing_unit: null,
      plans: [
        {
          name: "Starter",
          price: 39,
          period: "month",
          note: "$32 also shown, billing term unlabeled",
        },
        {
          name: "Growth",
          price: 69,
          period: "month",
          note: "$49 also shown, billing term unlabeled",
        },
        {
          name: "Pro",
          price: 199,
          period: "month",
          note: "$149 also shown, billing term unlabeled",
        },
        {
          name: "Team/Agency",
          price: null,
          period: "month",
          note: "Multi-seat discount; price not listed",
        },
      ],
      starting_price: "$39 per month (Starter)",
      source: "https://taplio.com/pricing",
      price_at: {
        "1": {
          price: 39,
          plan: "Starter",
          note: "Your one LinkedIn account",
        },
        "10": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
        "50": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
        "100": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "no",
      tiktok: "no",
      instagram: "no",
      facebook: "no",
      x: "no",
      linkedin: "yes",
      threads: "no",
      bluesky: "no",
      pinterest: "no",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "partial",
        note: "Weekly queue view",
      },
      cross_posting: {
        v: "no",
        note: "LinkedIn only",
      },
      per_channel_captions: {
        v: "no",
        note: "LinkedIn only",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "no",
      },
      youtube_thumbnails: {
        v: "no",
      },
      account_groups: {
        v: "partial",
        note: "Multiple client accounts on Team/Agency",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
        note: "Client role mentioned on Team plan",
      },
      team_members: {
        v: "yes",
        note: "Growth plan and above",
      },
      social_inbox: {
        v: "no",
        note: "Not listed",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "partial",
        note: "Viral LinkedIn post library, not video",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "Growth plan and above",
      },
      public_api: {
        v: "unknown",
        note: "No API docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.taplio.com; 14 text-only tools",
      },
      agent_oauth: {
        v: "yes",
        note: "Browser sign-in; no API key needed",
      },
      api_keys: {
        v: "no",
        note: "None documented",
      },
      claude_connector: {
        v: "unknown",
        note: "Added as a custom connector",
      },
      chatgpt_app: {
        v: "unknown",
        note: "Works in ChatGPT via MCP",
      },
      llms_txt: {
        v: "partial",
        note: "Served as an RTF-wrapped file",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "4 triggers, 14 actions incl. Schedule Post",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Individuals and ghostwriters focused solely on growing a LinkedIn presence with AI help.",
    sources: ["https://taplio.com/pricing", "https://taplio.com/", "https://taplio.com/llms.txt", "https://taplio.com/blog/linkedin-mcp-claude", "https://zapier.com/apps/taplio/integrations"],
    checked: "2026-12-03",
  },
  {
    key: "tweet-hunter",
    name: "Tweet Hunter",
    website: "https://tweethunter.io",
    summary: "Tweet Hunter is an X (Twitter) growth tool with tweet and thread scheduling, AI writing, auto-plug, auto-retweet and evergreen automations, plus a CRM. It is aimed at creators and ghostwriters, and is known for its multi-million viral tweet library.",
    pricing: {
      free_plan: false,
      trial: "7-day free trial on all plans",
      billing_unit: "flat",
      plans: [
        {
          name: "Discover",
          price: 29,
          period: "month",
          unit: "flat",
          note: "1 X account; yearly -53% not itemised",
        },
        {
          name: "Grow",
          price: 49,
          period: "month",
          unit: "flat",
          note: "5 X accounts; AI writer and CRM",
        },
        {
          name: "Enterprise",
          price: 199,
          period: "month",
          unit: "flat",
          note: "Unlimited accounts; ghostwriting mode",
        },
      ],
      starting_price: "$29 per month (Discover, 1 X account)",
      source: "https://tweethunter.io/pricing",
      price_at: {
        "1": {
          price: 29,
          plan: "Discover",
          note: "1 X account",
        },
        "10": {
          price: 199,
          plan: "Enterprise",
          note: "Unlimited X accounts; X only",
        },
        "50": {
          price: 199,
          plan: "Enterprise",
          note: "Unlimited X accounts; X only",
        },
        "100": {
          price: 199,
          plan: "Enterprise",
          note: "Unlimited X accounts; X only",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "no",
      tiktok: "no",
      instagram: "no",
      facebook: "no",
      x: "yes",
      linkedin: "no",
      threads: "no",
      bluesky: "unknown",
      pinterest: "no",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "partial",
        note: "Queue slots; calendar view not documented",
      },
      cross_posting: {
        v: "no",
        note: "X only on official site",
      },
      per_channel_captions: {
        v: "no",
        note: "X only on official site",
      },
      first_comment: {
        v: "partial",
        note: "Auto Plug replies to best tweets",
      },
      x_threads: {
        v: "yes",
        note: "Thread delay option",
      },
      youtube_thumbnails: {
        v: "no",
      },
      account_groups: {
        v: "partial",
        note: "Multiple X accounts, ghostwriting",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "partial",
        note: "Ghostwriting mode on Enterprise",
      },
      social_inbox: {
        v: "no",
        note: "Not listed; CRM instead",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Random retweets of best tweets",
      },
      auto_repost: {
        v: "yes",
        note: "Auto Retweet and Evergreen",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "partial",
        note: "Viral tweet library, not video",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "Grow plan and above",
      },
      public_api: {
        v: "unknown",
        note: "No API docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "unknown",
        note: "Only Zapier MCP found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "no",
        note: "404",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "partial",
        note: "One trigger, no actions",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Creators and ghostwriters who publish only on X and want AI writing plus engagement automations.",
    sources: ["https://tweethunter.io/pricing", "https://tweethunter.io/", "https://zapier.com/apps/tweet-hunter/integrations", "https://intercom.help/tweethunter/en/articles/10093388-how-does-scheduling-work"],
    checked: "2026-12-03",
  },
  {
    key: "hopper-hq",
    name: "Hopper HQ",
    website: "https://www.hopperhq.com",
    summary: "Hopper HQ is a social media scheduler for small businesses and agencies with a visual calendar, grid planner, hashtag tools and per-account pricing. It is known for Instagram-first planning and bulk upload.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial; card required",
      billing_unit: "per channel",
      plans: [
        {
          name: "Grow",
          price: 6,
          period: "month",
          unit: "per social account",
          note: "$5 billed annually; 1 user",
        },
        {
          name: "Scale",
          price: 12,
          period: "month",
          unit: "per social account",
          note: "$10 billed annually; unlimited users, approvals",
        },
      ],
      starting_price: "$6 per social account per month",
      source: "https://www.hopperhq.com/pricing/",
      price_at: {
        "1": {
          price: 6,
          plan: "Grow",
          note: "$6 per account, 1 user",
        },
        "10": {
          price: 60,
          plan: "Grow",
          note: "10 × $6 per account",
        },
        "50": {
          price: 300,
          plan: "Grow",
          note: "50 × $6 per account",
        },
        "100": {
          price: 600,
          plan: "Grow",
          note: "100 × $6 per account",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "Week and month views",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Separate caption per network",
      },
      first_comment: {
        v: "yes",
      },
      x_threads: {
        v: "unknown",
        note: "Only a free thread-maker tool listed",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "yes",
        note: "Scale plan only",
      },
      team_members: {
        v: "yes",
        note: "Scale plan only",
      },
      social_inbox: {
        v: "no",
        note: "Not listed",
      },
      evergreen_recycling: {
        v: "no",
        note: "Not listed",
      },
      auto_repost: {
        v: "no",
        note: "Not listed",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
        note: "Link-in-bio page only",
      },
      revenue_attribution: {
        v: "no",
        note: "Not listed",
      },
      conversion_tracking: {
        v: "no",
        note: "Not listed",
      },
      outlier_research: {
        v: "no",
        note: "Not listed",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "yes",
        note: "Unlimited AI caption assistant",
      },
      public_api: {
        v: "unknown",
        note: "No API docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "unknown",
        note: "None found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "unknown",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small businesses that want cheap per-account scheduling with a visual Instagram grid planner.",
    sources: ["https://www.hopperhq.com/pricing/", "https://www.hopperhq.com/features/", "https://www.hopperhq.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "oneup",
    name: "OneUp",
    website: "https://www.oneupapp.io",
    summary: "OneUp is a social media scheduler covering a dozen networks with repeating posts, bulk upload, a social inbox and client approvals. It is aimed at small teams and agencies, and is known for its REST API and MCP connector for AI agents.",
    pricing: {
      free_plan: false,
      trial: "7-day free trial",
      billing_unit: "flat",
      plans: [
        {
          name: "Basic",
          price: 15,
          period: "month",
          unit: "flat",
          note: "Promotional; regular $25; 5 accounts, 300 posts",
        },
        {
          name: "Intermediate",
          price: 48,
          period: "month",
          unit: "flat",
          note: "Promotional; regular $60; 15 accounts",
        },
        {
          name: "Growth",
          price: 84,
          period: "month",
          unit: "flat",
          note: "Promotional; regular $120; 30 accounts",
        },
        {
          name: "Business",
          price: 240,
          period: "month",
          unit: "flat",
          note: "Promotional; regular $300; 80 accounts",
        },
        {
          name: "Enterprise",
          price: 2000,
          period: "month",
          unit: "flat",
          note: "Starts at; page also shows $1,600",
        },
      ],
      starting_price: "$15 per month (Basic, 5 accounts, promotional; regular $25)",
      source: "https://www.oneupapp.io/price",
      price_at: {
        "1": {
          price: 15,
          plan: "Basic",
          note: "5 accounts; promo price, regular $25",
        },
        "10": {
          price: 40,
          plan: "Basic",
          note: "$15 + 5 extra × $5",
        },
        "50": {
          price: 144,
          plan: "Growth",
          note: "$84 for 30 + 20 × $3",
        },
        "100": {
          price: 260,
          plan: "Business",
          note: "$240 for 80 + 20 × $1",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile", "Snapchat", "WhatsApp", "Discord"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "Shareable calendar link",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "partial",
        note: "Custom fields per account",
      },
      first_comment: {
        v: "yes",
        note: "IG, FB, YouTube, TikTok, LinkedIn",
      },
      x_threads: {
        v: "yes",
      },
      youtube_thumbnails: {
        v: "yes",
      },
      account_groups: {
        v: "yes",
        note: "Categories of accounts",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "CSV, Sheets, Drive, Dropbox",
      },
      media_library: {
        v: "yes",
        note: "Media Gallery",
      },
      approvals: {
        v: "yes",
        note: "Intermediate plan and above",
      },
      team_members: {
        v: "yes",
        note: "Intermediate plan and above",
      },
      social_inbox: {
        v: "yes",
        note: "Comments, DMs, Google reviews",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Repeating post queues",
      },
      auto_repost: {
        v: "no",
        note: "Not listed",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "no",
        note: "Not listed",
      },
      revenue_attribution: {
        v: "no",
        note: "Not listed",
      },
      conversion_tracking: {
        v: "no",
        note: "Not listed",
      },
      outlier_research: {
        v: "no",
        note: "Not listed",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "yes",
        note: "AI caption generator",
      },
      public_api: {
        v: "yes",
        note: "REST; replies/analytics API Intermediate+",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "Hosted connector; all paid plans",
      },
      agent_oauth: {
        v: "no",
        note: "Docs describe API key auth only",
      },
      api_keys: {
        v: "yes",
        note: "apiKey query parameter",
      },
      claude_connector: {
        v: "unknown",
        note: "Added by URL in Claude",
      },
      chatgpt_app: {
        v: "yes",
        note: "Approved ChatGPT plugin",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small teams that want broad network coverage plus an API and MCP connector at a low flat price.",
    sources: ["https://www.oneupapp.io/price", "https://www.oneupapp.io/", "https://www.oneupapp.io/llms.txt", "https://www.oneupapp.io/agentic-social-media-scheduler", "https://docs.oneupapp.io/docs/overview", "https://help.oneupapp.io/en-us/article/does-oneup-have-an-api-or-mcp-server-or-webhooks-3octje/"],
    checked: "2026-12-03",
  },
  {
    key: "recurpost",
    name: "RecurPost",
    website: "https://recurpost.com",
    summary: "RecurPost is a social media scheduler built around recurring content libraries that refill posting slots with evergreen content. It is aimed at agencies, freelancers and small teams, and is known for evergreen recycling, client workspaces and white-label reports.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial; no card",
      billing_unit: "flat",
      plans: [
        {
          name: "Starter",
          price: 9,
          period: "month",
          unit: "flat",
          note: "2 accounts, 1 user; $90/year",
        },
        {
          name: "Personal",
          price: 25,
          period: "month",
          unit: "flat",
          note: "5 accounts, 1 user; $250/year",
        },
        {
          name: "Agency",
          price: 79,
          period: "month",
          unit: "flat",
          note: "20 accounts, 3 users; $790/year",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom; 100+ accounts",
        },
      ],
      starting_price: "$9 per month (Starter, 2 accounts)",
      source: "https://recurpost.com/pricing/",
      price_at: {
        "1": {
          price: 9,
          plan: "Starter",
          note: "2 accounts, 1 user",
        },
        "10": {
          price: 41,
          plan: "Starter",
          note: "$9 + 8 extra × $4",
        },
        "50": {
          price: 199,
          plan: "Agency",
          note: "$79 for 20 + 30 × $4",
        },
        "100": {
          price: 399,
          plan: "Agency",
          note: "$79 for 20 + 80 × $4",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "Drag-and-drop; shareable calendars",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Personal plan and above",
      },
      first_comment: {
        v: "yes",
        note: "Instagram, Facebook, LinkedIn",
      },
      x_threads: {
        v: "yes",
      },
      youtube_thumbnails: {
        v: "yes",
      },
      account_groups: {
        v: "yes",
        note: "Client workspaces on Agency",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
      },
      media_library: {
        v: "partial",
        note: "Content libraries; 10-250 GB storage",
      },
      approvals: {
        v: "yes",
        note: "Agency plan and above",
      },
      team_members: {
        v: "yes",
        note: "1 / 1 / 3 users; extra $20",
      },
      social_inbox: {
        v: "yes",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Core feature",
      },
      auto_repost: {
        v: "no",
        note: "Recycling is schedule-based",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "Shorten, track, brand links",
      },
      revenue_attribution: {
        v: "no",
        note: "Not listed",
      },
      conversion_tracking: {
        v: "no",
        note: "Not listed",
      },
      outlier_research: {
        v: "no",
        note: "Not listed",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "yes",
      },
      public_api: {
        v: "yes",
        note: "developers.recurpost.com; rate limits published",
      },
      openapi_spec: {
        v: "yes",
        note: "OpenAPI 3 recurpost_api.json",
      },
      mcp_server: {
        v: "yes",
        note: "npm recurpost-mcp, local, 9 tools",
      },
      agent_oauth: {
        v: "no",
        note: "API key plus email",
      },
      api_keys: {
        v: "yes",
        note: "API pass key from Account Settings",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "1 trigger, 2 actions",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "yes",
        note: "Community node",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies and small teams that want evergreen content libraries, client workspaces and white-label reports at a low price.",
    sources: ["https://recurpost.com/pricing/", "https://recurpost.com/features/", "https://recurpost.com/llms.txt", "https://recurpost.com/features/schedule/zapier-automation/", "https://knowledgebase.recurpost.com/recurpost-mcp-server/", "https://developers.recurpost.com/"],
    checked: "2026-12-03",
  },
  {
    key: "meetedgar",
    name: "MeetEdgar",
    website: "https://meetedgar.com",
    summary: "MeetEdgar is a social media scheduler built around a categorised content library that automatically re-shares evergreen posts. It is aimed at solopreneurs and small businesses, and is known for category-based queues and content variations.",
    pricing: {
      free_plan: false,
      trial: "30-day free trial, full access",
      billing_unit: "flat",
      plans: [
        {
          name: "Eddie",
          price: 29.99,
          period: "month",
          unit: "flat",
          note: "$299/year; 5 accounts, 4 categories",
        },
        {
          name: "Edgar",
          price: 49.99,
          period: "month",
          unit: "flat",
          note: "$499/year; 25 accounts, social inbox",
        },
      ],
      starting_price: "$29.99 per month (Eddie, 5 accounts)",
      source: "https://meetedgar.com/pricing",
      price_at: {
        "1": {
          price: 29.99,
          plan: "Eddie",
          note: "5 accounts",
        },
        "10": {
          price: 49.99,
          plan: "Edgar",
          note: "25 accounts",
        },
        "50": {
          price: null,
          plan: null,
          note: "Max 25 accounts on any plan",
        },
        "100": {
          price: null,
          plan: null,
          note: "Max 25 accounts on any plan",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "unknown",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Adapt one post per platform",
      },
      first_comment: {
        v: "yes",
        note: "Instagram, LinkedIn, Facebook",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "yes",
        note: "CSV import with image URLs",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
        note: "Not on features or pricing pages",
      },
      team_members: {
        v: "yes",
        note: "20 users, no per-user charge",
      },
      social_inbox: {
        v: "yes",
        note: "Edgar plan only",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Core feature; category queues",
      },
      auto_repost: {
        v: "no",
        note: "Not listed",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "partial",
        note: "Via Bitly or Rebrandly with click tracking",
      },
      revenue_attribution: {
        v: "no",
        note: "Not listed",
      },
      conversion_tracking: {
        v: "no",
        note: "Not listed",
      },
      outlier_research: {
        v: "no",
        note: "Not listed",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "yes",
        note: "Inky; 15 or 50 credits/month",
      },
      public_api: {
        v: "unknown",
        note: "No official API docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "unknown",
        note: "Only Zapier MCP found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "no",
        note: "404",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "One action: Add Content to library",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Solopreneurs and small businesses who want a set-and-forget evergreen library with category-based queues.",
    sources: ["https://meetedgar.com/pricing", "https://meetedgar.com/features", "https://meetedgar.com/integrations", "https://meetedgar.com/blog/how-to-schedule-a-first-comment", "https://help.meetedgar.com/en/articles/281245-bulk-import", "https://zapier.com/apps/edgar/integrations"],
    checked: "2026-12-03",
  },
  {
    key: "post-planner",
    name: "Post Planner",
    website: "https://www.postplanner.com",
    summary: "Post Planner is a low-cost social media scheduler with built-in content discovery and AI caption and image generation. It is aimed at solo creators and small businesses and is known for curating viral third-party content to reshare.",
    pricing: {
      free_plan: true,
      trial: "7-day free trial, then downgraded to Free plan",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "1 account, 30 scheduled posts",
        },
        {
          name: "Starter",
          price: 14,
          period: "month",
          unit: "flat",
          note: "3 accounts, 1 user; $9 annual",
        },
        {
          name: "Growth",
          price: 59,
          period: "month",
          unit: "flat",
          note: "15 accounts, 2 users; $39 annual",
        },
        {
          name: "Business",
          price: 99,
          period: "month",
          unit: "flat",
          note: "25 accounts, 5 users; $69 annual",
        },
        {
          name: "Agency",
          price: 179,
          period: "month",
          unit: "flat",
          note: "50 accounts, 10 users; $119 annual",
        },
      ],
      starting_price: "$14 per month (Starter, 3 accounts)",
      source: "https://www.postplanner.com/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "Free plan: 1 account, 30 scheduled posts",
        },
        "10": {
          price: 59,
          plan: "Growth",
          note: "15 accounts, 2 users",
        },
        "50": {
          price: 179,
          plan: "Agency",
          note: "50 accounts, 10 users",
        },
        "100": {
          price: 329,
          plan: "Agency + 50",
          note: "100 accounts, 20 users",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "X and Pinterest need Growth or higher",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "unknown",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "'scheduling comments' in Scheduling Premium",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
        note: "per-user profile access only",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "yes",
        note: "bulk upload",
      },
      media_library: {
        v: "partial",
        note: "stock media and saved content streams",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "2 users from Growth",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "yes",
        note: "post recycling, post buckets",
      },
      auto_repost: {
        v: "partial",
        note: "manual one-click re-queue from analytics",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "partial",
        note: "viral content curation by engagement",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "captions, hashtags, images",
      },
      public_api: {
        v: "unknown",
        note: "no developer docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "no",
        note: "none found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "no",
        note: "none found",
      },
      chatgpt_app: {
        v: "no",
        note: "none found",
      },
      llms_txt: {
        v: "no",
        note: "404",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
        note: "none found",
      },
      cli: {
        v: "no",
        note: "none found",
      },
      zapier: {
        v: "no",
        note: "no Zapier app listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Solo creators and small businesses who want a cheap scheduler with content curation and do not need an API or AI-agent access.",
    sources: ["https://www.postplanner.com/pricing", "https://www.postplanner.com/features", "https://help.postplanner.com/", "https://zapier.com/apps/post-planner/integrations"],
    checked: "2026-12-03",
  },
  {
    key: "coschedule",
    name: "CoSchedule",
    website: "https://coschedule.com",
    summary: "CoSchedule is a marketing calendar and social scheduling platform with ReQueue evergreen automation, approvals, a social inbox and AI assistants. It serves marketers and agencies, and is known for its drag-and-drop calendar and Marketing Suite for larger teams.",
    pricing: {
      free_plan: true,
      trial: "14-day free trial on Starter and Professional",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "1 profile, 15 scheduled posts",
        },
        {
          name: "Starter",
          price: 39,
          period: "month",
          unit: "flat",
          note: "1 user, 3 profiles; $29 annual",
        },
        {
          name: "Professional",
          price: 59,
          period: "month",
          unit: "flat",
          note: "2 users, 5 profiles; $49 annual",
        },
        {
          name: "Suite",
          price: null,
          period: "month",
          unit: "flat",
          note: "custom, 'starting at $69/month'",
        },
      ],
      starting_price: "$39 per month (Starter, 3 profiles)",
      source: "https://coschedule.com/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "Free plan: 1 profile, 15 scheduled posts",
        },
        "10": {
          price: 74,
          plan: "Starter",
          note: "$39 incl. 3 profiles + 7 × $5 extra",
        },
        "50": {
          price: 274,
          plan: "Starter",
          note: "$39 incl. 3 profiles + 47 × $5 extra",
        },
        "100": {
          price: 524,
          plan: "Starter",
          note: "$39 incl. 3 profiles + 97 × $5 extra",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile", "Mastodon"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Facebook, Instagram, LinkedIn, X; all plans",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "client calendars Professional; workspaces Suite",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "yes",
        note: "bulk import up to 365 messages",
      },
      media_library: {
        v: "partial",
        note: "digital asset management on Suite only",
      },
      approvals: {
        v: "yes",
        note: "Professional and Suite",
      },
      team_members: {
        v: "yes",
        note: "Professional 2 seats; extra seats $29",
      },
      social_inbox: {
        v: "yes",
        note: "Starter FB/IG only; Professional 9 networks",
      },
      evergreen_recycling: {
        v: "yes",
        note: "ReQueue",
      },
      auto_repost: {
        v: "partial",
        note: "ReQueue reshares evergreen, not performance-triggered",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "partial",
        note: "custom UTM parameters",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Social Assistant, AI images",
      },
      public_api: {
        v: "no",
        note: "support FAQ: no public API",
      },
      openapi_spec: {
        v: "no",
      },
      mcp_server: {
        v: "unknown",
        note: "nav lists 'Social Media MCP'; page not found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "partial",
        note: "API key for Zapier only",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "no",
        note: "none found",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "yes",
        note: "Suite only",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Marketing teams and agencies that want a single calendar for social plus projects, with evergreen automation and approvals, and do not need a public API.",
    sources: ["https://coschedule.com/pricing", "https://coschedule.com/social-calendar", "https://coschedule.com/support/troubleshooting/faqs/does-coschedule-have-a-public-api", "https://coschedule.com/support/social-media/social-messages/first-comment", "https://coschedule.com/support/integrations/miscellaneous-integrations/zapier-with-coschedule", "https://coschedule.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "missinglettr",
    name: "Missinglettr",
    website: "https://missinglettr.com",
    summary: "Missinglettr turns blog posts and other content into year-long drip campaigns of social posts, with content curation and influencer discovery. It is aimed at bloggers, small businesses and agencies, and is known for automated evergreen campaigns rather than manual scheduling.",
    pricing: {
      free_plan: true,
      trial: "free trial on every plan, no card; length not stated",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "up to 3 campaigns a month",
        },
        {
          name: "Solo",
          price: 15,
          period: "month",
          unit: "flat",
          note: "3 profiles, 1 workspace; $150/year",
        },
        {
          name: "Pro",
          price: 39,
          period: "month",
          unit: "flat",
          note: "10 profiles, 3 workspaces; $390/year",
        },
        {
          name: "Agency",
          price: 147,
          period: "month",
          unit: "flat",
          note: "25 profiles, unlimited workspaces; $1,415/year",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "quote-only",
        },
      ],
      starting_price: "$15 per month (Solo, 3 profiles)",
      source: "https://missinglettr.com/pricing/",
      price_at: {
        "1": {
          price: 15,
          plan: "Solo",
          note: "3 profiles; free plan profile limit not stated",
        },
        "10": {
          price: 39,
          plan: "Pro",
          note: "10 profiles",
        },
        "50": {
          price: null,
          plan: null,
          note: "Agency caps at 25; add-on profile price not listed",
        },
        "100": {
          price: null,
          plan: null,
          note: "Agency caps at 25; Enterprise quote only",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "no",
      tiktok: "no",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "no",
      bluesky: "yes",
      pinterest: "no",
      telegram: "no",
      other: ["Google Business Profile", "Mastodon"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "direct post scheduling plus drip campaigns",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "no",
        note: "no YouTube publishing",
      },
      account_groups: {
        v: "yes",
        note: "workspaces",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "partial",
        note: "stock image library",
      },
      approvals: {
        v: "partial",
        note: "campaigns reviewed before posting; client collaboration on Agency",
      },
      team_members: {
        v: "yes",
        note: "Solo 1 extra user; Pro unlimited",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "yes",
        note: "drip campaigns, automatic repost of old content",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "yes",
        note: "custom shortener; bit.ly, PixelMe, Replug",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI post and image generations per plan",
      },
      public_api: {
        v: "unknown",
        note: "no developer docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "no",
        note: "none found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "no",
        note: "none found",
      },
      chatgpt_app: {
        v: "no",
        note: "none found",
      },
      llms_txt: {
        v: "no",
        note: "410",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
        note: "none found",
      },
      cli: {
        v: "no",
        note: "none found",
      },
      zapier: {
        v: "no",
        note: "no Zapier app listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Bloggers and small teams who want blog content automatically turned into long-running social campaigns on text-first networks.",
    sources: ["https://missinglettr.com/pricing/", "https://missinglettr.com/", "https://help.missinglettr.com/getting-started/connect-your-social-media-accounts", "https://help.missinglettr.com/integrations"],
    checked: "2026-12-03",
  },
  {
    key: "dlvr-it",
    name: "dlvr.it",
    website: "https://dlvrit.com",
    summary: "dlvr.it is an RSS-to-social automation tool that also offers manual scheduling, evergreen recycling and a simple REST API. It is used by publishers, bloggers and small teams, and is known for automatically posting new feed items to a wide range of networks.",
    pricing: {
      free_plan: true,
      trial: null,
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "3 profiles, 10 posts a month",
        },
        {
          name: "Pro",
          price: 14.99,
          period: "month",
          unit: "flat",
          note: "10 profiles, 2 team members; $8.99 annual",
        },
        {
          name: "Plus",
          price: 39.99,
          period: "month",
          unit: "flat",
          note: "15 profiles, 3 team members; $29.96 annual",
        },
        {
          name: "Agency",
          price: 149.58,
          period: "month",
          unit: "flat",
          note: "annual billing only; 250 profiles",
        },
      ],
      starting_price: "$14.99 per month (Pro, 10 profiles)",
      source: "https://help.dlvrit.com/en/articles/15080088-dlvr-it-plans-overview-free-pro-plus-and-agency",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "Free plan: 3 profiles, 10 posts a month",
        },
        "10": {
          price: 14.99,
          plan: "Pro",
          note: "10 profiles",
        },
        "50": {
          price: 149.58,
          plan: "Agency",
          note: "Billed yearly; 250 profiles; extra-profile prices not listed",
        },
        "100": {
          price: 149.58,
          plan: "Agency",
          note: "Billed yearly; 250 profiles",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Mastodon", "Google Business Profile", "Reddit", "Snapchat", "Slack", "StockTwits", "Blogger", "WordPress", "Tumblr", "RSS feeds"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "all plans",
      },
      cross_posting: {
        v: "yes",
        note: "routes post to many accounts",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "partial",
        note: "routes and Category Manager",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "yes",
        note: "CSV Scheduler on Plus and Agency",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "2 on Pro, 3 Plus, 10 Agency",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Auto Recycle Posts, Plus and Agency",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "unknown",
      },
      tracked_links: {
        v: "yes",
        note: "URL shortening, paid plans",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "unknown",
      },
      public_api: {
        v: "yes",
        note: "post, routes, accounts, shorten",
      },
      openapi_spec: {
        v: "no",
        note: "plain HTML help page",
      },
      mcp_server: {
        v: "no",
        note: "none first-party found",
      },
      agent_oauth: {
        v: "no",
        note: "API key only",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "no",
        note: "none found",
      },
      chatgpt_app: {
        v: "no",
        note: "none found",
      },
      llms_txt: {
        v: "no",
        note: "404",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
        note: "none found",
      },
      cli: {
        v: "no",
        note: "none found",
      },
      zapier: {
        v: "no",
        note: "no Zapier app listing found",
      },
      make: {
        v: "yes",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Publishers and bloggers who want RSS feeds auto-posted to many networks cheaply, with a basic API for scripted posting.",
    sources: ["https://help.dlvrit.com/en/articles/15080088-dlvr-it-plans-overview-free-pro-plus-and-agency", "https://dlvrit.com/features", "https://intercom.help/dlvrit/en/articles/14862156-supported-channels-in-dlvr-it", "https://api.dlvrit.com/1/help", "https://apps.make.com/dlvrit.md"],
    checked: "2026-12-03",
  },
  {
    key: "postcron",
    name: "Postcron",
    website: "https://postcron.com",
    summary: "Postcron is a long-running social media scheduler for Instagram, Facebook, X, LinkedIn, Pinterest and TikTok with spreadsheet bulk upload and automatic watermarking. It targets small businesses and agencies and is known for low prices and bulk scheduling.",
    pricing: {
      free_plan: true,
      trial: "7-day free trial on Premium plans",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
        },
        {
          name: "Personal",
          price: 14.99,
          period: "month",
          unit: "flat",
          note: "$8 annual; third-party snapshot",
        },
        {
          name: "Entrepreneur",
          price: 29,
          period: "month",
          unit: "flat",
          note: "$24 annual",
        },
        {
          name: "Corporate",
          price: 69,
          period: "month",
          unit: "flat",
          note: "$58 annual",
        },
        {
          name: "Enterprise",
          price: 199,
          period: "month",
          unit: "flat",
          note: "$166 annual",
        },
      ],
      starting_price: "$14.99 per month (Personal)",
      source: "https://pricingsaas.com/companies/postcron",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "Free version: 3 accounts, limited pending posts",
        },
        "10": {
          price: 14.99,
          plan: "Personal",
          note: "11 accounts: max 1 X, 2 Instagram",
        },
        "50": {
          price: 199,
          plan: "Enterprise",
          note: "148 accounts; Corporate caps at 44",
        },
        "100": {
          price: 199,
          plan: "Enterprise",
          note: "148 accounts: 8 X, 40 Instagram, 100 others",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "unknown",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "unknown",
      bluesky: "unknown",
      pinterest: "yes",
      telegram: "unknown",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "unknown",
      },
      cross_posting: {
        v: "unknown",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "yes",
        note: "Excel or Google Sheets, up to 1,000 posts",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "unknown",
        note: "'collaborative features' mentioned only",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "unknown",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "unknown",
      },
      public_api: {
        v: "unknown",
        note: "no developer docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "no",
        note: "none found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "no",
        note: "none found",
      },
      chatgpt_app: {
        v: "no",
        note: "none found",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
        note: "none found",
      },
      cli: {
        v: "no",
        note: "none found",
      },
      zapier: {
        v: "no",
        note: "Zapier app page 404",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small businesses that bulk-schedule hundreds of image posts from a spreadsheet to Instagram, Facebook and Pinterest on a budget.",
    sources: ["https://postcron.com/en/", "https://pricingsaas.com/companies/postcron", "https://postcron.com/llms.txt", "https://zapier.com/apps/postcron/integrations", "https://intercom.help/postcron/en/articles/6899353-how-many-social-accounts-can-i-manage-with-postcron"],
    checked: "2026-12-03",
  },
  {
    key: "oktopost",
    name: "Oktopost",
    website: "https://www.oktopost.com",
    summary: "Oktopost is a B2B social media management platform combining publishing, employee advocacy, social inbox and analytics with CRM and marketing-automation integrations. It is aimed at B2B marketing teams and is known for lead and pipeline attribution plus an open-source MCP server and Claude Code plugin.",
    pricing: {
      free_plan: false,
      trial: null,
      billing_unit: "per user",
      plans: [
        {
          name: "Professional",
          price: null,
          period: "month",
          unit: "per user",
          note: "quote-only, billed annually",
        },
        {
          name: "Advanced",
          price: null,
          period: "month",
          unit: "per user",
          note: "adds approvals, SSO, API access",
        },
      ],
      starting_price: "Custom (pricing estimator shows from $999 per month, billed annually)",
      source: "https://www.oktopost.com/pricing/",
      price_at: {
        "1": {
          price: null,
          plan: null,
          note: "Quote only; estimator starts at $999/mo billed yearly",
        },
        "10": {
          price: null,
          plan: null,
          note: "Quote only; estimator starts at $999/mo billed yearly",
        },
        "50": {
          price: null,
          plan: null,
          note: "Quote only; estimator starts at $999/mo billed yearly",
        },
        "100": {
          price: null,
          plan: null,
          note: "Quote only; estimator starts at $999/mo billed yearly",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "no",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "no",
      bluesky: "no",
      pinterest: "no",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "unknown",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "partial",
        note: "Teams, roles and permissions",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Advanced plan; multi-stage",
      },
      team_members: {
        v: "yes",
      },
      social_inbox: {
        v: "yes",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Social BI",
      },
      tracked_links: {
        v: "yes",
        note: "shortening, UTM tagging, Bitly",
      },
      revenue_attribution: {
        v: "yes",
        note: "pipeline attribution via CRM/MAP",
      },
      conversion_tracking: {
        v: "yes",
        note: "Lead Conversion Tracking",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assist",
      },
      public_api: {
        v: "yes",
        note: "REST v2; API access on Advanced",
      },
      openapi_spec: {
        v: "unknown",
        note: "TypeScript SDK; spec not mentioned",
      },
      mcp_server: {
        v: "yes",
        note: "open source, Apache 2.0",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth for Claude web and ChatGPT",
      },
      api_keys: {
        v: "yes",
        note: "Account ID plus API key",
      },
      claude_connector: {
        v: "unknown",
        note: "Claude web OAuth connection documented",
      },
      chatgpt_app: {
        v: "unknown",
        note: "ChatGPT OAuth connection documented",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "yes",
        note: "Claude Code plugin/skill",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
      },
      make: {
        v: "partial",
        note: "via MCP server Basic Auth",
      },
      n8n: {
        v: "partial",
        note: "via MCP server Basic Auth",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "partial",
        note: "MCP server and plugin only",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "B2B marketing teams that need social tied to CRM pipeline data, employee advocacy, and first-party AI-agent access.",
    sources: ["https://www.oktopost.com/pricing/", "https://www.oktopost.com/integrations/", "https://www.oktopost.com/platform/oktopost-claude-plugin/", "https://developers.oktopost.com/", "https://developers.oktopost.com/docs/mcp", "https://www.oktopost.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "sprinklr",
    name: "Sprinklr Social",
    website: "https://www.sprinklr.com",
    summary: "Sprinklr Social is the social media management module of Sprinklr's enterprise customer experience platform, covering publishing, engagement, listening, advocacy and analytics across 30+ channels. It is sold to large enterprises and is known for breadth of channels, governance and AI, with quote-only pricing.",
    pricing: {
      free_plan: false,
      trial: null,
      billing_unit: "per user",
      plans: [
        {
          name: "Enterprise",
          price: null,
          period: "year",
          unit: "per user",
          note: "quote-only; self-serve discontinued April 2026",
        },
      ],
      starting_price: "Custom (self-serve plans discontinued; historically $299 per seat per month, annual)",
      source: "https://www.sprinklr.com/products/social-media-management/",
      price_at: {
        "1": {
          price: null,
          plan: null,
          note: "Enterprise only, quote; self-serve plans discontinued",
        },
        "10": {
          price: null,
          plan: null,
          note: "Enterprise only, quote; self-serve plans discontinued",
        },
        "50": {
          price: null,
          plan: null,
          note: "Enterprise only, quote; self-serve plans discontinued",
        },
        "100": {
          price: null,
          plan: null,
          note: "Enterprise only, quote; self-serve plans discontinued",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "no",
      pinterest: "yes",
      telegram: "yes",
      other: ["Snapchat", "Sina Weibo", "WhatsApp Business", "LINE", "WeChat", "Kakao Talk", "Viber", "Google Business Profile", "Google Business Messaging"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "AI best-time recommendations",
      },
      content_calendar: {
        v: "unknown",
      },
      cross_posting: {
        v: "yes",
        note: "cross-channel scheduling",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "yes",
        note: "automated approval workflows",
      },
      team_members: {
        v: "yes",
        note: "role-based access",
      },
      social_inbox: {
        v: "yes",
        note: "AI-categorised, suggested replies",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "partial",
        note: "Bitly integration",
      },
      revenue_attribution: {
        v: "partial",
        note: "campaign attribution",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "partial",
        note: "Sprinklr AI / Copilot",
      },
      public_api: {
        v: "yes",
        note: "OAuth 2.0 REST; developer.sprinklr.com",
      },
      openapi_spec: {
        v: "yes",
        note: "plus Postman collection",
      },
      mcp_server: {
        v: "yes",
        note: "Sprinklr MCP, beta",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "premium app",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "yes",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Large enterprises that need governed publishing across dozens of channels and regions alongside listening and customer service, with budget for an annual contract.",
    sources: ["https://www.sprinklr.com/products/social-media-management/", "https://www.sprinklr.com/help/articles/channels/channel-support-in-sprinklr/66c8663f617d523ee2cbf609", "https://www.sprinklr.com/help/articles/channels/social-channels-capabilities/64564f02e66f2e36b4514d88", "https://developer.sprinklr.com/", "https://www.sprinklr.com/releases/26-10-release/", "https://zapier.com/apps/sprinklr/integrations", "https://socialbu.com/blog/sprinklr-pricing", "https://www.agorapulse.com/blog/social-media-management-tools/sprinklr-pricing/", "https://www.sprinklr.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "brandwatch",
    name: "Brandwatch Social Media Management",
    website: "https://www.brandwatch.com",
    summary: "Brandwatch Social Media Management (formerly Falcon.io) is an enterprise suite for publishing, engagement, measurement and benchmarking that sits beside Brandwatch's consumer research and listening products. It is sold to mid-size and large brands and agencies and is known for its unified calendar, inbox and the Iris AI assistant.",
    pricing: {
      free_plan: false,
      trial: null,
      billing_unit: null,
      plans: [
        {
          name: "Social Media Management",
          price: null,
          period: "year",
          note: "quote-only, annual contract",
        },
      ],
      starting_price: "Custom",
      source: "https://www.brandwatch.com/pricing/",
      price_at: {
        "1": {
          price: null,
          plan: null,
          note: "Quote only, annual contract",
        },
        "10": {
          price: null,
          plan: null,
          note: "Quote only, annual contract",
        },
        "50": {
          price: null,
          plan: null,
          note: "Quote only, annual contract",
        },
        "100": {
          price: null,
          plan: null,
          note: "Quote only, annual contract",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: ["WhatsApp", "Facebook Messenger", "Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "organic and paid in one view",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Facebook, Instagram, LinkedIn; not X",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "text and links only, 100 per upload",
      },
      media_library: {
        v: "yes",
        note: "Content Pool",
      },
      approvals: {
        v: "yes",
      },
      team_members: {
        v: "yes",
      },
      social_inbox: {
        v: "yes",
        note: "Engage",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Measure",
      },
      tracked_links: {
        v: "yes",
        note: "UTMs and vanity URLs",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
        note: "trending content discovery mentioned",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "Iris AI writing assistant",
      },
      public_api: {
        v: "yes",
        note: "Measure, Benchmark, Engage; CSM enablement",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "no",
        note: "none first-party found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "yes",
        note: "up to 5 per account",
      },
      claude_connector: {
        v: "no",
        note: "none found",
      },
      chatgpt_app: {
        v: "no",
        note: "none found",
      },
      llms_txt: {
        v: "partial",
        note: "developers.brandwatch.com only",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
        note: "none found",
      },
      cli: {
        v: "no",
        note: "none found",
      },
      zapier: {
        v: "no",
        note: "no Zapier app listing found",
      },
      make: {
        v: "partial",
        note: "community-built app",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Enterprise brands that want publishing, engagement and benchmarking in one suite next to Brandwatch listening data, and can commit to an annual contract.",
    sources: ["https://www.brandwatch.com/pricing/", "https://www.brandwatch.com/products/social-media-management/", "https://www.brandwatch.com/products/publish", "https://social-media-management-help.brandwatch.com/hc/en-us/articles/4491453014941-Scheduling-the-First-Comment", "https://social-media-management-help.brandwatch.com/en/articles/12767703-bulk-importing-posts-for-scheduling-in-publish", "https://social-media-management-help.brandwatch.com/hc/en-us/articles/4497378737693", "https://social-media-management-help.brandwatch.com/en/articles/15554383-faqs-social-media-management-apis", "https://developers.brandwatch.com/llms.txt", "https://www.make.com/en/integrations/brandwatch-community"],
    checked: "2026-12-03",
  },
  {
    key: "semrush",
    name: "Semrush Social",
    website: "https://www.semrush.com/features/social-media-tool/",
    summary: "Semrush Social is the social media toolkit inside the Semrush marketing platform, bundling Social Poster, Social Tracker, Social Analytics and Content Insights. It is aimed at marketers already using Semrush for SEO who want scheduling and competitor tracking in the same account.",
    pricing: {
      free_plan: true,
      trial: "7-day free trial",
      billing_unit: "flat",
      plans: [
        {
          name: "Base",
          price: 20,
          period: "month",
          unit: "flat",
          note: "Billed annually; 5 profiles, 50 posts/month",
        },
        {
          name: "Pro",
          price: 40,
          period: "month",
          unit: "flat",
          note: "Billed annually; 10 profiles, unlimited posts",
        },
        {
          name: "Business",
          price: 250,
          period: "month",
          unit: "flat",
          note: "Adds influencer analytics, media monitoring",
        },
      ],
      starting_price: "$20 per month (billed annually)",
      source: "https://www.semrush.com/pricing/social/",
      price_at: {
        "1": {
          price: 20,
          plan: "Base",
          note: "Billed yearly; 5 profiles; monthly price not shown",
        },
        "10": {
          price: 40,
          plan: "Pro",
          note: "Billed yearly; 10 profiles",
        },
        "50": {
          price: null,
          plan: null,
          note: "Over 10 profiles on request; price not listed",
        },
        "100": {
          price: null,
          plan: null,
          note: "Over 10 profiles on request; price not listed",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "no",
      linkedin: "yes",
      threads: "no",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "Monthly and weekly views",
      },
      cross_posting: {
        v: "yes",
        note: "Select several profiles per post",
      },
      per_channel_captions: {
        v: "unknown",
        note: "Per-network preview documented, not per-network editing",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "no",
        note: "X not supported",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "Up to 100 posts per CSV",
      },
      media_library: {
        v: "unknown",
        note: "Uploader only documented",
      },
      approvals: {
        v: "partial",
        note: "'Not Approved' filter; no workflow documented",
      },
      team_members: {
        v: "unknown",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Social Analytics tool",
      },
      tracked_links: {
        v: "partial",
        note: "UTM parameters; no shortener documented",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assistant text, image, video",
      },
      public_api: {
        v: "yes",
        note: "SEO/Trends APIs only; no Social endpoints",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.semrush.com; SEO/Trends data, not publishing",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth 2.1 on MCP",
      },
      api_keys: {
        v: "yes",
      },
      claude_connector: {
        v: "yes",
        note: "Semrush listing; SEO data",
      },
      chatgpt_app: {
        v: "yes",
        note: "Official app, Dec 2025; SEO data",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "SEO/site audit triggers",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Marketers already paying for Semrush who want basic scheduling and competitor tracking without a second tool.",
    sources: ["https://www.semrush.com/pricing/social/", "https://www.semrush.com/kb/1544-social-toolkit-pricing-and-plans", "https://www.semrush.com/kb/756-social-poster", "https://www.semrush.com/pricing/", "https://developer.semrush.com/api/basics/semrush-mcp/", "https://claude.com/marketplace/connectors/semrush", "https://www.semrush.com/news/439260-semrush-launches-official-app-in-chatgpt-offering-users-direct-access-to-semrush-data/", "https://zapier.com/es/apps/semrush/integrations", "https://www.semrush.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "iconosquare",
    name: "Iconosquare",
    website: "https://www.iconosquare.com",
    summary: "Iconosquare is an analytics-first social media management platform with scheduling, a unified inbox and reporting across eight networks. It is used by social media managers, brands and agencies and is known for its Instagram and Facebook analytics.",
    pricing: {
      free_plan: true,
      trial: "14-day free trial, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "2 profiles, 1 user, 10 posts/profile/month",
        },
        {
          name: "Starter",
          price: 9,
          period: "month",
          unit: "flat",
          currency: "EUR",
          note: "EUR; billed yearly; 3-5 profiles, 1 user",
        },
        {
          name: "Launch",
          price: 33,
          period: "month",
          unit: "flat",
          currency: "EUR",
          note: "EUR; billed yearly; 5 profiles, X, inbox",
        },
        {
          name: "Scale",
          price: 69,
          period: "month",
          unit: "flat",
          currency: "EUR",
          note: "EUR; billed yearly; 5-20 profiles, 3 users, approvals",
        },
        {
          name: "Custom",
          price: 116,
          period: "month",
          unit: "flat",
          currency: "EUR",
          note: "EUR; billed yearly; white-label",
        },
      ],
      starting_price: "€9 per month (billed yearly; EUR pricing only)",
      source: "https://www.iconosquare.com/plans-and-pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "Free plan: 2 profiles, 10 posts per profile a month",
        },
        "10": {
          price: 119,
          plan: "Scale",
          note: "Billed yearly; 10-profile tier",
        },
        "50": {
          price: null,
          plan: null,
          note: "Scale caps at 20; Custom plan quote",
        },
        "100": {
          price: null,
          plan: null,
          note: "Scale caps at 20; Custom plan quote",
        },
      },
      price_currency: "EUR",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Captions and media per network",
      },
      first_comment: {
        v: "yes",
        note: "Instagram only",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Groups: 1 on Scale, unlimited on Custom",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Scale plan and up",
      },
      team_members: {
        v: "yes",
        note: "3 users on Scale",
      },
      social_inbox: {
        v: "yes",
        note: "Launch plan and up",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
        note: "Uma AI Analyst answers analytics questions",
      },
      ai_writing: {
        v: "yes",
        note: "Captions, hashtags, ideas",
      },
      public_api: {
        v: "partial",
        note: "API key for Zapier; no public docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "api.iconosquare.com/mcp; beta; paid plans",
      },
      agent_oauth: {
        v: "yes",
        note: "Login via connector settings",
      },
      api_keys: {
        v: "yes",
        note: "Teams/Custom plan, for Zapier",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
        note: "MCP via ChatGPT developer mode",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "Teams/Custom plan",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Brands and agencies that prioritise Instagram and Facebook analytics and want scheduling in the same tool.",
    sources: ["https://www.iconosquare.com/plans-and-pricing", "https://www.iconosquare.com/", "https://iconosquare.com/integrations", "https://iconosquare.com/features/publishing", "https://www.iconosquare.com/mcp", "https://support.iconosquare.com/zapier-integration-on-iconosquare", "https://support.iconosquare.com/How-can-I-schedule-a-first-comment-for-my-Instagram-post", "https://www.iconosquare.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "napoleoncat",
    name: "NapoleonCat",
    website: "https://napoleoncat.com",
    summary: "NapoleonCat is a social media management platform centred on a shared social inbox, comment auto-moderation and publishing. It is used by customer-service-heavy brands and agencies and is known for moderating ad comments at scale.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "Standard",
          price: 89,
          period: "month",
          unit: "flat",
          note: "$79 annual; 2 users, 5 profiles bundle",
        },
        {
          name: "Pro",
          price: 109,
          period: "month",
          unit: "flat",
          note: "$89 annual; adds Social Inbox",
        },
        {
          name: "Expert",
          price: 139,
          period: "month",
          unit: "flat",
          note: "$119 annual; adds auto-moderation",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom, from about $465",
        },
      ],
      starting_price: "$89 per month (2 users, 5 profiles)",
      source: "https://napoleoncat.com/pricing/",
      price_at: {
        "1": {
          price: 89,
          plan: "Standard",
          note: "Minimum bundle: 2 users, 5 profiles",
        },
        "10": {
          price: 149,
          plan: "Standard",
          note: "5 users / 10 profiles bundle",
        },
        "50": {
          price: null,
          plan: null,
          note: "50-profile bundle price not listed",
        },
        "100": {
          price: null,
          plan: null,
          note: "Over 60 profiles: contact sales",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "unknown",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "no",
      bluesky: "no",
      pinterest: "no",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
        note: "One-click to several networks",
      },
      per_channel_captions: {
        v: "partial",
        note: "Platform-specific options; text editing unclear",
      },
      first_comment: {
        v: "yes",
        note: "Instagram",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "yes",
      },
      team_members: {
        v: "yes",
        note: "2 users in base bundle",
      },
      social_inbox: {
        v: "yes",
        note: "Pro plan and up",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "partial",
        note: "UTM tags only",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assistant captions",
      },
      public_api: {
        v: "unknown",
        note: "G2 lists API on Custom plan",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "no",
        note: "None found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "no",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Teams whose main problem is high comment and DM volume, with publishing as a secondary need.",
    sources: ["https://napoleoncat.com/pricing/", "https://postplanify.com/napoleoncat-pricing", "https://napoleoncat.com/features/", "https://brain.napoleoncat.com/en/articles/7906833-publisher-overview-features-benefits", "https://napoleoncat.com/blog/how-to-schedule-a-first-comment-on-instagram/", "https://napoleoncat.com/llms.txt", "https://socialk.it/en/pricing/napoleoncat"],
    checked: "2026-12-03",
  },
  {
    key: "eclincher",
    name: "eClincher",
    website: "https://www.eclincher.com",
    summary: "eClincher is an AI-oriented social media management platform combining publishing, a unified inbox, analytics, brand monitoring and local SEO listings. It targets agencies and multi-brand businesses and now markets an MCP server and AI agents.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial",
      billing_unit: "flat",
      plans: [
        {
          name: "Standard",
          price: 149,
          period: "month",
          unit: "flat",
          note: "$134 annual; 1 brand, 1 user, 15 profiles",
        },
        {
          name: "Professional",
          price: 349,
          period: "month",
          unit: "flat",
          note: "$314 annual; 5 users, 25 profiles",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom",
        },
      ],
      starting_price: "$149 per month",
      source: "https://www.eclincher.com/pricing",
      price_at: {
        "1": {
          price: 149,
          plan: "Standard",
          note: "15 profiles, 1 user",
        },
        "10": {
          price: 149,
          plan: "Standard",
          note: "15 profiles, 1 user",
        },
        "50": {
          price: null,
          plan: null,
          note: "Professional max 40 profiles; Enterprise quote",
        },
        "100": {
          price: null,
          plan: null,
          note: "Professional max 40 profiles; Enterprise quote",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Brands; unlimited on Professional",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "Up to 100 posts",
      },
      media_library: {
        v: "yes",
        note: "Cloud storage on Professional+",
      },
      approvals: {
        v: "yes",
        note: "Professional plan and up",
      },
      team_members: {
        v: "yes",
      },
      social_inbox: {
        v: "yes",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Smart queues; Professional+",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "partial",
        note: "Link-in-bio tracking; Bitly integration",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
      },
      public_api: {
        v: "yes",
        note: "v5 REST; pricing table lists Enterprise only",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "app.eclincher.com/mcp; 43 tools",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth 2.0 with dynamic client registration",
      },
      api_keys: {
        v: "yes",
        note: "Up to 3 active keys",
      },
      claude_connector: {
        v: "unknown",
        note: "Vendor claims listing; URL not verified",
      },
      chatgpt_app: {
        v: "no",
        note: "Vendor says in review with OpenAI",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "no",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies and multi-brand teams that want publishing, inbox, monitoring and an MCP/API in one higher-priced suite.",
    sources: ["https://www.eclincher.com/pricing", "https://www.eclincher.com/", "https://eclincher.com/mcp", "https://www.eclincher.com/developers", "https://www.eclincher.com/articles/eclincher-mcp-server-where-to-use-it-and-how-to-connect", "https://eclincher.com/blog/eclincher-now-supports-bulk-uploading", "https://www.eclincher.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "kontentino",
    name: "Kontentino",
    website: "https://www.kontentino.com",
    summary: "Kontentino is a social media planning and collaboration tool built around content calendars and internal plus client approval workflows. It is aimed at agencies and brand teams and is known for client-facing approvals without a client login.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "Starter",
          price: 83,
          period: "month",
          unit: "flat",
          note: "$59 annual; 10 profiles, 3 users",
        },
        {
          name: "Standard",
          price: 179,
          period: "month",
          unit: "flat",
          note: "$131 annual; 40 profiles, 10 users",
        },
        {
          name: "Pro",
          price: 323,
          period: "month",
          unit: "flat",
          note: "$239 annual; unlimited profiles, analytics",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom",
        },
      ],
      starting_price: "$83 per month ($59 billed annually)",
      source: "https://www.kontentino.com/pricing/",
      price_at: {
        "1": {
          price: 83,
          plan: "Starter",
          note: "10 profiles; also listed as €69",
        },
        "10": {
          price: 83,
          plan: "Starter",
          note: "10 profiles",
        },
        "50": {
          price: 323,
          plan: "Pro",
          note: "Unlimited profiles; Standard caps at 40",
        },
        "100": {
          price: 323,
          plan: "Pro",
          note: "Unlimited profiles",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "Calendar, list, grid, kanban views",
      },
      cross_posting: {
        v: "yes",
        note: "Schedule across platforms in bulk",
      },
      per_channel_captions: {
        v: "unknown",
        note: "'Post versions' on Standard; unclear",
      },
      first_comment: {
        v: "yes",
        note: "Per help centre",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
        note: "Brand Hub on Standard",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "unknown",
        note: "Bulk scheduling; CSV not documented",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Internal and client, multi-level",
      },
      team_members: {
        v: "yes",
      },
      social_inbox: {
        v: "unknown",
        note: "Not on site; competitors say none",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Pro plan or add-on",
      },
      tracked_links: {
        v: "unknown",
        note: "Free UTM builder only",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "Captions, translation, images",
      },
      public_api: {
        v: "unknown",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "no",
        note: "None found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "no",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies whose bottleneck is client approval and collaboration rather than automation or integrations.",
    sources: ["https://www.kontentino.com/pricing/", "https://www.kontentino.com/", "https://www.kontentino.com/social-media-publishing-tool/", "https://help.kontentino.com/en/articles/12523039-key-features-and-benefits-of-kontentino", "https://www.kontentino.com/llms.txt"],
    checked: "2026-12-03",
  },
  {
    key: "statusbrew",
    name: "Statusbrew",
    website: "https://statusbrew.com",
    summary: "Statusbrew is a social media management platform combining publishing, a unified inbox with rule-based moderation, approvals and reporting. It is aimed at mid-size brands and agencies and is known for its engagement inbox and team workflows.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "Lite",
          price: 89,
          period: "month",
          unit: "flat",
          note: "$69 annual; 1 user, 5 profiles",
        },
        {
          name: "Standard",
          price: 179,
          period: "month",
          unit: "flat",
          note: "$129 annual; 3 users, 10 profiles",
        },
        {
          name: "Premium",
          price: 299,
          period: "month",
          unit: "flat",
          note: "$229 annual; 6 users, 15 profiles, approvals",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom; Insights API, MCP, SSO",
        },
        {
          name: "Agency",
          price: 49,
          period: "month",
          unit: "per client",
          note: "From $49 per client",
        },
      ],
      starting_price: "$89 per month (1 user, 5 profiles)",
      source: "https://statusbrew.com/pricing",
      price_at: {
        "1": {
          price: 89,
          plan: "Lite",
          note: "5 profiles, 1 user",
        },
        "10": {
          price: 179,
          plan: "Standard",
          note: "10 profiles, 3 users",
        },
        "50": {
          price: null,
          plan: null,
          note: "Premium caps at 15; extra profile price not listed",
        },
        "100": {
          price: null,
          plan: null,
          note: "Premium caps at 15; Enterprise quote",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "List, weekly, monthly, grid",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
      },
      first_comment: {
        v: "yes",
        note: "Not for Stories",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Spaces; post groups",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Premium plan and up",
      },
      team_members: {
        v: "yes",
      },
      social_inbox: {
        v: "yes",
      },
      evergreen_recycling: {
        v: "unknown",
        note: "Post recycler page exists; not confirmed",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Standard plan and up",
      },
      tracked_links: {
        v: "partial",
        note: "UTM links; Bitly integration",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "unknown",
        note: "AI sentiment only confirmed",
      },
      public_api: {
        v: "partial",
        note: "Insights API on Enterprise",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "api.statusbrew.com/_mcp; $100 add-on",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth 2.0",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
        note: "Custom connector setup documented",
      },
      chatgpt_app: {
        v: "unknown",
        note: "MCP works with ChatGPT",
      },
      llms_txt: {
        v: "no",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "no",
        note: "Not on integrations page",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Brands and agencies that need an engagement inbox with moderation rules alongside team publishing.",
    sources: ["https://statusbrew.com/pricing", "https://napoleoncat.com/blog/statusbrew-pricing/", "https://statusbrew.com/integrations", "https://statusbrew.com/publish", "https://statusbrew.com/mcp", "https://statusbrew.com/help/articles/using-statusbrew-via-mcp-with-ai-tools", "https://statusbrew.com/help/articles/schedule-first-comment", "https://statusbrew.com/help/articles/bulk-scheduling"],
    checked: "2026-12-03",
  },
  {
    key: "promorepublic",
    name: "PromoRepublic",
    website: "https://promorepublic.com",
    summary: "PromoRepublic is a local marketing platform for multi-location brands and franchises, combining social publishing, listings, reviews and AI agents. It is sold to franchise systems and agencies and priced per location on quote.",
    pricing: {
      free_plan: false,
      trial: "No free trial listed; paid pilots available",
      billing_unit: null,
      plans: [
        {
          name: "Build",
          price: null,
          period: "month",
          unit: "per location",
          note: "Quote only",
        },
        {
          name: "Grow",
          price: null,
          period: "month",
          unit: "per location",
          note: "Quote only; adds listings",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "per location",
          note: "Quote; implementation fee",
        },
      ],
      starting_price: "Custom",
      source: "https://promorepublic.com/en/pricing.php",
      price_at: {
        "1": {
          price: null,
          plan: null,
          note: "Quote only, priced per location",
        },
        "10": {
          price: null,
          plan: null,
          note: "Quote only, priced per location",
        },
        "50": {
          price: null,
          plan: null,
          note: "Quote only, priced per location",
        },
        "100": {
          price: null,
          plan: null,
          note: "Quote only, priced per location",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "no",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
        note: "Across channels and locations",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Multi-brand, multi-location",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
        note: "DAM",
      },
      approvals: {
        v: "yes",
      },
      team_members: {
        v: "yes",
        note: "Role-based permissions",
      },
      social_inbox: {
        v: "yes",
        note: "Reviews and inbox",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Composer",
      },
      public_api: {
        v: "unknown",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "Per-account URL; enabled by CSM",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth 2.0",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
        note: "Custom connector setup documented",
      },
      chatgpt_app: {
        v: "unknown",
        note: "MCP via ChatGPT custom connector",
      },
      llms_txt: {
        v: "no",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "no",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Franchise and multi-location brands that need brand-controlled local social, listings and reviews in one contract.",
    sources: ["https://promorepublic.com/en/pricing.php", "https://promorepublic.com/en/", "https://help.promorepublic.com/en/articles/118513-supported-social-media", "https://help.promorepublic.com/en/articles/15040799-connecting-claude-or-chatgpt-to-promorepublic", "https://www.g2.com/products/promorepublic/features"],
    checked: "2026-12-03",
  },
  {
    key: "fedica",
    name: "Fedica",
    website: "https://fedica.com",
    summary: "Fedica (formerly Tweepsmap) is a publishing, analytics and audience-research platform covering 15 social networks including Bluesky, Mastodon and Telegram. It is used by creators, small teams and researchers and is known for X thread scheduling and follower analytics.",
    pricing: {
      free_plan: true,
      trial: "No trial stated; free plan available",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "12 accounts, 10 scheduled posts",
        },
        {
          name: "Publish",
          price: 15,
          period: "month",
          unit: "flat",
          note: "$10 annual; 15 accounts, 1 user",
        },
        {
          name: "Grow",
          price: 29,
          period: "month",
          unit: "flat",
          note: "$19 annual",
        },
        {
          name: "Research",
          price: 129,
          period: "month",
          unit: "flat",
          note: "$79 annual; unlimited users",
        },
        {
          name: "Custom",
          price: null,
          period: "month",
          unit: "flat",
          note: "Contact sales",
        },
      ],
      starting_price: "$15 per month ($10 billed annually)",
      source: "https://fedica.com/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "Free plan: 12 accounts, 10 scheduled posts at once",
        },
        "10": {
          price: 0,
          plan: "Free",
          note: "12 accounts, one per platform",
        },
        "50": {
          price: null,
          plan: null,
          note: "Paid plans cap at 15 accounts; Custom quote",
        },
        "100": {
          price: null,
          plan: null,
          note: "Paid plans cap at 15 accounts; Custom quote",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Mastodon", "Google Business Profile", "PeerTube", "Pixelfed", "Tumblr"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Custom post per platform from one draft",
      },
      first_comment: {
        v: "yes",
        note: "Facebook, Instagram, LinkedIn, TikTok",
      },
      x_threads: {
        v: "yes",
      },
      youtube_thumbnails: {
        v: "unknown",
        note: "Blog title mentions thumbnails; unverified",
      },
      account_groups: {
        v: "unknown",
        note: "Team accounts per client",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "partial",
        note: "Team review; RSS pending-review queue",
      },
      team_members: {
        v: "yes",
        note: "Unlimited on Research",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "unknown",
        note: "Queues/pipelines; recycling not documented",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
      },
      public_api: {
        v: "yes",
        note: "api.fedica.com/v1; premium plans",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.fedica.com/mcp; paid plans",
      },
      agent_oauth: {
        v: "yes",
        note: "Browser login then approve",
      },
      api_keys: {
        v: "yes",
        note: "Bearer token; IP restrictions",
      },
      claude_connector: {
        v: "yes",
        note: "Per Fedica setup page",
      },
      chatgpt_app: {
        v: "unknown",
        note: "MCP setup page for ChatGPT",
      },
      llms_txt: {
        v: "no",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "no",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Creators and small teams posting to many networks, including Bluesky, Mastodon and Telegram, on a low budget with API and MCP access.",
    sources: ["https://fedica.com/pricing", "https://fedica.com/", "https://fedica.com/blog/first-comment-auto-publish-bluesky-mentions-custom-links-rss-approval-queue/", "https://fedica.com/blog/fedica-mcp-analytics-api-bulk-alt-text/", "https://fedica.com/social-media/fedica-api", "https://fedica.com/social-media/claude-mcp"],
    checked: "2026-12-03",
  },
  {
    key: "sked-social",
    name: "Sked Social",
    website: "https://skedsocial.com",
    summary: "Sked Social is an Instagram-first social media management platform with scheduling, approvals, a social inbox, analytics and social listening. It is aimed at in-house marketing teams, agencies and multi-location brands and is known for visual Instagram planning and approval workflows.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "Grow",
          price: 69,
          period: "month",
          unit: "flat",
          note: "6 profiles, 3 users; $58/mo billed annually",
        },
        {
          name: "Accelerate",
          price: 249,
          period: "month",
          unit: "flat",
          note: "10 profiles, 6 users; $208/mo billed annually",
        },
        {
          name: "Custom",
          price: null,
          period: "month",
          unit: "flat",
          note: "Quote only; volume from 50 accounts",
        },
      ],
      starting_price: "$69 per month (6 profiles, 3 users)",
      source: "https://skedsocial.com/pricing",
      price_at: {
        "1": {
          price: 69,
          plan: "Grow",
          note: "6 profiles included; monthly billing",
        },
        "10": {
          price: 101,
          plan: "Grow",
          note: "$69 + 4 extra profiles × $8",
        },
        "50": {
          price: 421,
          plan: "Grow",
          note: "$69 + 44 × $8; custom volume pricing from 50",
        },
        "100": {
          price: 821,
          plan: "Grow",
          note: "$69 + 94 × $8; custom volume pricing from 50",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "unknown",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile", "Snapchat (notification-based)"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Instagram, Facebook, LinkedIn",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Brands/workspaces; volume pricing per brand",
      },
      drafts: {
        v: "yes",
        note: "Post statuses and drafts",
      },
      bulk_csv: {
        v: "unknown",
        note: "Bulk editing yes; CSV not mentioned",
      },
      media_library: {
        v: "yes",
      },
      approvals: {
        v: "yes",
        note: "Internal/external on Accelerate and up",
      },
      team_members: {
        v: "yes",
        note: "3 users on Grow",
      },
      social_inbox: {
        v: "yes",
        note: "IG, FB, TikTok, LinkedIn, GBP reviews",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "partial",
        note: "Link-in-bio click tracking only",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "partial",
        note: "Pixel on link-in-bio page",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "partial",
        note: "AI post-analysis summaries",
      },
      ai_writing: {
        v: "yes",
        note: "AI captions and brand voice kit",
      },
      public_api: {
        v: "unknown",
        note: "No public API docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "app-mcp.skedsocial.com/mcp; full access add-on",
      },
      agent_oauth: {
        v: "yes",
        note: "Each user authorises agent via OAuth",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
        note: "Claude supported; directory listing unstated",
      },
      chatgpt_app: {
        v: "unknown",
        note: "ChatGPT supported; listing unstated",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "yes",
        note: "page.md twins for site pages",
      },
      agent_skill: {
        v: "unknown",
        note: "Mentions shared skills, no published skill",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "Push content into collections",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Marketing teams and agencies that need Instagram-centric planning with approval workflows and an inbox at a flat team price.",
    sources: ["https://skedsocial.com/pricing", "https://skedsocial.com/pricing.md", "https://skedsocial.com/integrations.md", "https://skedsocial.com/llms.txt", "https://skedsocial.com/features/mcp.md", "https://zapier.com/apps/sked-social/integrations"],
    checked: "2026-12-03",
  },
  {
    key: "hookle",
    name: "Hookle",
    website: "https://www.hookle.net",
    summary: "Hookle is a mobile-first, AI-assisted social media scheduling app for small business owners. It is known for simplicity, daily AI post suggestions and a low-cost Premium plan.",
    pricing: {
      free_plan: true,
      trial: "14-day free trial on Premium (third-party listing)",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "3 accounts, 5 queued posts; third-party figures",
        },
        {
          name: "Premium",
          price: 9.99,
          period: "month",
          unit: "flat",
          note: "20 accounts; $4.99/mo billed annually; third-party figures",
        },
      ],
      starting_price: "$9.99 per month (Premium, monthly)",
      source: "https://www.capterra.com/p/203511/Hookle/pricing/",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "3 accounts, 5 queued posts; Capterra figures",
        },
        "10": {
          price: 9.99,
          plan: "Premium",
          note: "20 accounts; Capterra figures",
        },
        "50": {
          price: null,
          plan: null,
          note: "Max 20 accounts on any plan (Capterra)",
        },
        "100": {
          price: null,
          plan: null,
          note: "Max 20 accounts on any plan (Capterra)",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "unknown",
      },
      cross_posting: {
        v: "yes",
        note: "Post to all socials at once",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "unknown",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Simple stats and smart tips",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI posts, images and daily suggestions",
      },
      public_api: {
        v: "unknown",
        note: "No API found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "unknown",
        note: "None found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "unknown",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Solo small-business owners who want to schedule posts from their phone with AI help at a very low price.",
    sources: ["https://www.hookle.net/", "https://www.hookle.net/pricing", "https://www.capterra.com/p/203511/Hookle/pricing/", "https://apps.apple.com/app/id1330557977"],
    checked: "2026-12-03",
  },
  {
    key: "radaar",
    name: "RADAAR",
    website: "https://www.radaar.io",
    summary: "RADAAR is an all-in-one social media management platform covering publishing, a social inbox, monitoring, analytics, a link shortener and task management. It targets small businesses and agencies and is known for a wide channel list and low entry pricing.",
    pricing: {
      free_plan: null,
      trial: "14-day free trial, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "Basic",
          price: 4.99,
          period: "month",
          unit: "flat",
          note: "3 profiles, 1 user",
        },
        {
          name: "Standard",
          price: 9.99,
          period: "month",
          unit: "flat",
          note: "6 profiles, 3 users",
        },
        {
          name: "Professional",
          price: 29.99,
          period: "month",
          unit: "flat",
          note: "12 profiles, 6 users",
        },
        {
          name: "Advanced",
          price: 149.99,
          period: "month",
          unit: "flat",
          note: "24 profiles, unlimited users",
        },
        {
          name: "Enterprise",
          price: 749.99,
          period: "month",
          unit: "flat",
          note: "Starting at; custom integrations",
        },
      ],
      starting_price: "$4.99 per month (3 profiles, 1 user)",
      source: "https://www.radaar.io/pricing-93/",
      price_at: {
        "1": {
          price: 4.99,
          plan: "Basic",
          note: "3 profiles, 1 user",
        },
        "10": {
          price: 29.99,
          plan: "Professional",
          note: "12 profiles",
        },
        "50": {
          price: null,
          plan: null,
          note: "Max 24 profiles listed; Enterprise limit not stated",
        },
        "100": {
          price: null,
          plan: null,
          note: "Max 24 profiles listed; Enterprise limit not stated",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Mastodon", "Vimeo", "Google Business Profile", "WordPress", "Medium", "Tumblr", "Twilio SMS", "Twilio WhatsApp Business", "Netgsm SMS", "Outgoing webhook"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Chain Comments for Instagram",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Brands and workspaces",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "yes",
        note: "Bulk upload 120-480 posts by plan",
      },
      media_library: {
        v: "yes",
        note: "Content pool plus stock libraries",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "3 users from Standard",
      },
      social_inbox: {
        v: "yes",
        note: "Standard and up",
      },
      evergreen_recycling: {
        v: "partial",
        note: "Recurring posts; limits per user review",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Standard and up",
      },
      tracked_links: {
        v: "yes",
        note: "URL shortener, custom domains",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assistant on all plans",
      },
      public_api: {
        v: "partial",
        note: "Incoming webhooks and JS SDK; no REST docs found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.radaar.io, 80+ tools",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth 2.0 with metadata discovery",
      },
      api_keys: {
        v: "yes",
        note: "My Account > Credentials",
      },
      claude_connector: {
        v: "partial",
        note: "Directory listing under Anthropic review",
      },
      chatgpt_app: {
        v: "partial",
        note: "Pending OpenAI review; custom connector works",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "yes",
        note: "SKILL.md files in radaar-agent-plugin",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "yes",
        note: "Create Content action via incoming webhook",
      },
      make: {
        v: "unknown",
        note: "Albato and Pabbly listed; Make not",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "yes",
        note: "Incoming and outgoing",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Budget-conscious small teams and agencies that want many channels, an inbox and an MCP server in one low-priced tool.",
    sources: ["https://www.radaar.io/", "https://www.radaar.io/pricing-93/", "https://radaar.io/integrations-3796", "https://www.radaar.io/resources-121/knowledge-base-538/does-radaar-support-model-context-protocol-mcp-19455/", "https://github.com/radaario/radaar-agent-plugin", "https://zapier.com/apps/radaar/integrations", "https://www.radaar.io/features-38/scheduler-159/chain-comments-2215/", "https://www.radaar.io/resources-121/knowledge-base-538/which-platforms-does-radaar-support-5823"],
    checked: "2026-12-03",
  },
  {
    key: "creasquare",
    name: "Creasquare",
    website: "https://www.creasquare.io",
    summary: "Creasquare combines a social media scheduler with a Creative Studio for designing posts and an AI caption writer. It is aimed at small businesses and creators and is known for bundling design templates and royalty-free media with scheduling.",
    pricing: {
      free_plan: true,
      trial: "14-day free trial on paid plans",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "Up to 3 accounts, 500 AI words",
        },
        {
          name: "Basic",
          price: 24.9,
          period: "month",
          unit: "flat",
          note: "5 accounts; $17.4/mo billed yearly",
        },
        {
          name: "Professional",
          price: 49.9,
          period: "month",
          unit: "flat",
          note: "10 accounts; $34.9/mo billed yearly",
        },
        {
          name: "Team",
          price: 79.9,
          period: "month",
          unit: "flat",
          note: "20 accounts; $55.9/mo billed yearly",
        },
        {
          name: "Enterprise & Agencies",
          price: 199,
          period: "month",
          unit: "flat",
          note: "Starting at; more than 20 accounts",
        },
      ],
      starting_price: "$24.90 per month (5 accounts)",
      source: "https://www.creasquare.io/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "Up to 3 accounts, scheduling included",
        },
        "10": {
          price: 49.9,
          plan: "Professional",
          note: "10 accounts",
        },
        "50": {
          price: null,
          plan: null,
          note: "Over 20 accounts: Enterprise, custom from $199",
        },
        "100": {
          price: null,
          plan: null,
          note: "Over 20 accounts: Enterprise, custom from $199",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "no",
      linkedin: "yes",
      threads: "no",
      bluesky: "no",
      pinterest: "no",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
        note: "Batch publish everywhere",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "no",
        note: "X not supported",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Workspace management on Professional",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
        note: "Creative Studio assets and brand kit",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "Invites limited on Basic, unlimited above",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "partial",
        note: "Listed as coming soon",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI caption writer, AI word quotas",
      },
      public_api: {
        v: "unknown",
        note: "No API found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "unknown",
        note: "None found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "unknown",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small businesses that want design templates, AI captions and scheduling for Instagram, TikTok, Facebook, LinkedIn and YouTube in one tool.",
    sources: ["https://www.creasquare.io/", "https://www.creasquare.io/pricing", "https://www.capterra.com/p/267523/Creasquare/"],
    checked: "2026-12-03",
  },
  {
    key: "storefries",
    name: "Storefries",
    website: "https://storefries.com",
    summary: "Storefries is a local-marketing platform that bundles social media scheduling with review management, Google Business Profile listings, local keyword tracking and an AI brand agent. It is aimed at multi-location businesses and franchises.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial, no credit card",
      billing_unit: "per workspace",
      plans: [
        {
          name: "Basic",
          price: 12,
          period: "month",
          unit: "flat",
          note: "2 workspaces, 3 users, 10 accounts; $9/mo yearly",
        },
        {
          name: "Growth Pro",
          price: 29,
          period: "month",
          unit: "flat",
          note: "5 workspaces, 5 users, 25 accounts; $25/mo yearly",
        },
        {
          name: "Agency",
          price: null,
          period: "month",
          unit: "flat",
          note: "Page shows $10000; likely formatting error",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom; white label, 100+ locations",
        },
      ],
      starting_price: "$12 per month (2 workspaces, 10 accounts)",
      source: "https://storefries.com/pricing.html",
      price_at: {
        "1": {
          price: 12,
          plan: "Basic",
          note: "10 accounts",
        },
        "10": {
          price: 12,
          plan: "Basic",
          note: "10 accounts",
        },
        "50": {
          price: null,
          plan: null,
          note: "Agency price unclear ($10000 listed); Enterprise custom",
        },
        "100": {
          price: null,
          plan: null,
          note: "Enterprise only, custom pricing",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "unknown",
      tiktok: "unknown",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "unknown",
      bluesky: "unknown",
      pinterest: "unknown",
      telegram: "unknown",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "120 posts on Basic, unlimited above",
      },
      content_calendar: {
        v: "yes",
        note: "Calendar view from Growth Pro",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Workspaces and locations",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
        note: "5 GB on Basic, unlimited above",
      },
      approvals: {
        v: "yes",
        note: "Roles and approval flows",
      },
      team_members: {
        v: "yes",
        note: "3 users on Basic",
      },
      social_inbox: {
        v: "partial",
        note: "AI Unified Inbox, review-focused, Growth Pro+",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Growth Pro and up",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "Storefries AI prompts, AI Brand Agent",
      },
      public_api: {
        v: "unknown",
        note: "Third-party integration on Agency only",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "unknown",
        note: "None found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "unknown",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Multi-location local businesses that want social posting, reviews and Google Business Profile management in one dashboard.",
    sources: ["https://storefries.com/", "https://storefries.com/pricing.html", "https://postiz.com/compare/socialpilot/storefries", "https://www.softwareadvice.com/marketing/storefries-profile"],
    checked: "2026-12-03",
  },
  {
    key: "socialkiwi",
    name: "SocialKiwi",
    website: "https://socialkiwi.co",
    summary: "SocialKiwi is a lightweight scheduling tool from a solo founder for Instagram, TikTok and X. It is aimed at creators and small businesses who want a simple calendar and AI assistant at a low price.",
    pricing: {
      free_plan: true,
      trial: "7-day free trial on Pro",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "1 Social Set, 5 posts/month, 15 AI tokens",
        },
        {
          name: "Pro",
          price: 18,
          period: "month",
          unit: "flat",
          currency: "EUR",
          note: "Priced in EUR (18 EUR); 2 Social Sets, +9 EUR per extra set",
        },
      ],
      starting_price: "18 EUR per month (Pro; USD price not shown)",
      source: "https://socialkiwi.co/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "1 Social Set, 5 scheduled posts/month",
        },
        "10": {
          price: null,
          plan: null,
          note: "Social Sets hold one account per network; channel count not stated",
        },
        "50": {
          price: null,
          plan: null,
          note: "Social Sets hold one account per network; channel count not stated",
        },
        "100": {
          price: null,
          plan: null,
          note: "Social Sets hold one account per network; channel count not stated",
        },
      },
      price_currency: "EUR",
    },
    channels: {
      youtube: "no",
      tiktok: "yes",
      instagram: "yes",
      facebook: "no",
      x: "yes",
      linkedin: "no",
      threads: "no",
      bluesky: "no",
      pinterest: "no",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
      },
      cross_posting: {
        v: "yes",
        note: "Social Sets group one account per network",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "no",
        note: "YouTube not supported",
      },
      account_groups: {
        v: "yes",
        note: "Social Sets",
      },
      drafts: {
        v: "unknown",
        note: "Third-party table says no",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "no",
        note: "Teams listed as coming soon",
      },
      social_inbox: {
        v: "no",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "no",
        note: "Analytics listed as coming soon",
      },
      tracked_links: {
        v: "no",
        note: "Bio Link coming soon",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI Assistant, token-based",
      },
      public_api: {
        v: "unknown",
        note: "None found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "unknown",
        note: "None found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "unknown",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Creators who only post to Instagram, TikTok and X and want the simplest possible scheduler.",
    sources: ["https://socialkiwi.co/pricing", "https://alternativeto.net/software/socialkiwi/about", "https://postiz.com/compare/socialkiwi/socialpilot"],
    checked: "2026-12-03",
  },
  {
    key: "sociality",
    name: "Sociality.io",
    website: "https://sociality.io",
    summary: "Sociality.io is a social media management suite with publishing, an engagement inbox, analytics, competitor analysis and listening, plus a credit-based MCP server for AI agents. It is aimed at agencies and mid-size brands and is known for reporting and competitor tracking.",
    pricing: {
      free_plan: true,
      trial: "14-day free trial on Dashboard plans, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "MCP Starter",
          price: 0,
          period: "month",
          unit: "flat",
          note: "MCP only; 1,000 one-time credits",
        },
        {
          name: "MCP Growth",
          price: 49,
          period: "month",
          unit: "flat",
          note: "MCP only; 2,000 credits",
        },
        {
          name: "Pro",
          price: 99,
          period: "month",
          unit: "flat",
          note: "1 user, 10 pages; $83/mo billed annually",
        },
        {
          name: "Business",
          price: 199,
          period: "month",
          unit: "flat",
          note: "Unlimited users, 15 pages; $166/mo annually",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Contact sales; enhanced API",
        },
      ],
      starting_price: "$99 per month (Pro dashboard; MCP-only from $49)",
      source: "https://sociality.io/pricing/",
      price_at: {
        "1": {
          price: 99,
          plan: "Pro",
          note: "10 pages, 1 user",
        },
        "10": {
          price: 99,
          plan: "Pro",
          note: "10 pages, 1 user",
        },
        "50": {
          price: 636.5,
          plan: "Business",
          note: "$199 + 35 × $12.5; table shows $15",
        },
        "100": {
          price: 1261.5,
          plan: "Business",
          note: "$199 + 85 × $12.5; table shows $15",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "no",
      bluesky: "no",
      pinterest: "no",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "Weekly, monthly, agenda views",
      },
      cross_posting: {
        v: "yes",
        note: "Compose once, queue across pages",
      },
      per_channel_captions: {
        v: "unknown",
        note: "Native previews only stated",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "partial",
        note: "Thumbnails field; YouTube not named",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "yes",
        note: "Business plan and up",
      },
      team_members: {
        v: "yes",
        note: "Unlimited users on Business",
      },
      social_inbox: {
        v: "yes",
        note: "Engagement inbox",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
        note: "Competitor analysis reports",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "unknown",
      },
      public_api: {
        v: "yes",
        note: "REST at docs.sociality.io; enhanced API on Enterprise",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "yes",
        note: "api.sociality.io/mcp, credit-based",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth 2.0 on connect",
      },
      api_keys: {
        v: "unknown",
        note: "Auth method not named in docs",
      },
      claude_connector: {
        v: "yes",
        note: "Listed in Claude connector directory",
      },
      chatgpt_app: {
        v: "yes",
        note: "Official ChatGPT plugin per docs",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "no",
        note: "Only third-party CLIs documented",
      },
      zapier: {
        v: "unknown",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies and brand teams that want competitor analytics and reporting alongside publishing, or AI agents that need social data via MCP.",
    sources: ["https://sociality.io/pricing/", "https://sociality.io/docs", "https://sociality.io/docs/capabilities/supported-channels", "https://docs.sociality.io/", "https://sociality.io/blog/deep-dive-publish-module/", "https://sociality.io/faqs/3835178-introduction-publish-101"],
    checked: "2026-12-03",
  },
  {
    key: "followr",
    name: "Followr",
    website: "https://followr.ai",
    summary: "Followr is an AI-centred social media management platform that generates posts, images, short videos and avatars alongside scheduling and analytics. It targets individuals, small businesses and agencies and is known for its AI creative studio.",
    pricing: {
      free_plan: false,
      trial: "Trial offered; length not stated (third-party listing)",
      billing_unit: "per user",
      plans: [
        {
          name: "Pro",
          price: 12,
          period: "month",
          unit: "flat",
          note: "2 users, 2 companies; third-party figures",
        },
        {
          name: "Team",
          price: 25,
          period: "month",
          unit: "flat",
          note: "10 users, 10 companies; third-party figures",
        },
        {
          name: "Agency",
          price: 65,
          period: "month",
          unit: "flat",
          note: "30 users, 30 companies; third-party figures",
        },
        {
          name: "Enterprise",
          price: 260,
          period: "month",
          unit: "flat",
          note: "100 users, 100 companies; third-party figures",
        },
      ],
      starting_price: "$12 per month (Pro; official page not readable)",
      source: "https://aisotools.com/pricing/followr",
      price_at: {
        "1": {
          price: 14,
          plan: "Pro",
          note: "2 company sets; Capterra figure, sources disagree",
        },
        "10": {
          price: null,
          plan: null,
          note: "Limits per company set; channel count not stated",
        },
        "50": {
          price: null,
          plan: null,
          note: "Limits per company set; channel count not stated",
        },
        "100": {
          price: null,
          plan: null,
          note: "Limits per company set; channel count not stated",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "unknown",
      bluesky: "unknown",
      pinterest: "yes",
      telegram: "unknown",
      other: ["Medium (per third-party listings)"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "Drag-and-drop calendar (third party)",
      },
      cross_posting: {
        v: "yes",
        note: "Third-party listing",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Companies / social sets per plan",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "2 to 100 users by plan",
      },
      social_inbox: {
        v: "unknown",
        note: "Sources conflict",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI text, images, video, avatars",
      },
      public_api: {
        v: "unknown",
        note: "None found",
      },
      openapi_spec: {
        v: "unknown",
      },
      mcp_server: {
        v: "unknown",
        note: "None found",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "unknown",
      },
      claude_connector: {
        v: "unknown",
      },
      chatgpt_app: {
        v: "unknown",
      },
      llms_txt: {
        v: "no",
        note: "/llms.txt returns app shell",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "unknown",
      },
      cli: {
        v: "unknown",
      },
      zapier: {
        v: "unknown",
        note: "No Zapier listing found",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "unknown",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small teams and agencies that want AI-generated text, image and video content with scheduling built in.",
    sources: ["https://followr.ai/pricing", "https://aisotools.com/pricing/followr", "https://postiz.com/compare/followr/radaar", "https://www.capterra.com/p/10016075/Followr/"],
    checked: "2026-12-03",
  },
  {
    key: "social-champ",
    name: "Social Champ",
    website: "https://www.socialchamp.com",
    summary: "Social Champ is a social media management platform covering publishing, a social inbox, analytics, social listening and AI content tools across 12 networks. It is aimed at agencies and marketing teams and is known for per-profile pricing, approval workflows and a developer API plus MCP server.",
    pricing: {
      free_plan: true,
      trial: "Trial length not stated; 15-day money-back guarantee",
      billing_unit: "per channel",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "3 accounts, 15 scheduled posts, 1 user",
        },
        {
          name: "Starter",
          price: 5,
          period: "month",
          unit: "per channel",
          note: "$3 for first 3 months; 1 user",
        },
        {
          name: "Growth",
          price: 9,
          period: "month",
          unit: "per channel",
          note: "$5.40 for first 3 months; unlimited users",
        },
        {
          name: "Standard",
          price: 29,
          period: "month",
          unit: "flat",
          note: "6 accounts, 2 users; intro discount first 3 months",
        },
        {
          name: "Professional",
          price: 59,
          period: "month",
          unit: "flat",
          note: "12 accounts, 5 users, 3 workspaces",
        },
        {
          name: "Agency",
          price: 149,
          period: "month",
          unit: "flat",
          note: "30 accounts, unlimited users, API keys",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom quote",
        },
      ],
      starting_price: "$5 per social profile per month",
      source: "https://www.socialchamp.com/pricing/",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "3 accounts, 15 scheduled posts",
        },
        "10": {
          price: 49,
          plan: "Standard",
          note: "$29 for 6 + 4 × $5",
        },
        "50": {
          price: 160,
          plan: "Starter",
          note: "Graduated tiers: 10×$5+10×$4+20×$3+10×$1",
        },
        "100": {
          price: 210,
          plan: "Starter",
          note: "Graduated tiers: 10×$5+10×$4+20×$3+60×$1",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile", "Mastodon", "WhatsApp Business"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "Schedule, queue, AI-suggested best time",
      },
      content_calendar: {
        v: "yes",
        note: "List, month, week, grid views",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "yes",
        note: "Instagram documented; also via CSV",
      },
      x_threads: {
        v: "yes",
        note: "Up to 14 replies after first tweet",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "Custom thumbnail for YouTube videos and Shorts",
      },
      account_groups: {
        v: "yes",
        note: "Workspaces per client",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "Limits by plan; 15 on Free",
      },
      media_library: {
        v: "yes",
        note: "Storage quota per plan",
      },
      approvals: {
        v: "yes",
        note: "Single-step Standard; multi-step Professional+",
      },
      team_members: {
        v: "yes",
      },
      social_inbox: {
        v: "yes",
        note: "Comments, DMs, reviews",
      },
      evergreen_recycling: {
        v: "yes",
        note: "Recycling limits per plan",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Basic on Free, advanced on paid",
      },
      tracked_links: {
        v: "partial",
        note: "Via Bitly integration",
      },
      revenue_attribution: {
        v: "no",
        note: "Not listed",
      },
      conversion_tracking: {
        v: "no",
        note: "Not listed; GA4 integration only",
      },
      outlier_research: {
        v: "no",
        note: "Competitor analysis only",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "yes",
        note: "Champ AI / Content Wizard credits",
      },
      public_api: {
        v: "yes",
        note: "REST; API keys on Agency plan",
      },
      openapi_spec: {
        v: "yes",
        note: "OpenAPI-powered reference and playground",
      },
      mcp_server: {
        v: "yes",
        note: "mcp.socialchamp.com, 41 tools",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth2 authorize/token flow or API key",
      },
      api_keys: {
        v: "yes",
        note: "Agency plan; 10 active keys",
      },
      claude_connector: {
        v: "unknown",
        note: "Custom connector docs; directory listing not found",
      },
      chatgpt_app: {
        v: "unknown",
        note: "Manual MCP connection documented",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "yes",
        note: "pricing.md for agents",
      },
      agent_skill: {
        v: "no",
        note: "Not mentioned",
      },
      cli: {
        v: "no",
        note: "Not mentioned",
      },
      zapier: {
        v: "yes",
        note: "Triggers for scheduled, sent, failed posts",
      },
      make: {
        v: "no",
        note: "Not listed",
      },
      n8n: {
        v: "no",
        note: "Not listed",
      },
      webhooks: {
        v: "unknown",
        note: "Only Zapier triggers documented",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Agencies and marketing teams that want inbox, listening and approvals alongside scheduling at per-profile prices.",
    sources: ["https://www.socialchamp.com/pricing/", "https://www.socialchamp.com/features/", "https://www.socialchamp.com/integrations/", "https://www.socialchamp.com/developers/", "https://www.socialchamp.com/llms.txt", "https://help.socialchamp.com/knowledge-base/publish/schedule-twitter-threads/", "https://help.socialchamp.com/knowledge-base/publish/add-video-thumbnails/", "https://developers.socialchamp.com/docs/integrations/claude", "https://zapier.com/apps/social-champ/integrations", "https://www.socialchamp.com/pricing.md"],
    checked: "2026-12-03",
  },
  {
    key: "socialpika",
    name: "SocialPika",
    website: "https://www.socialpika.com",
    summary: "SocialPika is a simple social media scheduler for freelancers, small businesses and small marketing teams. It is known for a free tier, Canva integration and a low-cost paid plan; its own site is JavaScript-rendered so details below come from third-party listings.",
    pricing: {
      free_plan: true,
      trial: null,
      billing_unit: "flat",
      plans: [
        {
          name: "Basic (Free)",
          price: 0,
          period: "month",
          unit: "flat",
          note: "5 accounts, 15 posts/month",
        },
        {
          name: "Organic",
          price: 10.8,
          period: "month",
          unit: "flat",
          note: "5 accounts, 50 posts, 2 brands; third-party figure",
        },
        {
          name: "Growth",
          price: 34.8,
          period: "month",
          unit: "flat",
          note: "10 accounts, 1 team member; third-party figure",
        },
      ],
      starting_price: "$10.80 per month (Organic)",
      source: "https://onlysocial.io/socialpika-alternatives",
      price_at: {
        "1": {
          price: 0,
          plan: "Basic (Free)",
          note: "5 accounts, 15 posts/month; third-party figure",
        },
        "10": {
          price: 34.8,
          plan: "Growth",
          note: "10 accounts; third-party figure (onlysocial.io)",
        },
        "50": {
          price: null,
          plan: null,
          note: "No plan above 10 accounts listed",
        },
        "100": {
          price: null,
          plan: null,
          note: "No plan above 10 accounts listed",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "no",
      tiktok: "no",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "no",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: ["Google Business Profile"],
    },
    features: {
      scheduling: {
        v: "yes",
      },
      content_calendar: {
        v: "yes",
        note: "Visual scheduler; sources conflict on views",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "no",
        note: "No YouTube channel",
      },
      account_groups: {
        v: "yes",
        note: "2 brands on paid plans",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "partial",
        note: "Bulk posting; CSV not confirmed",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "yes",
        note: "1 member on Growth",
      },
      social_inbox: {
        v: "no",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Basic",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "AI captions with limited credits",
      },
      public_api: {
        v: "no",
        note: "None found",
      },
      openapi_spec: {
        v: "no",
      },
      mcp_server: {
        v: "no",
        note: "None found",
      },
      agent_oauth: {
        v: "no",
      },
      api_keys: {
        v: "no",
      },
      claude_connector: {
        v: "no",
      },
      chatgpt_app: {
        v: "no",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
      },
      cli: {
        v: "no",
      },
      zapier: {
        v: "no",
        note: "None found",
      },
      make: {
        v: "no",
        note: "None found",
      },
      n8n: {
        v: "no",
        note: "None found",
      },
      webhooks: {
        v: "no",
        note: "None found",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Solo users and very small businesses who need a cheap, basic scheduler for the six main networks.",
    sources: ["https://www.socialpika.com/pricing", "https://www.socialpika.com/sitemap.xml", "https://onlysocial.io/socialpika-alternatives", "https://postiz.com/compare/postiz/socialpika", "https://www.softwareadvice.com/marketing/socialpika-profile"],
    checked: "2026-12-03",
  },
  {
    key: "postflow",
    name: "PostFlow",
    website: "https://postflow.app",
    summary: "PostFlow (postflow.app) is a social media scheduling and collaboration tool with calendar planning, approvals, analytics, a public REST API and an MCP server. It targets teams, agencies and their clients and is known for unlimited team seats on all plans above Solo.",
    pricing: {
      free_plan: false,
      trial: "7-day free trial, no credit card",
      billing_unit: "flat",
      plans: [
        {
          name: "Solo",
          price: 12,
          period: "month",
          unit: "flat",
          note: "8 accounts, 1 user, 1 group",
        },
        {
          name: "Brand",
          price: 27,
          period: "month",
          unit: "flat",
          note: "24 accounts, unlimited users",
        },
        {
          name: "Business",
          price: 57,
          period: "month",
          unit: "flat",
          note: "50 accounts, unlimited users",
        },
        {
          name: "Agency",
          price: 97,
          period: "month",
          unit: "flat",
          note: "100 accounts, unlimited users",
        },
      ],
      starting_price: "$12 per month (Solo, 8 accounts)",
      source: "https://postflow.app/pricing",
      price_at: {
        "1": {
          price: 12,
          plan: "Solo",
          note: "8 accounts, 1 user",
        },
        "10": {
          price: 27,
          plan: "Brand",
          note: "24 accounts",
        },
        "50": {
          price: 57,
          plan: "Business",
          note: "50 accounts",
        },
        "100": {
          price: 97,
          plan: "Agency",
          note: "100 accounts",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Google Business Profile", "Dribbble", "Mastodon"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "Daily X post quota per plan",
      },
      content_calendar: {
        v: "yes",
        note: "Drag-and-drop calendar",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
        note: "Per-network previews documented",
      },
      first_comment: {
        v: "yes",
        note: "Media in first comment; X conditions",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "Custom video thumbnails incl. YouTube",
      },
      account_groups: {
        v: "yes",
        note: "Groups with permissions",
      },
      drafts: {
        v: "yes",
        note: "Drafts with assignees",
      },
      bulk_csv: {
        v: "yes",
        note: "CSV import since 2025",
      },
      media_library: {
        v: "yes",
        note: "Google Drive import",
      },
      approvals: {
        v: "yes",
        note: "Group-level workflows, client approval",
      },
      team_members: {
        v: "yes",
        note: "Unlimited seats except Solo",
      },
      social_inbox: {
        v: "unknown",
        note: "Facebook inbox mentioned in changelog",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Post and group analytics via API too",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "no",
        note: "Not listed",
      },
      conversion_tracking: {
        v: "no",
        note: "Not listed",
      },
      outlier_research: {
        v: "no",
        note: "Not listed",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "unknown",
      },
      public_api: {
        v: "yes",
        note: "api.postflow.app/v1",
      },
      openapi_spec: {
        v: "yes",
        note: "docs/public/api.json and media.json",
      },
      mcp_server: {
        v: "yes",
        note: "All plans, launched Sept 2026",
      },
      agent_oauth: {
        v: "unknown",
      },
      api_keys: {
        v: "yes",
        note: "Bearer token from account settings",
      },
      claude_connector: {
        v: "unknown",
        note: "Claude named as MCP client",
      },
      chatgpt_app: {
        v: "unknown",
        note: "ChatGPT named as MCP client",
      },
      llms_txt: {
        v: "yes",
        note: "postflow.app/docs/llms.txt",
      },
      agent_docs_markdown: {
        v: "yes",
        note: ".md twins of API docs",
      },
      agent_skill: {
        v: "no",
        note: "Not mentioned",
      },
      cli: {
        v: "no",
        note: "Not mentioned",
      },
      zapier: {
        v: "no",
        note: "None found",
      },
      make: {
        v: "no",
        note: "None found",
      },
      n8n: {
        v: "no",
        note: "None found",
      },
      webhooks: {
        v: "no",
        note: "Not in API docs",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small teams and agencies that want approvals and unlimited collaborators on a flat monthly price, plus API/MCP access.",
    sources: ["https://postflow.app/pricing", "https://postflow.app/", "https://postflow.app/docs", "https://postflow.app/docs/llms.txt", "https://postflow.app/changelog", "https://postflow.app/changelog/2026-09-24-postflow-mcp-and-more", "https://postiz.com/compare/postiz/postflow"],
    checked: "2026-12-03",
  },
  {
    key: "the-social-poster",
    name: "The Social Poster",
    website: "https://thesocialposter.com",
    summary: "The Social Poster is a social media automation tool for businesses that links accounts and runs recurring posting campaigns with an AI caption writer and a social inbox. It is sold as a single monthly plan with a paid 3-day trial and publishes little feature documentation.",
    pricing: {
      free_plan: false,
      trial: "$3 for 3 days, then paid",
      billing_unit: "flat",
      plans: [
        {
          name: "Monthly",
          price: 39,
          period: "month",
          unit: "flat",
          note: "FAQ on same page says $50",
        },
        {
          name: "Annual",
          price: 390,
          period: "year",
          unit: "flat",
          note: "FAQ on same page says $500",
        },
      ],
      starting_price: "$39 per month after $3 3-day trial",
      source: "https://thesocialposter.com/",
      price_at: {
        "1": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
        "10": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
        "50": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
        "100": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "no",
      bluesky: "no",
      pinterest: "yes",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "Campaigns with custom and recurring times",
      },
      content_calendar: {
        v: "unknown",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "yes",
        note: "Unlimited content library",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "unknown",
      },
      social_inbox: {
        v: "yes",
        note: "DMs and comments",
      },
      evergreen_recycling: {
        v: "partial",
        note: "Recurring campaign schedules",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "unknown",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "yes",
        note: "Caption AI",
      },
      public_api: {
        v: "no",
        note: "None found",
      },
      openapi_spec: {
        v: "no",
      },
      mcp_server: {
        v: "no",
        note: "None found",
      },
      agent_oauth: {
        v: "no",
      },
      api_keys: {
        v: "no",
      },
      claude_connector: {
        v: "no",
      },
      chatgpt_app: {
        v: "no",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
      },
      cli: {
        v: "no",
      },
      zapier: {
        v: "no",
        note: "None found",
      },
      make: {
        v: "no",
        note: "None found",
      },
      n8n: {
        v: "no",
        note: "None found",
      },
      webhooks: {
        v: "no",
        note: "None found",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Small businesses that want set-and-forget recurring posting with Canva and an AI caption writer on one flat plan.",
    sources: ["https://thesocialposter.com/", "https://postiz.com/compare/postiz/the-social-poster"],
    checked: "2026-12-03",
  },
  {
    key: "unboxsocial",
    name: "Unbox Social",
    website: "https://www.unboxsocial.com",
    summary: "Unbox Social is an AI-powered social media suite focused on analytics, competitor tracking and influencer tracking, with scheduling for Instagram, Facebook and X. It is aimed at brands and agencies, primarily in India; its website returned server errors during this check so details come from its indexed pages and third-party listings.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial on all plans (per third-party listing)",
      billing_unit: "flat",
      plans: [
        {
          name: "Unbox Starter",
          price: 9,
          period: "month",
          unit: "flat",
          note: "Via G2/Postiz; site unreachable",
        },
        {
          name: "Unbox Basic",
          price: 29,
          period: "month",
          unit: "flat",
          note: "Via G2/Postiz",
        },
        {
          name: "Unbox Pro",
          price: 39,
          period: "month",
          unit: "flat",
          note: "Via G2/Postiz",
        },
        {
          name: "Unbox Enterprise",
          price: 99,
          period: "month",
          unit: "flat",
          note: "Via Postiz",
        },
      ],
      starting_price: "$9 per month (Unbox Starter)",
      source: "https://www.g2.com/products/unbox-social/pricing",
      price_at: {
        "1": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
        "10": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
        "50": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
        "100": {
          price: null,
          plan: null,
          note: "Channel limit not stated",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "unknown",
      tiktok: "unknown",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "unknown",
      threads: "unknown",
      bluesky: "unknown",
      pinterest: "unknown",
      telegram: "unknown",
      other: [],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "Instagram, Facebook, X publishing",
      },
      content_calendar: {
        v: "yes",
        note: "Calendar view mentioned",
      },
      cross_posting: {
        v: "unknown",
      },
      per_channel_captions: {
        v: "unknown",
      },
      first_comment: {
        v: "unknown",
      },
      x_threads: {
        v: "unknown",
      },
      youtube_thumbnails: {
        v: "unknown",
        note: "YouTube listed for analytics only",
      },
      account_groups: {
        v: "unknown",
      },
      drafts: {
        v: "unknown",
      },
      bulk_csv: {
        v: "unknown",
      },
      media_library: {
        v: "unknown",
      },
      approvals: {
        v: "unknown",
      },
      team_members: {
        v: "unknown",
      },
      social_inbox: {
        v: "unknown",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Followers, reach, engagement, posting times",
      },
      tracked_links: {
        v: "unknown",
      },
      revenue_attribution: {
        v: "unknown",
      },
      conversion_tracking: {
        v: "unknown",
      },
      outlier_research: {
        v: "unknown",
        note: "Competitor and influencer tracking offered",
      },
      ai_content_breakdowns: {
        v: "unknown",
      },
      ai_writing: {
        v: "unknown",
        note: "Third-party listings conflict",
      },
      public_api: {
        v: "no",
        note: "None found",
      },
      openapi_spec: {
        v: "no",
      },
      mcp_server: {
        v: "no",
        note: "None found",
      },
      agent_oauth: {
        v: "no",
      },
      api_keys: {
        v: "no",
      },
      claude_connector: {
        v: "no",
      },
      chatgpt_app: {
        v: "no",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
      },
      cli: {
        v: "no",
      },
      zapier: {
        v: "no",
        note: "None found",
      },
      make: {
        v: "no",
        note: "None found",
      },
      n8n: {
        v: "no",
        note: "None found",
      },
      webhooks: {
        v: "no",
        note: "None found",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Brands and agencies that mainly want competitor, influencer and audience analytics with light scheduling for Meta and X.",
    sources: ["https://www.unboxsocial.com/", "https://www.unboxsocial.com/features/social-media-scheduling/", "https://www.g2.com/products/unbox-social/pricing", "https://www.capterra.com/p/183595/Unbox-Social/", "https://postiz.com/compare/postiz/unboxsocial"],
    checked: "2026-12-03",
  },
  {
    key: "bardeen",
    name: "Bardeen",
    website: "https://www.bardeen.ai",
    summary: "Bardeen is a no-code browser automation and AI workflow platform for go-to-market teams, built around web scraping, lead enrichment and syncing data to CRMs and spreadsheets. It is not a social media scheduler and does not publish posts; its own guidance points users to third-party tools for LinkedIn scheduling.",
    pricing: {
      free_plan: true,
      trial: null,
      billing_unit: "flat",
      plans: [
        {
          name: "Free credits",
          price: 0,
          period: "month",
          unit: "flat",
          note: "100 credits per month always free",
        },
        {
          name: "Basic",
          price: 10,
          period: "month",
          unit: "flat",
          note: "+100 credits/month, slider to 1,000",
        },
        {
          name: "Premium",
          price: 50,
          period: "month",
          unit: "flat",
          note: "+1,000 credits/month; $480/year",
        },
        {
          name: "Enterprise",
          price: null,
          period: "year",
          unit: "flat",
          note: "Custom bulk credits",
        },
      ],
      starting_price: "$10 per month (Basic, credit-based)",
      source: "https://www.bardeen.ai/pricing",
      price_at: {
        "1": {
          price: null,
          plan: null,
          note: "Does not publish to social channels",
        },
        "10": {
          price: null,
          plan: null,
          note: "Does not publish to social channels",
        },
        "50": {
          price: null,
          plan: null,
          note: "Does not publish to social channels",
        },
        "100": {
          price: null,
          plan: null,
          note: "Does not publish to social channels",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "no",
      tiktok: "no",
      instagram: "no",
      facebook: "no",
      x: "no",
      linkedin: "no",
      threads: "no",
      bluesky: "no",
      pinterest: "no",
      telegram: "no",
      other: [],
    },
    features: {
      scheduling: {
        v: "no",
        note: "Not a scheduler",
      },
      content_calendar: {
        v: "no",
      },
      cross_posting: {
        v: "no",
      },
      per_channel_captions: {
        v: "no",
      },
      first_comment: {
        v: "no",
      },
      x_threads: {
        v: "no",
      },
      youtube_thumbnails: {
        v: "no",
      },
      account_groups: {
        v: "no",
      },
      drafts: {
        v: "no",
      },
      bulk_csv: {
        v: "no",
        note: "CSV used for data export, not posts",
      },
      media_library: {
        v: "no",
      },
      approvals: {
        v: "no",
      },
      team_members: {
        v: "yes",
        note: "Teams listed on Basic and Premium",
      },
      social_inbox: {
        v: "no",
      },
      evergreen_recycling: {
        v: "no",
      },
      auto_repost: {
        v: "no",
      },
      post_analytics: {
        v: "no",
      },
      tracked_links: {
        v: "no",
      },
      revenue_attribution: {
        v: "no",
      },
      conversion_tracking: {
        v: "no",
      },
      outlier_research: {
        v: "no",
      },
      ai_content_breakdowns: {
        v: "no",
      },
      ai_writing: {
        v: "no",
        note: "AI used for lead qualification",
      },
      public_api: {
        v: "no",
        note: "Support article: no API (2023)",
      },
      openapi_spec: {
        v: "no",
      },
      mcp_server: {
        v: "no",
        note: "None found",
      },
      agent_oauth: {
        v: "no",
      },
      api_keys: {
        v: "no",
      },
      claude_connector: {
        v: "no",
      },
      chatgpt_app: {
        v: "no",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
      },
      cli: {
        v: "no",
      },
      zapier: {
        v: "no",
        note: "No Zapier app page",
      },
      make: {
        v: "no",
        note: "None found",
      },
      n8n: {
        v: "no",
        note: "None found",
      },
      webhooks: {
        v: "partial",
        note: "Outbound HTTP GET/POST; no inbound webhooks",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Sales and GTM teams automating lead scraping, enrichment and CRM sync in the browser, not social publishing.",
    sources: ["https://www.bardeen.ai/", "https://www.bardeen.ai/pricing", "https://www.bardeen.ai/integrations", "https://bardeen.ai/answers/schedule-linkedin-posts", "https://support.bardeen.ai/hc/en-us/articles/23958651015693-Is-there-a-Bardeen-API-or-custom-webhooks"],
    checked: "2026-12-03",
  },
  {
    key: "planly",
    name: "Planly",
    website: "https://planly.com",
    summary: "Planly is a social media scheduler with a drag-and-drop calendar, analytics, a unified engagement inbox, approval flow, an Addto.bio link-in-bio tool and a REST API. It serves individuals, teams and agencies across ten networks and is known for TikTok and Instagram auto-publishing at low plan prices.",
    pricing: {
      free_plan: false,
      trial: "14-day free trial on Individual, Team and Agency",
      billing_unit: "flat",
      plans: [
        {
          name: "Individual",
          price: 15,
          period: "month",
          unit: "flat",
          note: "4 channels, 1 user; $10/mo annual",
        },
        {
          name: "Team",
          price: 40,
          period: "month",
          unit: "flat",
          note: "8 channels, 4 users; $26/mo annual",
        },
        {
          name: "Agency",
          price: 80,
          period: "month",
          unit: "flat",
          note: "16 channels, 8 users; $53/mo annual",
        },
        {
          name: "Enterprise",
          price: null,
          period: "month",
          unit: "flat",
          note: "Custom; book a demo",
        },
      ],
      starting_price: "$15 per month (Individual, 4 channels)",
      source: "https://planly.com/pricing",
      price_at: {
        "1": {
          price: 15,
          plan: "Individual",
          note: "4 channels, 1 user",
        },
        "10": {
          price: 80,
          plan: "Agency",
          note: "16 channels",
        },
        "50": {
          price: null,
          plan: null,
          note: "Max 16 channels listed; Enterprise custom",
        },
        "100": {
          price: null,
          plan: null,
          note: "Max 16 channels listed; Enterprise custom",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "no",
      other: ["Mastodon"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "100 posts/channel on Individual",
      },
      content_calendar: {
        v: "yes",
        note: "Drag-and-drop planner",
      },
      cross_posting: {
        v: "yes",
        note: "Multi-profile scheduling",
      },
      per_channel_captions: {
        v: "yes",
        note: "Tailored descriptions",
      },
      first_comment: {
        v: "yes",
      },
      x_threads: {
        v: "yes",
        note: "Thread scheduling",
      },
      youtube_thumbnails: {
        v: "unknown",
      },
      account_groups: {
        v: "yes",
        note: "Teams",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "yes",
        note: "Team and Agency plans",
      },
      media_library: {
        v: "yes",
        note: "Unlimited media storage",
      },
      approvals: {
        v: "yes",
        note: "Agency plan only",
      },
      team_members: {
        v: "yes",
        note: "Roles and permissions on Team+",
      },
      social_inbox: {
        v: "yes",
        note: "Team and Agency plans",
      },
      evergreen_recycling: {
        v: "unknown",
      },
      auto_repost: {
        v: "unknown",
      },
      post_analytics: {
        v: "yes",
        note: "Post analytics on Team+",
      },
      tracked_links: {
        v: "unknown",
        note: "Addto.bio link-in-bio only",
      },
      revenue_attribution: {
        v: "no",
        note: "Not listed",
      },
      conversion_tracking: {
        v: "no",
        note: "Not listed",
      },
      outlier_research: {
        v: "no",
        note: "Competitor analysis only",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "yes",
        note: "AI Content Assistant credits",
      },
      public_api: {
        v: "yes",
        note: "docs.planly.com; not on trial",
      },
      openapi_spec: {
        v: "no",
        note: "Not mentioned in docs",
      },
      mcp_server: {
        v: "no",
        note: "Only third-party Zapier/Composio MCP",
      },
      agent_oauth: {
        v: "no",
      },
      api_keys: {
        v: "yes",
        note: "Settings > Security",
      },
      claude_connector: {
        v: "no",
      },
      chatgpt_app: {
        v: "no",
      },
      llms_txt: {
        v: "unknown",
      },
      agent_docs_markdown: {
        v: "unknown",
      },
      agent_skill: {
        v: "no",
      },
      cli: {
        v: "no",
      },
      zapier: {
        v: "yes",
        note: "Create Schedule action",
      },
      make: {
        v: "unknown",
      },
      n8n: {
        v: "unknown",
      },
      webhooks: {
        v: "no",
        note: "Not in API docs",
      },
      open_source: {
        v: "no",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Creators and small teams who want an affordable calendar-first scheduler with inbox and approvals as they grow.",
    sources: ["https://planly.com/pricing", "https://planly.com/", "https://planly.com/scheduler/", "https://docs.planly.com/", "https://planly.com/zapier-planly-integration/", "https://zapier.com/apps/planly/integrations"],
    checked: "2026-12-03",
  },
  {
    key: "postsyncer",
    name: "PostSyncer",
    website: "https://postsyncer.com",
    summary: "PostSyncer is a social media scheduler for 14 networks with a calendar, comment inbox, analytics, workspaces and approvals. It is aimed at creators, small businesses and agencies and is known for agent-first access: a REST API, a 138-tool MCP server, Claude and ChatGPT apps, a CLI and an OpenClaw skill on every plan including Free.",
    pricing: {
      free_plan: true,
      trial: "No paid trial; Free plan has 7-day boost",
      billing_unit: "flat",
      plans: [
        {
          name: "Free",
          price: 0,
          period: "month",
          unit: "flat",
          note: "2 accounts, 20 posts/month, API and MCP",
        },
        {
          name: "Starter",
          price: 29,
          period: "month",
          unit: "flat",
          note: "10 accounts, unlimited users; $24/mo annual",
        },
        {
          name: "Pro",
          price: 49,
          period: "month",
          unit: "flat",
          note: "30 accounts; $39/mo annual",
        },
        {
          name: "Agency",
          price: 99,
          period: "month",
          unit: "flat",
          note: "100 accounts then $1 each; $79/mo annual",
        },
      ],
      starting_price: "$29 per month (Starter, 10 accounts)",
      source: "https://postsyncer.com/pricing",
      price_at: {
        "1": {
          price: 0,
          plan: "Free",
          note: "2 accounts, 20 posts/month",
        },
        "10": {
          price: 29,
          plan: "Starter",
          note: "10 accounts",
        },
        "50": {
          price: 99,
          plan: "Agency",
          note: "100 accounts included",
        },
        "100": {
          price: 99,
          plan: "Agency",
          note: "100 accounts included",
        },
      },
      price_currency: "USD",
    },
    channels: {
      youtube: "yes",
      tiktok: "yes",
      instagram: "yes",
      facebook: "yes",
      x: "yes",
      linkedin: "yes",
      threads: "yes",
      bluesky: "yes",
      pinterest: "yes",
      telegram: "yes",
      other: ["Google Business Profile", "Mastodon", "Slack", "Discord"],
    },
    features: {
      scheduling: {
        v: "yes",
        note: "Queue with open slots",
      },
      content_calendar: {
        v: "yes",
        note: "Drag-and-drop calendar",
      },
      cross_posting: {
        v: "yes",
      },
      per_channel_captions: {
        v: "yes",
        note: "Per-network text and previews",
      },
      first_comment: {
        v: "yes",
        note: "With delay option",
      },
      x_threads: {
        v: "yes",
      },
      youtube_thumbnails: {
        v: "yes",
        note: "Custom thumbnails",
      },
      account_groups: {
        v: "yes",
        note: "Workspaces per brand or client",
      },
      drafts: {
        v: "yes",
      },
      bulk_csv: {
        v: "partial",
        note: "Bulk via AI agent or API; CSV not mentioned",
      },
      media_library: {
        v: "yes",
        note: "Folders, Drive, Canva, Unsplash",
      },
      approvals: {
        v: "yes",
        note: "Client sign-off link rolling out",
      },
      team_members: {
        v: "yes",
        note: "Unlimited on paid plans, 5 roles",
      },
      social_inbox: {
        v: "yes",
        note: "Comments on 8 networks plus Google reviews",
      },
      evergreen_recycling: {
        v: "partial",
        note: "Repeatable posts and auto-plug",
      },
      auto_repost: {
        v: "yes",
      },
      post_analytics: {
        v: "yes",
        note: "Per-post metrics, heatmap",
      },
      tracked_links: {
        v: "partial",
        note: "Link clicks in analytics; no shortener",
      },
      revenue_attribution: {
        v: "no",
        note: "Not listed",
      },
      conversion_tracking: {
        v: "no",
        note: "Not listed",
      },
      outlier_research: {
        v: "no",
        note: "Not listed",
      },
      ai_content_breakdowns: {
        v: "no",
        note: "Not listed",
      },
      ai_writing: {
        v: "yes",
        note: "Chat, rewrite, AI images and video",
      },
      public_api: {
        v: "yes",
        note: "REST v1 on all plans",
      },
      openapi_spec: {
        v: "yes",
        note: "openapi.json",
      },
      mcp_server: {
        v: "yes",
        note: "postsyncer.com/mcp, 138 tools",
      },
      agent_oauth: {
        v: "yes",
        note: "OAuth sign-in or Bearer key",
      },
      api_keys: {
        v: "yes",
        note: "Permission-scoped keys",
      },
      claude_connector: {
        v: "yes",
        note: "Listed in Claude directory",
      },
      chatgpt_app: {
        v: "yes",
      },
      llms_txt: {
        v: "yes",
      },
      agent_docs_markdown: {
        v: "yes",
        note: ".md twins incl. agents.md",
      },
      agent_skill: {
        v: "yes",
        note: "OpenClaw skill on ClawHub",
      },
      cli: {
        v: "yes",
        note: "postsyncer-cli on npm",
      },
      zapier: {
        v: "partial",
        note: "As MCP client; no native Zapier app found",
      },
      make: {
        v: "partial",
        note: "As MCP client",
      },
      n8n: {
        v: "partial",
        note: "As MCP client",
      },
      webhooks: {
        v: "yes",
        note: "Signed events, delivery log",
      },
      open_source: {
        v: "no",
        note: "Managed service only",
      },
      self_hosted: {
        v: "no",
      },
    },
    best_for: "Creators and agencies who want to drive scheduling from AI agents (Claude, ChatGPT, Cursor) with a free tier that includes the API and MCP.",
    sources: ["https://postsyncer.com/pricing", "https://postsyncer.com/", "https://postsyncer.com/docs", "https://postsyncer.com/agents", "https://postsyncer.com/docs/mcp/tools-reference", "https://postsyncer.com/llms.txt", "https://www.pkgstats.com/pkg:postsyncer-cli", "https://postsyncer.com/comparison/postiz"],
    checked: "2026-12-03",
  },
];
