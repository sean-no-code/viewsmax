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
    sources: ["https://metricool.com/pricing/", "https://metricool.com/integrations/", "https://metricool.com/metricool-mcp/", "https://metricool.com/metricool-api-guide/", "https://help.metricool.com/en/article/how-to-schedule-posts-in-batch-with-a-csv-file-in-metricool-3wihqx/", "https://help.metricool.com/how-to-schedule-threads-in-metricool-qq3fr", "https://metricool.com/zapier-with-metricool/", "https://claude.com/connectors/metricool-social-media-management", "https://openai.com/business/plugins/metricool/", "https://metricool.com/llms.txt"],
    checked: "2026-12-02",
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
    sources: ["https://publer.com/help/en/article/what-are-publers-plans-and-pricing-15h4yqh/", "https://publer.com/help/en/article/what-social-networks-are-supported-npoun1/", "https://publer.com/docs/llms.txt", "https://publer.com/docs/getting-started/authentication", "https://publer.com/help/en/article/how-to-add-follow-up-comments-to-my-posts-qym287/", "https://publer.com/help/en/article/how-to-schedule-xtwitter-threads-1nwuyrd/", "https://publer.com/help/en/article/how-to-set-up-and-use-publers-mcp-server-14orlq0/", "https://publer.com/help/en/article/how-to-connect-to-zapier-and-automate-your-workflows-18mun8n/", "https://publer.com/blog/auto-comment-share-delete-posts-by-performance/"],
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    sources: ["https://typefully.com/llms.txt", "https://typefully.com/index.md", "https://typefully.com/docs/api.md", "https://typefully.com/changelog/all-new-api-zapier-integration-mcp-and-126", "https://support.typefully.com/en/articles/13128440-typefully-mcp-server", "https://claude.com/connectors/typefully", "https://opentweet.io/blog/typefully-pricing-2026"],
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    sources: ["https://postcron.com/en/", "https://pricingsaas.com/companies/postcron", "https://postcron.com/llms.txt", "https://zapier.com/apps/postcron/integrations"],
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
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
    checked: "2026-12-02",
  },
];
