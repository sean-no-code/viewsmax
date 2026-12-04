# CLAUDE.md

Guidance for working in this repository.

## Stack

- **Laravel 12** / **PHP 8.2** backend (API-only; SPA frontend lives in a separate repo).
- **MySQL/Postgres** in prod; an auxiliary `outlier_db` Postgres connection for outlier data.
- **Stripe** for billing/subscriptions.
- **PHPUnit 11** for tests (Feature + Unit suites), running on in-memory SQLite.

## Workflow — TDD is required

All new behavior is **test-driven**. For any new endpoint, limit, or business rule:

1. **Write a failing test first** (Feature test for API/endpoint behavior, Unit test for isolated logic).
2. Run it and watch it fail for the right reason.
3. Implement the minimum to make it pass.
4. Refactor with the test green.

Do not add or change endpoint/business logic without a test covering it. Extend existing tests where one
already covers the area (e.g. `tests/Feature/OfferFlowTest.php` for offers) rather than starting cold.

### Running tests

```bash
composer test            # runs `php artisan test`
php artisan test --filter=SomeTest
```

Tests use in-memory SQLite (see `phpunit.xml`) — no external DB needed.

## Layout

- `app/Models` — Eloquent models.
- `app/Http/Controllers` — API controllers (+ `Admin/` for admin-only).
- `app/Http/Middleware` — incl. plan/credit gating (`CheckPlan`, `RestrictFreePlan`).
- `app/Services` — integrations + business logic (`StripeService`, `CreditService`, etc.).
- `app/Observers` — model lifecycle hooks (a good home for limit enforcement).
- `routes/api.php` — all routes.
- `database/migrations`, `database/seeders` — schema + seed data (e.g. `PlanSeeder`).
- `tests/Feature`, `tests/Unit` — test suites.

## Domain notes (non-obvious)

- **"Offer" is an alias for the `tracking_events` table.** `App\Models\Offer` sets
  `protected $table = 'tracking_events'`. An Offer is a promotion/campaign being tracked: it has
  `offer_url` (was `landing_page_url`), `conversion_url`, `conversion_value`, and owns tracking links,
  clicks, and conversions. FKs on related tables are still named `tracking_event_id`.
- **Plans & limits.** `plans` (model `Plan`) defines tiers (on sale: `starter`, `creator`, `agency`; `pro` and the
  `creator_*` rows are retired — `is_active = false`, subscribers kept, no new ones: `/api/plans`, `SubscriptionStarter`
  and `change-plan` all refuse them); users link via `user_plans` pivot
  (`UserPlan`) carrying Stripe subscription/status. `CheckPlan` middleware currently gates by plan *name*,
  not by numeric limits.
- **Per-channel pricing (2026-12-02).** The plans on sale bill per connected channel on graduated Stripe prices
  (`billing_scheme=tiered`, `tiers_mode=graduated`): the rate table is `config/pricing.php` (`App\Support\ChannelPricing`
  does the maths; `frontend/src/lib/pricing-tiers.json` is a copy the public /pricing page is built from, held equal by
  `ChannelPricingTest`). A plan is per-channel when that config has tiers for its name (`Plan::isPerChannel()`, the
  appended `channel_tiers`); `plans.stripe_price_id` is the monthly tiered price, `stripe_price_id_yearly` the yearly one
  (10× monthly), both from `STRIPE_PRICE_<PLAN>_MONTHLY|YEARLY` via `config('services.stripe.prices.<plan>.month|year')`;
  `STRIPE_TRIAL_PRICE_ID` must be Starter monthly. `plans.legacy_prices` (`{old flat price id: amount}`) grandfathers
  subscribers on the flat prices: `Plan::findByStripePriceId` resolves monthly, yearly and legacy ids (use it, never
  `where('stripe_price_id')`), `sellsPrice` is true only for the two tiered ids of an active plan (a legacy id is never
  sold again: `SubscriptionStarter` falls back to the trial price, checkout and change-plan answer 422), and
  `ChannelBilling::describe` tells the SPA what a subscription bills (per channel at its quantity, or the flat amount).
  `user_plans.quantity` mirrors the Stripe item quantity (= channels billed, min 1): set on subscribe
  (`ChannelBilling::quantityFor`), on change-plan, and from `customer.subscription.updated` (Stripe is the source of
  truth). **The one hook that keeps it in step is `SocialAccountObserver`** (`created`/`deleted` → unique, 10 s delayed
  `SyncChannelQuantityJob` → `ChannelBilling::sync` → `StripeService::updateSubscriptionQuantity`, prorated): a new
  connect path only has to create a `social_accounts` row; a bulk `SocialAccount::query()->delete()` fires no events and
  so bills nothing less. A flat/legacy subscription is never resized. `plans:sync-stripe-prices` verifies a tiered price's
  bands against the config (`TIERS MISMATCH` fails the run) and never copies a tier as a flat amount; `plans.price` is the
  first channel's monthly rate. Lines go to the billing log (`Channel billing: …`).
- **Channels in use, the swap rule and legacy limits (2026-12-03).** What is billed is
  `App\Services\Billing\ChannelUsage::inUse` (`ChannelBilling::billableChannels`): connected accounts plus every account
  published to during the current billing period and since disconnected ("held"), keyed by platform + platform account
  id. So disconnecting a posted-to channel refunds nothing until renewal, connecting another bills it, and reconnecting
  the same account takes its old place. `channel_publications` (no FK, survives a disconnect) is written by the publish
  hooks (`PostTarget::booted`, `SocialPostTarget::booted` → `ChannelUsage::recordPublication`, never throws). Holds stop
  counting `RELEASE_WINDOW_HOURS` (3) before renewal and the hourly `channels:release-held` re-syncs those subscriptions,
  so the renewal invoice bills only what is connected. The period comes from `App\Support\SubscriptionTerms` (ends at
  `user_plans.expires_at`, starts one interval earlier; calendar month without a date), which also resolves a user's
  limits: per-channel plans have no channel cap; a legacy flat price keeps `config('pricing.legacy_limits')` (Starter 5
  channels / 400 posts, Creator 30, Agency unlimited); retired rows use their own `max_channels` / `max_posts_per_month`;
  the free plan has none. `App\Support\ChannelAllowance::ensure` refuses a connect past the channel cap
  (`ChannelLimitException extends SocialConnectException`, 422, "Switch to per-channel pricing in Billing to add more")
  **before anything is stored**: `AbstractSocialProvider::storeAccount`, Facebook / Google Business up front for all
  pages or locations, the legacy YouTube callback (before the user's tokens are overwritten) and
  `OAuthConnectionService::exchange`; `SocialAccountObserver::creating` is the backstop. A new connect path must ask it
  first. Reconnecting an account in use never needs a place. `GET /api/user-plans/current` returns `channels {connected,
  billable, limit, held}`; Billing quotes `billable`. MCP `disconnect_account` and the legacy TikTok
  `DELETE /api/connections/{id}` delete rows through the model so billing hears of it.
- **Billing.** `BillingController` + `StripeService` handle Stripe. Subscriptions live on the
  `user_plans` pivot (`stripe_subscription_id`, `status`, `expires_at`). A subscription Stripe ended for
  non-payment (`cancellation_details.reason = payment_failed`) keeps its invoice payable; paying it later
  starts a new subscription on the same price, renewing one period after the payment
  (`StripeWebhookController::resubscribeAfterLatePayment`, guards in `latePaymentRefusal`; anything that does
  not qualify grants nothing and logs an error for a manual refund). A subscription cancelled on purpose has
  its open invoices voided (`StripeService::voidOpenInvoices`, never throws), as do ended subscriptions when
  the customer starts a new one. Either way a `past_due` row becomes `expired`. A paid (`active`) subscription
  that is cancelled runs to the end of its period (`cancel_at_period_end`, row stays `active` with `cancelled_at`).
  An unpaid trial (`trialing`: nothing charged yet) that is cancelled ends at once:
  `App\Services\Billing\UnpaidTrial::close` sets its rows `expired` and closes the free window
  (`promo_expires_at = now`), so `UserAccess::denial` refuses from then on and subscribing again charges straight
  away. Called by the cancel endpoint (which ends it on Stripe now), by `customer.subscription.updated` with
  `cancel_at_period_end` on a trial (a portal cancel; the handler ends it on Stripe) and by
  `customer.subscription.deleted`; a new path that cancels a subscription must call it for a `trialing` row.
  Before a paid (`active`, not yet cancelled) subscription is cancelled from the app, the cancel dialog offers a
  discount to stay (`App\Services\Billing\RetentionOffer`: 35% off the next 3 invoices, for the reasons
  too_expensive / unused / switched_service / other, once per user ever via `users.retention_offer_accepted_at`;
  `RetentionCoupon` applies `STRIPE_RETENTION_COUPON_ID` (a dashboard coupon, used as is; its terms must match
  `RetentionOffer::PERCENT_OFF`/`MONTHS`) or, when unset, creates `retention-35-off-3-months` on first use; it refuses an already
  discounted subscription; `RetentionOfferController`, `GET/POST /subscriptions/{id}/retention-offer[/accept]`).
  Changing the terms means a new coupon id (Stripe coupons are immutable). Events `retention_offer.shown` /
  `.accepted` measure it; `storage/logs/retention.log` has every offer made, withheld (with why) or applied. Customer emails (invoice per paid cycle with Stripe's PDF attached — only to a customer who ticked "I'm purchasing as a business" on the card step, `users.business_name` / `User::isBusiness()`, the name also goes on the Stripe customer via `StripeService::nameCustomer`; cancel confirmation; payment failed — once per invoice via
  `user_plans.payment_failed_notified_invoice_id`) go through
  `App\Services\Billing\BillingEmails` (`config/billing.php` switches; never throw) and log to
  `storage/logs/billing-YYYY-MM-DD.log` (`BillingLog`, `BILLING_LOG_ENABLED`). Every Stripe webhook writes two
  lines there, searchable by event, invoice, subscription or customer id: `Stripe webhook received`, then
  `handled` / `changed nothing` / `ignored` / `failed` with an `outcome` (handlers set it with `$this->did()`).
  A signature that does not match `STRIPE_WEBHOOK_SECRET` and a thin event (answered 200, never usable) are
  errors on that channel, at most one an hour each. Which events Stripe sends is a
  dashboard setting: `php artisan stripe:check-webhooks` (deploy + daily in production, read-only) fails with an error-level billing log line when the endpoint is missing,
  disabled or not subscribed to `StripeWebhookController::REQUIRED_EVENTS`; a new webhook event goes in
  `HANDLED_EVENTS`, the switch and, if billing depends on it, `REQUIRED_EVENTS`. A failed charge is handled from
  any of `invoice.payment_failed`, `payment_intent.payment_failed` or `charge.failed` (all three may arrive;
  `past_due` + the email once per invoice): the last two do not name their invoice, so
  `StripeService::invoiceOfPaymentIntent` asks Stripe, and an invoice that is paid or void by then changes nothing. Events can be
  stale (Stripe redelivers for days, a person can re-send one): a failure of an invoice already applied as paid is
  ignored, a `customer.subscription.updated` older than five minutes is re-read from Stripe, and a paid invoice applied
  again (redelivery, `stripe:sync-invoice`) sets a row back to what Stripe says. Stripe calls a subscription `active`
  from the moment its trial ends, about an hour before it charges the first invoice; here `active` means paid
  (`PostAllowance` lifts on it), so `handleSubscriptionUpdated` and `stripe:sync-overdue` leave a `trialing` row as it
  is (still due at the trial end, access carries on) until `invoice.paid` makes it `active` or a failed charge
  `past_due` (`TrialEndPaymentPendingTest`). A user can hold several `user_plans`
  rows of one plan, so webhook writes go through `updateSubscriptionRows` (by subscription id), never
  `updateExistingPivot($planId)`. When webhooks were missed, `php artisan stripe:sync-overdue` (`--dry-run` lists
  without changing) asks Stripe about every row past its date (trialing/active with `expires_at` passed) or `past_due`
  and applies the same paid / failed logic, or expires a row Stripe has ended; it never writes to Stripe, and a payment
  made after the subscription ended is left for `stripe:sync-invoice`. Tests that need to see what
  `StripeService` itself sends use `Tests\Support\FakeStripeClient` (Stripe's HTTP transport, no network);
  everything else mocks `StripeService`.
- **Posting (in progress).** Two parallel systems exist: `Post`/`PostTarget` and
  `SocialPost`/`SocialPostTarget`. One composed post fans out to many per-platform targets. Real
  publish-to-platform is still being built; compose/create endpoints (`POST /posts`) exist.

- **Signup source.** `users.signup_source` is `app` (SPA `/api/register`), `agent` (the API host's
  browser `/register`, reached mid OAuth from Claude/ChatGPT; `signup_client` holds the client name)
  or `admin`. NULL = before this existed and is treated as `app`. All signups go through
  `App\Services\Registration`. The agent flow continues to `/register/setup` (connect channels on
  this host via `App\Services\Social\SocialConnect` + `/connect/{platform}/callback`) and then back
  to the Passport consent screen; every provider app must allow that callback URL.

- **Onboarding goals.** The SPA's first onboarding step asks who the user is (`persona`), what they want
  (up to three `goals`) and a 90-day note — `POST /api/onboarding/profile`
  (`OnboardingController::profile`, open before the card via `ONBOARDING_PATTERNS`), one row per user in
  `onboarding_profiles` (`App\Models\OnboardingProfile`, slugs mirrored in the SPA's `src/lib/onboarding.ts`).
  Agent signups answer the same questions at `/register/goals` (`WebRegisterController::goals`, after email
  verification, before setup); `setup` and `continue` send back there while `User::needsOnboardingGoals()` (no
  answers and onboarding not finished, so pre-step users are grandfathered). Both flows validate with
  `OnboardingProfileRequest` and save with `OnboardingProfile::record()` (logs the `source`). The consent screen is
  the agent flow's dashboard: `EnsureWebAccess` (on `oauth/authorize`) sends a user who could finish onboarding but
  hasn't back to `WebRegisterController::onboardingStep()`, and `/register/continue` stamps and returns there.
  `SignupFlowParityTest` compares both flows step by step, card-free and card-required.
  Readers: `User::apiPayload()['onboarding_profile']` (the SPA resumes past the step and picks the landing page
  from the persona), the MCP server instructions (`ViewsMaxServer::boot` appends `agentSummary()`),
  `storage/logs/onboarding.log` (one line per save) and `php artisan onboarding:goals [--days=30]` (counts
  plus the "other" write-ins and notes — the roadmap signal). Adding an option means the model constant, the SPA list
  (slug, icon, landing page in `src/lib/onboarding.ts` / `GoalsStep.tsx`), the locale files and the labels in
  `resources/views/auth/goals.blade.php`.

- **Handle claims.** `social_handle_claims` (`App\Services\Social\HandleClaims::claim`) records which user first
  connected each social account (platform + platform account id + handle) and is never deleted — not on
  disconnect, not by `DELETE /api/user-data`. Every connect path calls it (`AbstractSocialProvider::storeAccount`,
  `YouTubeChannelService::createOrUpdateChannel`, `OAuthConnectionService::exchange`); another user connecting the
  same account gets `HandleClaimedException` ("sign in with that account"). New connect paths must call it too.

- **Access gating.** `App\Support\UserAccess::denial($user)` is the single rule set for "may this user use
  ViewsMax right now" (`account_disabled` first of all: `users.disabled_at` is set — the admin off-switch, which
  nothing exempts, admins and `promotional_customer` included; null again and the account is back as it was. The
  column is not fillable, set it with `forceFill`. Then unverified email, then `access_expired`: no active/trialing plan and no open free
  window — a user with no window at all is expired too; `subscription_inactive` instead when they have held a
  plan — then the paywall: onboarding not finished and no
  card — `payment_required`; skipped when `SIGNUP_CARD_REQUIRED=false`, which makes the window a card-free trial — `UserAccess::cardRequired()`, mirrored in `User::canCompleteOnboarding`, `scopeWithAccess` and the SPA's `cardOptional`). Admins and `promotional_customer` role holders are exempt after verification.
  Add new rules there, not in a middleware. **Background work follows the same rule**: commands that select
  records in bulk use `User::withAccess()` (`->whereHas('user', fn ($u) => $u->withAccess())`), jobs that
  handle one record call `UserAccess::allowsBackgroundWork($user)`; a lapsed user's due post goes back to
  draft (`Post::revertToDraft`), never published. The factory user has an open window (has access); use
  `User::factory()->expired()` / `->withoutWindow()` / `->withPlan('cancelled')` / `->promotional()` / `->admin()` / `->disabled()`. At the card step
  the deliveries keep the pre-card endpoints open (`EnsureAccessActive::ONBOARDING_PATTERNS`,
  `EnsureWebAccess::ONBOARDING_ROUTES`); agent signups add the card at `/register/billing`
  (`WebBillingController`), app signups in the SPA's onboarding. Both go through `SubscriptionStarter`. Delivery differs per entry point, and
  `AccessDenial::status()` picks the HTTP status: **402** when paying fixes it (`subscription_inactive` — a lapsed
  user who has held a plan, "your subscription has ended" — `access_expired`, `payment_required`), 403 for
  `email_unverified`. `EnsureAccessActive` (REST: the denial as JSON, plus `error {code, message, upgrade_url}` on a
  402), `SafeCallTool` (MCP `tools/call`, every denial: the message with its link as a plain tool result at HTTP 200,
  not `isError`; `McpAuditLog` still records the call as refused; `initialize` / `tools/list` work as usual. The status applies to
  REST only — an HTTP 402 on MCP, tried 2026-11-23 to 27, is a failed request to the client and was withdrawn when
  the Claude connector directory showed a 20% request-error rate),
  `EnsureWebAccess` (web redirect). Console code calls `denial()`
  directly. A disabled account ("Your ViewsMax account has been disabled. Please contact support.", no link) gets a
  403 from every REST endpoint but `api/logout` (`EnsureAccessActive::DISABLED_PATTERNS`: not profile, plans or
  billing), a 403 from `POST /api/login` once the password matched (no token), the message as the MCP tool result, and
  a 403 page on the web guard, consent screen included. Disabling does not cancel the Stripe subscription or revoke
  tokens (`AccountDisabledTest`).

- **MCP tools (`app/Mcp`).** Claude's connector directory reports two numbers for the server: *Error rate* = `tools/call`
  requests that return `isError: true` or fail with a 5xx/timeout, and the *health badge* = request errors only (auth
  rejections, other 4xx/5xx; above 2% "worth a look", above 5% "degraded"). A result over 25,000 tokens (Claude Code) or
  about 150,000 characters (claude.ai) is refused by the client. So: **a tool extends `ViewsMaxTool` and implements
  `run(array $arguments): array|Reply`; `handle()` is final** and is the only place a result is built. It normalizes the
  arguments to the tool's schema (`ArgumentNormalizer`: enum values in any case, `"20"`, `"true"`, one string for a list,
  a JSON string for an object, `twitter` for `x`; **arguments the schema does not declare never reach the tool**, which is
  what stops `update_offer` passing an undeclared `links` to a controller that would replace, and so delete, the offer's
  links), encodes compact JSON (no pretty print, no `\/`, no `\uXXXX`), refuses a model or collection in the result
  (throws outside production: serialize it), and refuses a result over `MAX_RESULT_CHARS` (60,000; logged at error level).
  Return plain data for success, `Reply::state($status, $message, $nextSteps)` when the call can't be done right now (a
  limit or quota, something that must happen first, a choice only the user can make: a normal result, **not** `isError`)
  and `Reply::error()` only for a real failure (bad arguments, unknown id, provider failure). Every state and error
  carries `error_category` (`transient` / `validation` / `business` / `permission`) and `is_retryable` (would the same
  call work later?) beside its message, as JSON in the result text, so the AI branches on fields, not prose: hourly
  limits are `transient` + retryable with `retry_after_seconds`; quotas, plan limits and missing steps are `business`;
  `needs_input` and bad arguments are `validation`; our crashes and provider failures are `transient` + retryable. The
  access gate in `SafeCallTool` answers the same way: `status` is the `UserAccess` code and `action_url` the link that
  fixes it; what paying fixes (`subscription_inactive`, `access_expired`, `payment_required`) is `business`, an account
  that isn't let in (`email_unverified`, `account_disabled`) is `permission`, as is `read_only_access` (a write tool
  called with a read-only credential). **Plan gates:** Monetization (offers, tracked links, their stats) is the Agency
  plan's feature. `App\Support\MonetizationAccess::allows($user)` is the rule (plan `agency`; admins and
  `promotional_customer` exempt, like `AnalyticsAccess`), and the eight offer tools (`list/create/get/update/delete_offer`,
  `create_tracking_link`, `get_offer_stats`, `get_stats_timeseries`) use the `RequiresMonetization` trait, whose `gate()`
  (asked by `handle()` before anything else) answers `not_on_plan` (`business`) on any other plan. The tools stay
  listed so the AI can say why; **REST is not gated**, the web app decides what it shows. Everything else is on every
  plan and the plan shows up only as limits (`max_offers`, post allowance, quotas → `limit_reached`; a limit of 0 →
  `not_on_plan`). To gate another tool, give it a trait with a `gate()`; a controller may also answer 403 with
  `code: plan_required` (`callController` maps it; any other 403 becomes `not_permitted` / `permission`, never
  `validation`). Messages may say a feature is not in the user's plan; they never name a plan, a price or an upgrade.
  In tests, `$this->agencyUser()` (`tests/TestCase.php`) is a user who has Monetization. **Clients keep the tool
  list they fetched earlier** (the server is stateless and can't announce a change), so: a tool taken out of
  `ViewsMaxServer::$tools` goes into `$retired`, and `SafeCallTool` answers a call to it with `tool_unavailable`
  (a state) instead of an `isError` "Tool not found"; nothing a served tool says (description, `next_steps`, the
  instructions, the prompt) may name a tool that isn't served (`McpToolContractTest` checks both, and that every class in
  `app/Mcp/Tools` is in one of the two lists). An id that matches nothing is `Reply::notFound($message, $nextSteps)`
  (category `not_found`, next steps name the list tool); every error carries `next_steps` (a default per category when
  none is given). Tools validate with `$this->validate($arguments, $rules)`, never `Validator::validate()`: it is where
  messages are worded for an AI (a bad date names the format). `ArgumentNormalizer::ALIASES` holds other names clients
  send (`twitter` → `x`, `published` → `posted`: a post is `posted`, its platform targets are `published`).
  `get_outlier_breakdown` returns the transcript only with `include_transcript`. `list_outliers` and
  `list_saved_outliers` rows are summaries (`summarizeOutlier`: no image URLs, title cut at 120, empty fields left out,
  10 per page by default); `get_outlier` has the whole record. Offer numbers: `site_visitors`
  (`get_offer_stats`, `get_stats_timeseries`) is everyone the tracker saw on the user's pages, from any source, and
  all-time in `get_offer_stats` (`from`/`to` there only choose which offers count); `link_visitors` (`list_offers`,
  `get_offer`) is people who clicked a tracked link. The tools rename the web API's fields to snake_case numbers. (The convention is from structured-error guidance for agent tools; that
  guidance marks business and permission failures `isError: true`, which we deliberately do not, because the directory
  counts every `isError` result as a failed call.) `callController()` maps a
  controller's 4xx the same way: `code` `quota_paused` / `ai_rate_limited` / `post_limit` and plan limits are
  `limit_reached`, `code: needs_input` (`PostController::NEEDS_INPUT`: TikTok privacy, Pinterest board, missing media) is
  `needs_input`. Declare fixed value sets as `enum` in the schema (`raw()`), give every result a `next_steps`, and keep
  lists to summaries with the detail in the `get_*` tool (`list_offers` → `get_offer`, links paged; `SerializesOffers`).
  A list's `limit` above `MAX_PAGE_SIZE` (50) is clamped, not refused. Every call is logged to `mcp_tool_invocations` with
  its `outcome` (a `Reply` constant), `duration_ms`, `response_bytes` and `client`; `php artisan mcp:report [--days=7]`
  breaks them down by tool, outcome and client, and `storage/logs/mcp-YYYY-MM-DD.log` has a line per call that did not
  simply succeed, per 429 from `throttle:mcp` (which now answers with `Retry-After`) and per 401. Tests:
  `McpToolContractTest` (every registered tool needs a call there on a heavy account; fails if a tool file mentions
  `ToolResult` or `json_encode`), `McpArgumentNormalizerTest`, `McpResponseSizeTest`. They run in CI
  (`.github/workflows/backend-mcp-tests.yml`); `scripts/mcp-smoke.sh <url>` calls every read-only tool on a live server
  through the MCP Inspector CLI. Tool names and shapes are also described in `frontend/public/ai.md`, `llms*.txt`,
  `frontend/src/lib/agent-pages.ts` / `mcp-page.ts` (a frontend test holds the list equal to `$tools`) and the plugin's
  skills (separate repo), so a renamed or reshaped tool means updating those too.

- **Post allowance.** `App\Support\PostAllowance::refusal($user)` caps an account that hasn't paid yet — the
  card-free window or the $0 Stripe trial (`trialing`) — at `config('publishing.trial_posts')` posts
  (`TRIAL_POST_LIMIT`, default 30, blank = unlimited) scheduled or published **in total**; it lifts when the
  pivot turns `active`, and admins + `promotional_customer` are exempt. Drafts never count. It is asked only
  where a post takes a slot: `PostController::validatePayload` when a new post or a draft goes to
  scheduled/posted (MCP `create_post` / `update_post` delegate there) and the legacy
  `SocialPostController::store`. At the cap, uploads are refused too (`PostMediaController::store`,
  `PostMediaDirectUploadController::store`, MCP `upload_media`; a direct upload already started may still
  complete/abort), since unattached media is never cleaned up. Publishing is not gated, so posts already scheduled still go out. Used =
  `users.posts_published_count` (incremented in `Post::booted()`; a counter because posts are hard-deleted,
  so deleting a published post frees nothing) + posts scheduled now + legacy `social_posts`. The refusal is a
  422 `code: post_limit` ending "Upgrade to access higher limits.", which `ViewsMaxTool::userFacingError`
  strips for MCP clients, and one line in `storage/logs/post-limit-YYYY-MM-DD.log`. A new path that schedules or
  publishes a post must ask it too. **Paying subscribers (2026-12-03)** get a per-billing-period cap instead:
  `SubscriptionTerms::for($user, ['active'])->posts` (Starter 400 from `plans.max_posts_per_month`, legacy Starter 400
  from `pricing.legacy_limits`, Creator / Agency unlimited); used = `post_publications` rows in the period (a ledger
  written where `posts_published_count` is incremented, so deleting a published post frees nothing) + posts scheduled now
  + legacy non-draft `social_posts` created in the period. Same `post_limit` 422, worded with the plan and reset date;
  the composer's toast offers an Upgrade link to Billing.

- **Erasure (GDPR).** `php artisan user:erase {email}` (`--dry-run`, `--yes`) runs `App\Services\UserErasure`:
  revoke the Google grant (`YouTubeDisconnector`; other platforms have no revoke API, their rows just go),
  delete Sanctum + Passport tokens (Claude/ChatGPT), cancel Stripe subscriptions now and delete the customer,
  ask Klaviyo/Kit to delete/unsubscribe (best effort), delete per-user files, delete every table with a
  `user_id` (derived from the schema, so new tables are covered; `UserErasureTest` pins the set) plus the
  `outlier_db` and wallet tables, then scrub the user row (`erased+{id}@erased.invalid`) and soft-delete it.
  Kept: `social_handle_claims` (the tombstone still blocks the channel — `HandleClaims::message` says so) and
  `youtube_quota_spends` with `user_id` nulled. Google/Stripe failures are reported and exit non-zero;
  Klaviyo/Kit refusals are only logged (warning in the erasure log). Local data is gone either way. One line per erasure in `storage/logs/user-erasure-YYYY-MM-DD.log` (daily file, kept a year). `DELETE
  /api/user-data` is **not** this: it only clears YouTube/Google for a user who stays.

- **Analytics starts at Creator.** `App\Support\AnalyticsAccess::allows($user)` (plans `creator`, `agency`, and the
  retired `pro` and `creator_*` rows, whose subscribers are grandfathered; admins + `promotional_customer` exempt) is the single rule for channel and
  post analytics, with `User::withAnalytics()` as its SQL twin for bulk selects. It is **orthogonal to
  access**: a lapsed Creator user passes `withAnalytics()` and fails `withAccess()`, so the nightly commands
  (`channels:sync-videos`, `audience:refresh`, `posts:refresh-metrics`, `posts:import-recent`) chain both.
  Below Creator, a connect queues no import (`YouTubeOAuthController`, `SocialConnect::queueRecentPostsImport`)
  and skips the synchronous `fetchAndStoreChannelAnalytics`; `ImportChannelVideosJob` /
  `ImportRecentPostsJob` re-check the owner because a queued job can outlive a downgrade; `POST
  /channels/{channel}/refresh` 403s. Reads of stored analytics are not gated (they cost nothing) — the SPA
  hides the pages via `can_use_analytics` in `User::apiPayload()`. What stays open on every tier: `GET
  /channels/{id}/videos` and `POST /channels/{id}/fetch-videos`, which the Review page (a Free-plan feature)
  and the offer video picker use to import on demand. The `user_plans` pivot fires no model events (two
  plan-change paths are raw `DB::table` updates), so every path that writes it calls
  `AnalyticsAccess::backfill($user)` instead of an observer. In tests, `$this->analyticsUser()` /
  `$this->planNamed('starter')` (`tests/TestCase.php`) give a user with or without analytics.

## Conventions

- API responses use a `{ success, message, data }` shape (see existing controllers).
- Soft-deletable models use Laravel's `SoftDeletes` trait + a `deleted_at` migration (e.g. `AiModel`).
- Keep new code in the style of the surrounding files.

## YouTube API quota (`app/Support/Quota`)

Google allows 100 `search.list` calls, 100 `videos.insert` calls and 10,000 units a
day by default, reset at midnight Pacific. The app counts every YouTube call it
makes (`App\Listeners\RecordYouTubeQuotaSpend`, from the HTTP client's
`ResponseReceived` event — no call site reports anything) into a cache counter
per Pacific day and a ledger (`youtube_quota_spends`, admin dashboard at
`/api/admin/youtube-quota/*`). Each ledger row names whose quota the call
spent (`App\Support\Quota\Actor`): the signed-in requester, or for queued and
scheduled work the owner of the channel / account / post it ran for — jobs and
nightly commands call `Actor::set()` from their row, and a job queued by a
signed-in request inherits the requester through Laravel's Context. Each row also
names its `source` — the unit of work that made the call (`App\Support\Quota\Source`:
`job:…` from a queue hook, `cmd:…` from a console hook, `mcp:<tool>` from `SafeCallTool`,
`api:<route>` for a plain request; a job is its own source, never its requester's) —
and its `target` (playlist / first video id / query, parsed from named params so the API
key never lands in the ledger), so ~100 `playlistItems.list` + `videos.list` pairs in a
minute read as one search's per-channel baselines, not repeats. The two spend points — queuing an outlier search
fetch (`YouTubeSearchService`) and dispatching a YouTube publish
(`PostPublishDispatcher`) — ask `App\Contracts\Quota\QuotaGate` first; the gate
compares the shared counter with the tier's `.env` threshold
(`YOUTUBE_QUOTA_SEARCH_FREE/PAID`, `YOUTUBE_QUOTA_UPLOAD_FREE/PAID`) and then the
user's own daily allowance of Google-bound fetches
(`YOUTUBE_QUOTA_SEARCH_PER_USER_FREE/PAID`; see `config/services.php` →
`youtube.quota`), failing open if the cache is down. A refusal is a 429
`code: quota_paused` whose message (`App\Support\Quota\QuotaMessage`) names the
plan and, for free users, ends with an "Upgrade …" sentence that the MCP layer
strips — AI clients may be told about a limit, never shown an upsell. The same
gate holds per-user daily allowances for YouTube uploads
(`YOUTUBE_QUOTA_UPLOAD_PER_USER_*`, counted once per post target) and outlier
breakdowns (`BREAKDOWNS_PER_USER_*`, Gemini cost, not YouTube quota; reusing an
existing breakdown never counts).
`App\Support\Quota\Tier::of` maps a user to `free` / `paid` / `admin`.
`storage/logs/youtube-quota.log` says per search whether it was served from
cache or fetched from YouTube. `App\Support\Quota\QuotaAlerts` emails
`ADMIN_EMAIL` (and logs at error level, so Sentry sees it) once a day per
resource at `YOUTUBE_QUOTA_ALERT_AT`% of Google's allocation
(`YOUTUBE_QUOTA_SEARCH/UPLOAD_DAILY_LIMIT`), at 100 %, and when Google answers
`quotaExceeded` — same pattern as the queue heartbeat (`config/monitoring.php`).
Searches are deduped globally, so limit *novel fetches*, never requests.
A multi-word term fans out to a search per word; each word passes the same per-user gate
and is counted (function words never qualify — `YouTubeSearchService::SUB_TERM_STOP_WORDS`),
and a word the allowance refuses is skipped, not queued. A channel's outlier baseline
(`getOutlierChannelAverage`, 24 h cache) refreshes under a cache lock so concurrent search
jobs fetch each channel once.
