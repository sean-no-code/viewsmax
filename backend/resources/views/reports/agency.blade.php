@php
    use App\Services\Reports\ReportCharts;
    $n = fn ($v) => $v === null ? '—' : number_format((float) $v);
    $signed = fn ($v) => $v === null ? '—' : (($v > 0 ? '+' : '').number_format((float) $v));
    $money = fn ($v) => '$'.number_format((float) $v, 2);
    $pct = function ($now, $before) {
        if (! $before) return '';
        $d = round(($now - $before) / $before * 100);
        return ' ('.($d > 0 ? '+' : '').$d.'%)';
    };
    $period = $from->format('j M Y').' – '.$to->format('j M Y');
    $platform = fn ($p) => config("social.platforms.{$p}.label", ucfirst((string) $p));
@endphp
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>{{ $agencyName }} report</title>
<style>
    @page { margin: 36px 40px; }
    body { font-family: DejaVu Sans, sans-serif; font-size: 10.5px; color: #1d1d21; }
    .header { border-bottom: 3px solid {{ $accent }}; padding-bottom: 12px; margin-bottom: 18px; }
    .header table { width: 100%; }
    .logo { max-height: 44px; max-width: 180px; }
    .agency { font-size: 18px; font-weight: bold; }
    .meta { color: #6b6b76; font-size: 10px; text-align: right; }
    h2 { font-size: 14px; margin: 22px 0 8px; color: {{ $accent }}; }
    .kpis { width: 100%; border-collapse: separate; border-spacing: 6px 0; margin: 0 -6px 10px; }
    .kpi { background: #f6f6f8; border-radius: 6px; padding: 8px 10px; }
    .kpi .label { color: #6b6b76; font-size: 8.5px; text-transform: uppercase; letter-spacing: .5px; }
    .kpi .value { font-size: 15px; font-weight: bold; margin-top: 2px; }
    table.data { width: 100%; border-collapse: collapse; margin-top: 6px; }
    table.data th { text-align: left; font-size: 8.5px; text-transform: uppercase; color: #6b6b76; border-bottom: 1px solid #e4e4e7; padding: 5px 4px; }
    table.data td { border-bottom: 1px solid #f0f0f2; padding: 5px 4px; vertical-align: top; }
    table.data .num { text-align: right; white-space: nowrap; }
    .chart { margin: 4px 0 2px; }
    .chart-label { color: #6b6b76; font-size: 8.5px; }
    .empty { color: #8b8b95; font-style: italic; }
    .footer { position: fixed; bottom: -18px; left: 0; right: 0; color: #9a9aa3; font-size: 8px; text-align: center; }
</style>
</head>
<body>
<div class="footer">{{ $agencyName }} · {{ $brandName ?? 'All brands' }} · {{ $period }}</div>

<div class="header">
    <table><tr>
        <td>
            @if ($logo)<img class="logo" src="{{ $logo }}"><br>@endif
            <span class="agency">{{ $agencyName }}</span>
        </td>
        <td class="meta">
            <strong>{{ $brandName ?? 'All brands' }}</strong><br>
            Performance report<br>{{ $period }}
        </td>
    </tr></table>
</div>

@if (isset($sections['profile']))
    @php $p = $sections['profile']; $t = $p['totals']; @endphp
    <h2>Profile performance</h2>
    <table class="kpis"><tr>
        <td class="kpi"><div class="label">Followers</div><div class="value">{{ $n($t['followers']) }}</div>{{ $signed($t['followers_change']) }}</td>
        <td class="kpi"><div class="label">Views</div><div class="value">{{ $n($t['views']) }}</div>{{ $pct($t['views'], $t['views_prev']) }}</td>
        <td class="kpi"><div class="label">Likes</div><div class="value">{{ $n($t['likes']) }}</div>{{ $pct($t['likes'], $t['likes_prev']) }}</td>
        <td class="kpi"><div class="label">Comments</div><div class="value">{{ $n($t['comments']) }}</div>{{ $pct($t['comments'], $t['comments_prev']) }}</td>
        <td class="kpi"><div class="label">Shares</div><div class="value">{{ $n($t['shares']) }}</div>{{ $pct($t['shares'], $t['shares_prev']) }}</td>
    </tr></table>
    @if (array_sum($p['daily_followers']) > 0)
        <div class="chart-label">Followers per day</div>
        <img class="chart" src="{{ ReportCharts::line($p['daily_followers'], $accent) }}" style="width:100%;height:70px">
    @endif
    @if (array_sum($p['daily_views']) > 0)
        <div class="chart-label">Views per day</div>
        <img class="chart" src="{{ ReportCharts::bars($p['daily_views'], $accent) }}" style="width:100%;height:70px">
    @endif
    @if ($p['accounts'])
        <table class="data">
            <tr><th>Account</th><th class="num">Followers</th><th class="num">Change</th><th class="num">Views</th><th class="num">Likes</th><th class="num">Comments</th><th class="num">Shares</th></tr>
            @foreach ($p['accounts'] as $a)
                <tr><td>{{ $a['name'] }} <span style="color:#8b8b95">· {{ $platform($a['platform']) }}</span></td>
                    <td class="num">{{ $n($a['followers']) }}</td><td class="num">{{ $signed($a['followers_change']) }}</td>
                    <td class="num">{{ $n($a['views']) }}</td><td class="num">{{ $n($a['likes']) }}</td>
                    <td class="num">{{ $n($a['comments']) }}</td><td class="num">{{ $n($a['shares']) }}</td></tr>
            @endforeach
        </table>
    @else
        <p class="empty">No connected accounts in this brand.</p>
    @endif
@endif

@if (isset($sections['posts']))
    @php $s = $sections['posts']; @endphp
    <h2>Post performance</h2>
    <table class="kpis"><tr>
        <td class="kpi"><div class="label">Posts</div><div class="value">{{ $n($s['count']) }}</div></td>
        <td class="kpi"><div class="label">Views</div><div class="value">{{ $n($s['totals']['views']) }}</div></td>
        <td class="kpi"><div class="label">Likes</div><div class="value">{{ $n($s['totals']['likes']) }}</div></td>
        <td class="kpi"><div class="label">Comments</div><div class="value">{{ $n($s['totals']['comments']) }}</div></td>
        <td class="kpi"><div class="label">Shares</div><div class="value">{{ $n($s['totals']['shares']) }}</div></td>
    </tr></table>
    @if ($s['top'])
        <table class="data">
            <tr><th>Top posts</th><th>Published</th><th class="num">Views</th><th class="num">Likes</th><th class="num">Comments</th><th class="num">Shares</th></tr>
            @foreach ($s['top'] as $post)
                <tr><td>{{ \Illuminate\Support\Str::limit((string) ($post['caption'] ?? ''), 70) ?: '(no caption)' }} <span style="color:#8b8b95">· {{ $platform($post['platform']) }}</span></td>
                    <td>{{ \Illuminate\Support\Carbon::parse($post['published_at'])->format('j M') }}</td>
                    <td class="num">{{ $n($post['views']) }}</td><td class="num">{{ $n($post['likes']) }}</td>
                    <td class="num">{{ $n($post['comments']) }}</td><td class="num">{{ $n($post['shares']) }}</td></tr>
            @endforeach
        </table>
    @else
        <p class="empty">No posts published in this period.</p>
    @endif
@endif

@if (isset($sections['revenue']))
    @php $r = $sections['revenue']; $st = $r['stats']; @endphp
    <h2>Revenue growth</h2>
    <table class="kpis"><tr>
        <td class="kpi"><div class="label">Revenue</div><div class="value">{{ $money($st['sales'] ?? 0) }}</div></td>
        <td class="kpi"><div class="label">Conversions</div><div class="value">{{ $n($st['conversions'] ?? 0) }}</div></td>
        <td class="kpi"><div class="label">Clicks</div><div class="value">{{ $n($st['clicks'] ?? 0) }}</div></td>
        <td class="kpi"><div class="label">Visitors</div><div class="value">{{ $n($st['visitors'] ?? 0) }}</div></td>
        <td class="kpi"><div class="label">Views</div><div class="value">{{ $n($st['views'] ?? 0) }}</div></td>
    </tr></table>
    @php $rev = array_column($r['days'], 'revenue'); $clicks = array_column($r['days'], 'clicks'); @endphp
    @if (array_sum($rev) > 0)
        <div class="chart-label">Revenue per day</div>
        <img class="chart" src="{{ ReportCharts::bars($rev, $accent) }}" style="width:100%;height:70px">
    @endif
    @if (array_sum($clicks) > 0)
        <div class="chart-label">Clicks per day</div>
        <img class="chart" src="{{ ReportCharts::bars($clicks, '#71717A') }}" style="width:100%;height:70px">
    @endif
    @if ($r['sources'])
        <table class="data">
            <tr><th>Top sources</th><th class="num">Visitors</th><th class="num">Views</th></tr>
            @foreach ($r['sources'] as $src)
                <tr><td>{{ ucfirst($src['source']) }}</td><td class="num">{{ $n($src['visitors']) }}</td><td class="num">{{ $n($src['views']) }}</td></tr>
            @endforeach
        </table>
    @elseif (($st['eventCount'] ?? 0) === 0)
        <p class="empty">No offers tracked for this brand.</p>
    @endif
@endif

@if (isset($sections['youtube']))
    @php $y = $sections['youtube']; @endphp
    <h2>YouTube channels</h2>
    @if ($y['channels'])
        <table class="data">
            <tr><th>Channel</th><th class="num">Subscribers</th><th class="num">Total views</th><th class="num">Videos</th></tr>
            @foreach ($y['channels'] as $c)
                <tr><td>{{ $c['name'] }}</td><td class="num">{{ $n($c['subscribers']) }}</td><td class="num">{{ $n($c['views']) }}</td><td class="num">{{ $n($c['videos']) }}</td></tr>
            @endforeach
        </table>
        @if ($y['top_videos'])
            <table class="data" style="margin-top:12px">
                <tr><th>Videos published this period</th><th>Published</th><th class="num">Views</th><th class="num">Likes</th><th class="num">Comments</th></tr>
                @foreach ($y['top_videos'] as $v)
                    <tr><td>{{ \Illuminate\Support\Str::limit((string) $v['title'], 70) }}</td><td>{{ $v['published_at'] }}</td>
                        <td class="num">{{ $n($v['views']) }}</td><td class="num">{{ $n($v['likes']) }}</td><td class="num">{{ $n($v['comments']) }}</td></tr>
                @endforeach
            </table>
        @endif
    @else
        <p class="empty">No YouTube channel connected in this brand.</p>
    @endif
@endif
</body>
</html>
