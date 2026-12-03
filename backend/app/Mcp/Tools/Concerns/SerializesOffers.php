<?php

namespace App\Mcp\Tools\Concerns;

use App\Http\Controllers\TrackingEventController;
use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Models\Offer;
use App\Models\TrackingLink;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

/**
 * How offers and their tracking links look in tool results.
 *
 * list_offers used to return the offer models as they were: every link of
 * every offer, each with its whole video row (description included), about
 * 30 KB per offer — 112,000 characters for a handful of offers, more than an
 * AI client accepts. A list carries one summary line per offer; the links and
 * their numbers come from get_offer, one offer at a time and paged.
 */
trait SerializesOffers
{
    /**
     * The user's offers with the click / conversion / revenue totals the web
     * app shows. TrackingEventController::index() computes them (and sets them
     * on the models), so the numbers match the Offers page exactly.
     *
     * @return Collection<int, Offer>
     */
    protected function offersWithStats(array $filters = []): Collection
    {
        $request = new Request($filters);
        $request->setUserResolver(fn () => $this->user());

        return app(TrackingEventController::class)->index($request)['data'];
    }

    /** One offer with its goals and one page of its links, or an error when it isn't the user's. */
    protected function offerDetail(int $id, array $paging = [], string $nextSteps = NextSteps::OFFER_DETAIL): array|Reply
    {
        $offer = $this->offersWithStats()->firstWhere('id', $id);

        if (! $offer) {
            return self::offerNotFound($id);
        }

        $links = self::pageOf(
            $offer->links->sortByDesc('clicks_count'),
            $paging,
            'links',
            fn (TrackingLink $link) => self::offerLink($link, (string) $offer->offer_url)
        );

        return self::offerSummary($offer) + [
            'goals' => $offer->goals->map(fn ($goal) => [
                'id' => $goal->id,
                'event_type' => $goal->event_type,
                'conversion_url' => $goal->conversion_url,
                'conversion_value' => (float) $goal->conversion_value,
            ])->values()->all(),
            'links' => $links['links'],
            'links_page' => $links['page'],
            'links_has_more' => $links['has_more'],
            'next_steps' => $nextSteps,
        ];
    }

    protected static function offerNotFound(mixed $id): Reply
    {
        return Reply::notFound("Offer {$id} not found.", NextSteps::FIND_OFFER);
    }

    protected static function offerSummary(Offer $offer): array
    {
        return [
            'id' => $offer->id,
            'name' => $offer->name,
            'offer_url' => $offer->offer_url,
            'created_at' => $offer->created_at?->toIso8601String(),
            'link_count' => $offer->links->count(),
            'clicks' => (int) $offer->total_clicks,
            // People who clicked one of the offer's tracked links (not site traffic).
            'link_visitors' => (int) $offer->visitors_count,
            'conversions' => (int) $offer->conversions_count,
            'calls_booked' => (int) $offer->calls_booked_count,
            'email_signups' => (int) $offer->email_signups_count,
            'revenue' => (float) $offer->sales_amount,
            'video_views' => (int) $offer->total_video_views,
            'view_conversion_rate' => $offer->view_conversion_rate,
        ];
    }

    /** A tracking link: the URL to share, where it is placed, and its numbers. */
    protected static function offerLink(TrackingLink $link, string $offerUrl): array
    {
        return [
            'id' => $link->id,
            'name' => $link->name,
            'placement' => $link->placement,
            'url' => self::trackedUrl($offerUrl, (string) $link->parameter_id),
            'created_at' => $link->created_at?->toIso8601String(),
            'clicks' => (int) $link->clicks_count,
            'link_visitors' => (int) $link->visitors_count,
            'conversions' => (int) $link->conversions_count,
            'calls_booked' => (int) $link->calls_booked_count,
            'email_signups' => (int) $link->email_signups_count,
            'revenue' => (float) $link->sales_amount,
            'views' => (int) $link->views,
            'view_conversion_rate' => $link->view_conversion_rate,
            'last_click_at' => $link->last_click_at,
            'platform_breakdown' => (array) $link->platform_breakdown,
            'top_referrers' => array_map(
                fn (array $referrer) => ['host' => $referrer['host'], 'count' => $referrer['count']],
                (array) $link->top_referrers
            ),
            // The content the link sits on, by title only: the video row
            // itself (description, thumbnails) is what made results huge.
            'video' => $link->youtube_video_id
                ? ['id' => $link->youtube_video_id, 'title' => $link->video?->title ?? $link->content_title]
                : null,
        ];
    }
}
