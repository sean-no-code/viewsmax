<?php

namespace App\Services\Reports;

use App\Http\Controllers\AnalyticsPerformanceController;
use App\Http\Controllers\TrackingEventController;
use App\Models\Channel;
use App\Models\User;
use App\Models\Video;
use App\Services\Social\SocialProviderManager;
use App\Support\BrandScope;
use Illuminate\Support\Carbon;

/**
 * The numbers behind a report, one section per analytics page:
 *
 *  - profile   Profile Performance: followers and engagement per account
 *  - posts     Post Performance: posts published in the period, best first
 *  - revenue   Revenue Growth: offer views, clicks, conversions, revenue, sources
 *  - youtube   Channel Analytics: channel totals and top videos (stored data;
 *              a report never spends YouTube quota)
 *
 * The first three come from the pages' own endpoints (ReportContext), within
 * the report's brand.
 */
class ReportBuilder
{
    private const TOP = 10;

    /**
     * @param  list<string>  $reports
     * @return array<string, array<string, mixed>>
     */
    public function build(User $owner, ?int $brandId, array $reports, Carbon $from, Carbon $to): array
    {
        $query = ['from' => $from->toDateString(), 'to' => $to->toDateString()];
        $out = [];

        if (array_intersect(['profile', 'posts'], $reports)) {
            $performance = ReportContext::run($owner, $brandId, $query, fn ($request) => ReportContext::data(
                app(AnalyticsPerformanceController::class)->index($request, app(SocialProviderManager::class))
            ));

            if (in_array('profile', $reports, true)) {
                $out['profile'] = $this->profile($performance);
            }
            if (in_array('posts', $reports, true)) {
                $out['posts'] = $this->posts($performance);
            }
        }

        if (in_array('revenue', $reports, true)) {
            $out['revenue'] = ReportContext::run($owner, $brandId, $query, function ($request) {
                $controller = app(TrackingEventController::class);

                return [
                    'stats' => ReportContext::data($controller->getStats($request)),
                    'days' => ReportContext::data($controller->getTimeseries($request)),
                    'sources' => array_slice((array) (ReportContext::data($controller->getSources($request))['sources'] ?? []), 0, 8),
                ];
            });
        }

        if (in_array('youtube', $reports, true)) {
            $out['youtube'] = $this->youtube($owner, $brandId, $from, $to);
        }

        return $out;
    }

    /** Followers (end of period, change) and engagement per account; daily totals for the charts. */
    private function profile(array $p): array
    {
        $days = $p['days'] ?? [];
        $n = intdiv(count($days), 2); // the endpoint returns the previous period, then this one
        $metrics = ['likes', 'comments', 'shares', 'views'];
        $dailyFollowers = array_fill(0, $n, 0);
        $dailyViews = array_fill(0, $n, 0);
        $accounts = [];
        $totals = ['followers' => 0, 'followers_change' => 0] + array_fill_keys($metrics, 0) + array_fill_keys(array_map(fn ($m) => "{$m}_prev", $metrics), 0);

        foreach ($p['accounts'] ?? [] as $a) {
            $series = $a['followers'] ?? [];
            $current = array_slice($series, $n);
            $known = array_values(array_filter($current, fn ($v) => $v !== null));
            $end = $known ? end($known) : null;
            $before = array_values(array_filter(array_slice($series, 0, $n), fn ($v) => $v !== null));
            $start = $before ? end($before) : ($known[0] ?? null);

            $row = [
                'name' => $a['name'] ?? $a['username'] ?? $a['platform'],
                'platform' => $a['platform'],
                'followers' => $end,
                'followers_change' => $end !== null && $start !== null ? $end - $start : null,
            ];
            foreach ($metrics as $m) {
                $values = $a['engagement'][$m] ?? [];
                $row[$m] = array_sum(array_slice($values, $n));
                $totals[$m] += $row[$m];
                $totals["{$m}_prev"] += array_sum(array_slice($values, 0, $n));
            }
            foreach ($current as $i => $v) {
                $dailyFollowers[$i] += (int) $v;
                $dailyViews[$i] += (int) (($a['engagement']['views'] ?? [])[$n + $i] ?? 0);
            }
            $totals['followers'] += (int) $end;
            $totals['followers_change'] += (int) $row['followers_change'];
            $accounts[] = $row;
        }

        return [
            'accounts' => $accounts,
            'followers_total' => $totals['followers'],
            'totals' => $totals,
            'days' => array_slice($days, $n),
            'daily_followers' => $dailyFollowers,
            'daily_views' => $dailyViews,
        ];
    }

    private function posts(array $p): array
    {
        $posts = $p['posts'] ?? [];
        usort($posts, fn ($a, $b) => ($b['views'] <=> $a['views']) ?: ($b['likes'] <=> $a['likes']));

        return [
            'count' => count($posts),
            'top' => array_slice($posts, 0, self::TOP),
            'totals' => [
                'views' => array_sum(array_column($posts, 'views')),
                'likes' => array_sum(array_column($posts, 'likes')),
                'comments' => array_sum(array_column($posts, 'comments')),
                'shares' => array_sum(array_column($posts, 'shares')),
            ],
        ];
    }

    private function youtube(User $owner, ?int $brandId, Carbon $from, Carbon $to): array
    {
        $scope = BrandScope::forBrand($owner, $brandId);
        $channels = Channel::where('user_id', $owner->id)
            ->when($scope->restricted(), fn ($q) => $q->whereIn('youtube_channel_id', $scope->youtubeChannelIds()))
            ->get();

        $videos = Video::whereIn('channel_id', $channels->pluck('id'))
            ->whereBetween('published_at', [$from->copy()->startOfDay(), $to->copy()->endOfDay()])
            ->orderByDesc('view_count')
            ->limit(self::TOP)
            ->get(['title', 'published_at', 'view_count', 'like_count', 'comment_count']);

        return [
            'channels' => $channels->map(fn (Channel $c) => [
                'name' => $c->channel_name,
                'subscribers' => (int) $c->subscriber_count,
                'views' => (int) $c->view_count,
                'videos' => (int) $c->video_count,
            ])->values()->all(),
            'top_videos' => $videos->map(fn (Video $v) => [
                'title' => $v->title,
                'published_at' => optional($v->published_at)->toDateString(),
                'views' => (int) $v->view_count,
                'likes' => (int) $v->like_count,
                'comments' => (int) $v->comment_count,
            ])->values()->all(),
        ];
    }
}
