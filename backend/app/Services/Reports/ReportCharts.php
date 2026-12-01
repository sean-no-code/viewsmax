<?php

namespace App\Services\Reports;

/**
 * Small SVG charts for the PDF, as data: URIs for an <img> (the most reliable
 * way dompdf draws SVG). No axes or labels: the tables beside them carry the
 * numbers; the chart shows the shape.
 */
final class ReportCharts
{
    /** @param  list<int|float|null>  $values */
    public static function bars(array $values, string $color, int $width = 520, int $height = 110): string
    {
        $values = array_map(fn ($v) => max(0, (float) $v), $values);
        $n = max(1, count($values));
        $max = max(1.0, ...($values ?: [0]));
        $slot = $width / $n;
        $bar = max(1.0, $slot * 0.7);

        $rects = '';
        foreach ($values as $i => $v) {
            $h = $v > 0 ? max(1.5, ($v / $max) * ($height - 4)) : 0;
            $rects .= sprintf('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" rx="1.5" fill="%s"/>', $i * $slot + ($slot - $bar) / 2, $height - $h, $bar, $h, $color);
        }

        return self::uri($width, $height, '<line x1="0" y1="'.($height - 0.5).'" x2="'.$width.'" y2="'.($height - 0.5).'" stroke="#E4E4E7"/>'.$rects);
    }

    /** @param  list<int|float|null>  $values */
    public static function line(array $values, string $color, int $width = 520, int $height = 110): string
    {
        $points = array_values(array_filter(array_map(fn ($v, $i) => $v === null ? null : [$i, (float) $v], $values, array_keys($values))));
        if (count($points) < 2) {
            return self::bars($values, $color, $width, $height);
        }

        $ys = array_column($points, 1);
        $min = min($ys);
        $max = max($ys);
        $span = $max - $min ?: 1;
        $n = max(1, count($values) - 1);
        $coords = array_map(fn ($p) => sprintf('%.2f,%.2f', $p[0] / $n * $width, $height - 4 - (($p[1] - $min) / $span) * ($height - 8)), $points);

        return self::uri($width, $height, sprintf('<polyline fill="none" stroke="%s" stroke-width="2.5" stroke-linejoin="round" points="%s"/>', $color, implode(' ', $coords)));
    }

    private static function uri(int $width, int $height, string $body): string
    {
        $svg = sprintf('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>', $width, $height, $width, $height, $body);

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }
}
