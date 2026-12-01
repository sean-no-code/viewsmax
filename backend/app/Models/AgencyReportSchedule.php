<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/** An emailed PDF report of analytics pages (see the create migration). */
class AgencyReportSchedule extends Model
{
    public const WEEKLY = 'weekly';

    public const MONTHLY = 'monthly';

    public const FREQUENCIES = [self::WEEKLY, self::MONTHLY];

    /** profile = Profile Performance, posts = Post Performance, revenue = Revenue Growth, youtube = Channel Analytics. */
    public const REPORTS = ['profile', 'posts', 'revenue', 'youtube'];

    protected $fillable = ['user_id', 'brand_id', 'frequency', 'recipients', 'reports', 'last_sent_at'];

    protected function casts(): array
    {
        return [
            'recipients' => 'array',
            'reports' => 'array',
            'last_sent_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    /**
     * The last full period before $now: the previous Monday–Sunday, or the
     * previous calendar month.
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    public function lastPeriod(?Carbon $now = null): array
    {
        $now ??= now();

        if ($this->frequency === self::MONTHLY) {
            $start = $now->copy()->startOfMonth()->subMonthNoOverflow();

            return [$start, $start->copy()->endOfMonth()->startOfDay()];
        }

        $start = $now->copy()->startOfWeek(Carbon::MONDAY)->subWeek();

        return [$start, $start->copy()->addDays(6)];
    }

    /**
     * Due once the current week / month has started and nothing was sent since.
     * A schedule made during the current period first sends at the next one.
     */
    public function isDue(?Carbon $now = null): bool
    {
        $now ??= now();
        $periodStart = $this->frequency === self::MONTHLY
            ? $now->copy()->startOfMonth()
            : $now->copy()->startOfWeek(Carbon::MONDAY);

        return ($this->last_sent_at ?? $this->created_at)->lt($periodStart);
    }

    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'brand' => $this->brand ? ['id' => $this->brand->id, 'name' => $this->brand->name] : null,
            'frequency' => $this->frequency,
            'recipients' => $this->recipients,
            'reports' => $this->reports,
            'last_sent_at' => $this->last_sent_at?->toIso8601String(),
        ];
    }
}
