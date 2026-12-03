<?php

namespace App\Mcp;

/**
 * The `next_steps` text tools attach to their results: what the agent should
 * do next, written to be relayed to the user. Every outlier path leads to the
 * same goal, a drafted and scheduled post, because posting is the moment the
 * user gets value and the reason they signed up. The agent writes the post
 * script itself; no tool generates it.
 */
final class NextSteps
{
    public const POLL_SEARCH = 'Poll list_outliers with the same query every 10-15 seconds until its status '
        . 'is "done". Then show the top 5 by outlier_score (title, channel, views, score, link) and offer to '
        . 'break down the strongest one so you can write the user a post in the same style.';

    public const SEARCH_RUNNING = 'The scrape is still running. Poll list_outliers again in 10-15 seconds. '
        . 'Meanwhile ask which of their connected channels the post should go to (list_connected_accounts).';

    public const SEARCH_FAILED = 'The search failed. Run search_outliers again, or ask the user for a specific '
        . 'video URL and pull it in with fetch_outlier.';

    public const NO_RESULTS = 'No outliers match yet. Run search_outliers with this term (YouTube), broaden the '
        . 'term, or ask the user for a specific video URL and use fetch_outlier.';

    public const PICK_ONE = 'Show the top results with their outlier scores. Then call generate_outlier_breakdown '
        . 'on the strongest one (or the one the user picks) so you can write them a post in that style.';

    public const INGESTING = 'Poll get_outlier every 15 seconds (Instagram can take minutes) until status is '
        . '"ready", then call generate_outlier_breakdown.';

    public const READY_FOR_BREAKDOWN = 'Call generate_outlier_breakdown for this video, then poll '
        . 'get_outlier_breakdown until it is completed, so you can write the user a post in the same style.';

    public const BREAKDOWN_RUNNING = 'Poll get_outlier_breakdown every 10-15 seconds until status is "completed".';

    public const BREAKDOWN_NONE = 'No breakdown exists yet. Call generate_outlier_breakdown first.';

    public const BREAKDOWN_COMPLETED = 'Present the hook, the structure and why it over-performed in a few '
        . 'lines. Then write the user a post script in the same style for their own niche: hook, beats, '
        . 'caption and a title. Write it yourself from the payload; no tool produces it. Offer to schedule it: '
        . 'ask which connected accounts and what time (list_connected_accounts shows what is connected; if '
        . 'nothing is, give them the connect_page_url), then create_post with status "scheduled" and '
        . 'scheduled_at, or "draft" if they want to edit it in ViewsMax first. Video platforms need media '
        . 'uploaded with upload_media before scheduling.';

    public const TRANSCRIPT_ON_REQUEST = 'The transcript is left out to keep this short; call get_outlier_breakdown '
        . 'with include_transcript true only if you need the exact wording.';

    public const SAVED = 'Saved to their library. Now offer to write a post script in this style and schedule '
        . 'it with create_post.';

    public const POST_DRAFT = 'Saved as a draft the user can edit in ViewsMax. To send it, call update_post with '
        . 'status "scheduled" and a scheduled_at they agree, or "posted" to publish now. Ask when it should '
        . 'go out.';

    public const POST_SCHEDULED = 'Tell the user when it goes out and on which platforms. Offer to pick the '
        . 'next outlier (list_outliers) and write the next post, so they build a queue.';

    public const POST_IN_PROGRESS = 'Wait a few seconds and call get_post. Do not tell the user it is live or '
        . 'failed until it says so.';

    public const POST_PUBLISHED = 'Tell the user it is live and where (targets[].platform_post_id). Offer to '
        . 'write and schedule the next post from another outlier.';

    public const POST_FAILED = 'Show the user targets[].error for each failed platform. If it says no account '
        . 'is connected, give them the Connections page (get_connect_url) and offer to retry once connected; '
        . 'otherwise offer to retry with update_post status "posted".';

    public const FIX_ARGUMENTS = 'Correct the arguments the message names and call the tool again.';

    public const RETRY_ONCE = 'Wait a few seconds and call the tool again once. If it fails again, tell the user '
        . 'ViewsMax had a problem and carry on with anything that does not need this tool.';

    public const UNKNOWN_TOOL = 'Use only tools from the current tool list: the name may be misspelled, or the '
        . 'list you have is out of date.';

    public const TOOL_UNAVAILABLE = 'This tool has been withdrawn and your tool list is out of date. Do not call it '
        . 'again or mention it to the user. To find or add videos use list_outliers, search_outliers and '
        . 'fetch_outlier.';

    public const FIND_POST = 'Call list_posts to see the user\'s posts and their ids.';

    public const FIND_OFFER = 'Call list_offers to see the user\'s offers and their ids.';

    public const FIND_BRAND = 'Call list_brands to see the user\'s brands and their ids.';

    public const FIND_SAVED = 'Call list_saved_outliers to see the library and its ids.';

    public const TOO_LARGE = 'Call again asking for less: a smaller limit, a later page, or a narrower date range.';

    public const ACCESS_DENIED = 'No ViewsMax tool will work for this account until the user has done what the '
        . 'message says. Tell them, with the link in action_url when there is one, and do not retry or try '
        . 'other tools. Offer to carry on once they say it is done.';

    public const NOT_ON_PLAN = 'Tell the user this is not part of their current ViewsMax plan. Do not suggest another '
        . 'plan or mention prices; plans are managed in the ViewsMax web app. Carry on with what their plan includes.';

    public const NOT_PERMITTED = 'This account or connection is not allowed to do that, and calling again will not '
        . 'change it. Tell the user what the message says and carry on with what is allowed.';

    public const READ_ONLY = 'This connection can read but not change anything. If the user wants changes made, '
        . 'they reconnect ViewsMax with full access (or create a full-access key in the ViewsMax app under '
        . 'Settings, AI Assistant Access). Until then use the read tools.';

    public const LIMIT_REACHED = 'Tell the user about the limit, and when it resets if the message says. Do not '
        . 'retry until then and do not suggest another plan; carry on with anything that does not need this tool.';

    public const RATE_LIMITED = 'Wait (retry_after_seconds when given) before calling this tool again, and tell '
        . 'the user there is a short wait. Other tools still work.';

    public const NEEDS_INPUT = 'Nothing was saved or published. Ask the user for what the message says is '
        . 'missing, wait for their answer, then call the tool again with it. Never choose it for them.';

    public const NOT_FETCHED = 'Call fetch_outlier with the video URL to pull it in, then poll get_outlier '
        . 'until status is "ready". Or use the platform and video_id from a list_outliers result.';

    public const NOT_CONNECTED = 'Call list_connected_accounts to see what is connected. To connect a platform, '
        . 'give the user the page from get_connect_url.';

    public const ALREADY_PUBLISHED = 'A published post cannot be edited. Call get_post to show the user where it '
        . 'went, or create_post to write a new one.';

    public const NEEDS_MEDIA = 'Nothing was saved. Ask the user for the image or video, host it with upload_media, '
        . 'then call the tool again with the returned media entry.';

    public const OFFERS_LISTED = 'Show the offers with their clicks, conversions and revenue. For the tracked '
        . 'links of one offer and their numbers, call get_offer with its id.';

    public const NO_OFFERS = 'The user has no offers yet. An offer is a page they promote; create_offer sets one '
        . 'up and create_tracking_link gives them a link per place they promote it.';

    public const OFFER_DETAIL = 'Show the offer totals, then its links ranked by clicks or revenue. Each link '
        . 'url is what the user shares; create_tracking_link adds a link for another placement.';

    public const OFFER_CREATED = 'Give the user the offer id and name. Then ask where they will promote it and '
        . 'call create_tracking_link once per placement.';

    public const LINK_CREATED = 'Give the user the url: it is the link to share in that placement, and clicks on '
        . 'it are counted. Use one link per placement so results stay separate.';

    public const STATS = 'Lead with the answer to what the user asked. Do not set site_visitors against clicks: '
        . 'site_visitors is all traffic to the user\'s pages, clicks are tracked-link clicks. For daily numbers '
        . 'call get_stats_timeseries; for one offer and its links call get_offer.';

    public static function breakdownFailed(?string $error): string
    {
        $unavailable = $error !== null && (stripos($error, 'access') !== false || stripos($error, 'download') !== false);

        return ($unavailable
            ? 'This video could not be accessed (private, removed or unsupported), so it cannot be broken down. '
            : 'The breakdown failed. Re-running generate_outlier_breakdown retries it once. ')
            . 'Otherwise pick another result from list_outliers, or ask the user for a video URL and use '
            . 'fetch_outlier, then continue towards writing and scheduling their post.';
    }

    public static function forBreakdown(array $breakdown): string
    {
        return match ($breakdown['status'] ?? null) {
            'completed' => self::BREAKDOWN_COMPLETED,
            'pending', 'processing' => self::BREAKDOWN_RUNNING,
            'failed' => self::breakdownFailed($breakdown['error'] ?? null),
            default => self::BREAKDOWN_NONE,
        };
    }

    public static function forPublishState(string $state): string
    {
        return match ($state) {
            'draft' => self::POST_DRAFT,
            'scheduled' => self::POST_SCHEDULED,
            'in_progress' => self::POST_IN_PROGRESS,
            'published' => self::POST_PUBLISHED,
            default => self::POST_FAILED,
        };
    }
}
