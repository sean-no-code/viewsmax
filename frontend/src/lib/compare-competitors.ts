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
    checked: "2026-12-02",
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
    sources: ["https://buffer.com/pricing", "https://support.buffer.com/articles/supported-channels-LM3P7Y4zsp", "https://support.buffer.com/article/562-using-youtube-shorts-with-buffer", "https://developers.buffer.com/guides/introduction.html", "https://developers.buffer.com/llms.txt", "https://developers.buffer.com/guides/integrations/mcp", "https://buffer.com/integrations/zapier", "https://buffer.com/integrations/make", "https://buffer.com/integrations/n8n", "https://support.buffer.com/article/980-connecting-buffer-to-automation-tools-and-ai-assistants"],
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    sources: ["https://www.sendible.com/pricing", "https://www.sendible.com/features", "https://www.sendible.com/integrations", "https://www.sendible.com/integrations/zapier", "https://support.sendible.com/hc/en-us/articles/115000122106", "https://www.sendible.com/changelog", "https://zapier.com/apps/sendible/integrations", "https://contentstudio.io/blog/sendible-pricing", "https://www.socialync.io/blog/sendible-pricing-2026"],
    checked: "2026-12-02",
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
    checked: "2026-12-02",
  },
];
