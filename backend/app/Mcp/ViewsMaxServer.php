<?php

namespace App\Mcp;

use App\Mcp\Methods\SafeCallTool;
use App\Mcp\Tools\AddOutlierChannel;
use App\Mcp\Tools\CreateOffer;
use App\Mcp\Tools\CreatePinterestBoard;
use App\Mcp\Tools\CreatePost;
use App\Mcp\Tools\CreateTrackingLink;
use App\Mcp\Tools\DeleteOffer;
use App\Mcp\Tools\DeletePost;
use App\Mcp\Tools\DisconnectAccount;
use App\Mcp\Tools\FetchOutlier;
use App\Mcp\Tools\GenerateOutlierBreakdown;
use App\Mcp\Tools\GetConnectUrl;
use App\Mcp\Tools\GetOffer;
use App\Mcp\Tools\GetOfferStats;
use App\Mcp\Tools\GetOutlier;
use App\Mcp\Tools\GetOutlierBreakdown;
use App\Mcp\Tools\GetOutlierChannelIngest;
use App\Mcp\Tools\GetPost;
use App\Mcp\Tools\GetStatsTimeseries;
use App\Mcp\Tools\ListBrands;
use App\Mcp\Tools\ListConnectedAccounts;
use App\Mcp\Tools\ListOffers;
use App\Mcp\Tools\ListOutliers;
use App\Mcp\Tools\ListPosts;
use App\Mcp\Tools\ListSavedOutliers;
use App\Mcp\Tools\RemoveSavedOutlier;
use App\Mcp\Tools\SaveOutlier;
use App\Mcp\Tools\SearchOutliers;
use App\Mcp\Tools\UpdateOffer;
use App\Mcp\Tools\UpdatePost;
use App\Mcp\Tools\UploadMedia;
use App\Mcp\Prompts\FindOutliers;
use Laravel\Mcp\Server;

class ViewsMaxServer extends Server
{
    public string $serverName = 'ViewsMax';

    public string $serverVersion = '1.0.0';

    public string $instructions = <<<'TXT'
        ViewsMax gives the user two things: outlier research — videos that
        massively over-performed their channel's average, with AI breakdowns of
        why they worked — and publishing to their connected social accounts
        ({platforms}).
        Start here. Unless the user asked for something specific, begin with
        outliers: it works the moment they connect, with nothing to set up.
        Call list_outliers with no arguments for the featured feed and show the
        top videos with their outlier scores. To go deeper, ask for the user's
        niche and run search_outliers with it, then poll list_outliers with the
        same query until its status is "done". Pick the strongest result, call
        generate_outlier_breakdown, poll get_outlier_breakdown until it is
        completed, and present the hook, the structure and why it
        over-performed. Then write the user a script or post in that style for
        their own niche or idea (hook, beats, caption, title) — write it yourself,
        no tool produces it — and offer to draft and schedule it with create_post
        (status "scheduled" + scheduled_at, or "draft" to edit first). The
        goal of every outlier conversation is a scheduled post (for channels liek X, Threads or Linkedin) or a script written for them. Every tool
        result carries a `next_steps` field: follow it. A result with a
        `status` such as limit_reached, rate_limited, needs_input,
        not_connected or subscription_inactive is not a failure: the tool
        worked and is telling you what has to happen first. Relay its
        `message` and follow its `next_steps`. Such results, and errors,
        carry `error_category` and `is_retryable`: transient (true) means
        wait and call again; validation means correct the arguments;
        business means a rule of the product stands in the way (a limit,
        a missing step, a subscription that ended, a feature the plan does
        not include), so tell the user and take another path; permission
        means this account or connection is not allowed (email not
        verified, read-only access). When a result has an action_url,
        give it to the user: nothing works until they have used it. Never
        repeat a call whose is_retryable is false unchanged, and never
        suggest another plan or mention prices. For a specific video
        URL use fetch_outlier. save_outlier exists but is secondary.
        Posting: list_connected_accounts shows what is connected — when nothing
        is, it returns the Connections page link to give the user. create_post
        targets connected platforms as a draft, immediately (status "posted"),
        or scheduled (status "scheduled" + scheduled_at).
        TikTok/Instagram/YouTube posts need a video or image: host it with
        upload_media first and pass the returned media entry to create_post.
        {privacy_rules}
        Brands are named groups of connected accounts: list_brands shows them,
        and create_post accepts brand_id to post to a whole brand at once.
        Publishing is asynchronous; poll get_post to see per-platform results.
        Plans and billing are managed in the ViewsMax web app ({app_url}); this
        connector can't view or change them.
        TXT;

    // Slash-command style entry points for clients that list prompts.
    public array $prompts = [
        FindOutliers::class,
    ];

    // Show every tool on the first tools/list page.
    public int $defaultPaginationLength = 50;

    public array $tools = [
        // Posting
        ListConnectedAccounts::class,
        ListBrands::class,
        UploadMedia::class,
        CreatePost::class,
        CreatePinterestBoard::class,
        ListPosts::class,
        GetPost::class,
        UpdatePost::class,
        DeletePost::class,
        // Monetization / offers
        ListOffers::class,
        CreateOffer::class,
        GetOffer::class,
        UpdateOffer::class,
        DeleteOffer::class,
        CreateTrackingLink::class,
        // Analytics
        GetOfferStats::class,
        GetStatsTimeseries::class,
        // Connections
        DisconnectAccount::class,
        GetConnectUrl::class,
        // Outliers (research)
        ListOutliers::class,
        SearchOutliers::class,
        GetOutlier::class,
        FetchOutlier::class,
        GetOutlierBreakdown::class,
        GenerateOutlierBreakdown::class,
        ListSavedOutliers::class,
        SaveOutlier::class,
        RemoveSavedOutlier::class,
    ];

    /**
     * Tools that were served once and are not now (TEMP: adding a creator's
     * channel to the outlier database, and polling that add). A client keeps
     * the tool list it fetched earlier, so these names still get called:
     * SafeCallTool answers them with a "tool_unavailable" result instead of
     * a "Tool not found" error. To serve one again, move it back to $tools.
     */
    public array $retired = [
        AddOutlierChannel::class,
        GetOutlierChannelIngest::class,
    ];

    /**
     * Swap in a tools/call handler that turns unexpected crashes into a
     * friendly isError tool result instead of leaking the raw exception
     * message — see SafeCallTool for the directory rules behind it.
     */
    public function boot()
    {
        $this->addMethod('tools/call', SafeCallTool::class);

        // Name only the platforms that are set up, matching create_post.
        $this->instructions = str_replace(
            ['{platforms}', '{privacy_rules}', '{app_url}'],
            [implode(', ', CreatePost::availablePlatforms()), CreatePost::privacyRules(), config('mcp.frontend_url')],
            $this->instructions
        );

        // Who this user is and what they want (first onboarding step), so the
        // agent's opening move fits them. Absent for users who signed up
        // before the goals step existed.
        if ($profile = request()->user()?->onboardingProfile) {
            $this->instructions .= "\n".$profile->agentSummary();
        }
    }

    /**
     * laravel/mcp v0.1.1 rejects initialize requests carrying a protocol
     * version it doesn't know, but the MCP spec says to counter-offer a
     * supported version and let the client decide. Its initialize handler is
     * private, so rewrite unknown versions to our newest supported one before
     * the package sees them — clients keep backward support, so this stays
     * compatible with future spec revisions without maintaining a list.
     */
    public function handle(string $rawMessage)
    {
        $message = json_decode($rawMessage, true);

        if (is_array($message)
            && ($message['method'] ?? null) === 'initialize'
            && ! in_array($message['params']['protocolVersion'] ?? null, $this->supportedProtocolVersion, true)) {
            $message['params']['protocolVersion'] = $this->supportedProtocolVersion[0];
            $rawMessage = json_encode($message);
        }

        return parent::handle($rawMessage);
    }
}
