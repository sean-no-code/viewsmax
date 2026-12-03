# ViewsMax Pricing

Every plan is priced **per connected channel**, monthly or yearly, in USD. Start with a 7-day free trial of any plan: you add a card at signup, nothing is charged today, and the plan price starts when the trial ends. There is no free plan.
Full page with a live calculator and feature comparison: https://viewsmax.com/pricing — sign up at https://viewsmax.com/auth.

## Rates per channel per month

Rates are graduated: each band is charged at its own rate, so the price per channel falls as you add channels. Yearly is 10 × the monthly total (two months free).

| Channel | Starter | Creator (most popular) | Agency |
|---|---|---|---|
| 1st channel | $4.00 | $7.00 | $10.00 |
| Channels 2–10, each | $1.50 | $2.50 | $5.50 |
| Channels 11–50, each | $1.00 | $1.75 | $2.25 |
| Channels 51+, each | $0.25 | $0.40 | $0.50 |

## Worked totals

| Channels | Starter | Creator | Agency |
|---|---|---|---|
| 1 | $4/mo · $40/yr | $7/mo · $70/yr | $10/mo · $100/yr |
| 3 | $7/mo · $70/yr | $12/mo · $120/yr | $21/mo · $210/yr |
| 10 | $17.50/mo · $175/yr | $29.50/mo · $295/yr | $59.50/mo · $595/yr |
| 50 | $57.50/mo · $575/yr | $99.50/mo · $995/yr | $149.50/mo · $1,495/yr |
| 100 | $70/mo · $700/yr | $119.50/mo · $1,195/yr | $174.50/mo · $1,745/yr |

- **Starter** — "Launch your first offer." 400 posts a month.
- **Creator** — "For brands that sell." Unlimited posts, channel & post analytics.
- **Agency** — "For teams & agencies." Unlimited posts, analytics, and monetization: offers, tracked links, click/conversion/revenue attribution, Beehiiv reach.

## What counts as a channel

One connected social account: a YouTube channel, a TikTok account, an Instagram account, an X profile, a LinkedIn page, a Facebook Page, a Threads, Bluesky or Pinterest account, or a Telegram channel. Three Facebook Pages are three channels.

## How the bill follows your channels

Your subscription bills the channels you have connected (at least one). Connect a channel and it is added straight away, prorated by Stripe for the rest of the billing period; disconnect one and it comes off the same way. The price is shown before you connect. Switch between monthly and yearly, or between plans, at any time from Billing — also prorated.

## Existing customers

A customer on an earlier flat-price plan keeps that plan and price until they choose to change plan. Billing shows the current plan at the price paid today next to the per-channel plans.

## Every plan includes

- Post and schedule to YouTube, TikTok, Instagram, X, LinkedIn, Facebook, Threads, Bluesky, Pinterest and Telegram
- Multiple accounts per platform, grouped into brands
- Scheduling & calendar, drafts, comment chains, X threads and custom thumbnails
- Outlier research on YouTube, TikTok and Instagram, with AI breakdowns and a saved library
- Boosts: auto-repost and auto-promo when a post takes off
- MCP server and API keys for Claude, ChatGPT, Cursor and other agents (see https://viewsmax.com/ai.md)
- Human support
- Cancel anytime; invoices by email

Creator and Agency add channel & post analytics. Agency adds monetization (offers, tracked links, revenue attribution, Beehiiv reach tracking).

Current plan rows are always available from the authenticated API (`GET /api/plans`, with each plan's `channel_tiers`).
