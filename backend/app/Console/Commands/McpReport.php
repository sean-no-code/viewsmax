<?php

namespace App\Console\Commands;

use App\Mcp\Reply;
use App\Models\McpToolInvocation;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Where the MCP server's error rate comes from: tool calls by tool, outcome
 * and client, from the audit log (mcp_tool_invocations, kept 30 days).
 *
 * Claude's connector directory reports one number for the whole server. This
 * breaks our own record of the same calls down far enough to act on: which
 * tool fails, whether the caller sent bad arguments or we crashed, how slow
 * it is and how large its results get. Requests refused before they reach a
 * tool (429, 401) are not tool calls; they are in storage/logs/mcp-*.log.
 */
class McpReport extends Command
{
    protected $signature = 'mcp:report
        {--days=7 : Count tool calls from the last N days (the log keeps 30)}';

    protected $description = 'Report MCP tool calls by tool, outcome and client: where the error rate comes from.';

    /** Column order: what worked, what was refused on purpose, then the failures. */
    private const OUTCOMES = [
        Reply::OK, Reply::EXPECTED_STATE, Reply::BAD_ARGS, Reply::UPSTREAM, Reply::SERVER_ERROR, Reply::TOO_LARGE,
    ];

    public function handle(): int
    {
        $days = max(1, (int) $this->option('days'));
        $since = now()->subDays($days);

        $rows = McpToolInvocation::where('created_at', '>=', $since)
            ->selectRaw('tool, outcome, client, count(*) as calls, max(response_bytes) as max_bytes')
            ->groupBy('tool', 'outcome', 'client')
            ->get();

        if ($rows->isEmpty()) {
            $this->info("No MCP tool calls in the last {$days} days.");

            return self::SUCCESS;
        }

        $total = (int) $rows->sum('calls');
        $failed = $this->failed($rows);

        $this->info("MCP tool calls, last {$days} days: {$total} calls, {$failed} failed (" . $this->percent($failed, $total) . ')');
        $this->line('Failed is what the client sees as an error: ' . implode(', ', Reply::FAILURES) . '.');
        $this->line('expected_state is a normal result: a limit, a missing step, a question for the user.');
        $this->line('Max bytes is the HTTP response; the size limit is 60,000 characters of result text inside it.');

        $this->newLine();
        $this->line('<comment>By tool</comment>');
        $this->table(
            ['Tool', 'Calls', ...self::OUTCOMES, 'Failed', 'p95 ms', 'Max bytes'],
            $rows->groupBy('tool')
                ->sortByDesc(fn (Collection $group) => $this->failed($group))
                ->map(fn (Collection $group, string $tool) => [
                    $tool,
                    $calls = (int) $group->sum('calls'),
                    ...array_map(fn (string $outcome) => (int) $group->where('outcome', $outcome)->sum('calls'), self::OUTCOMES),
                    $this->percent($this->failed($group), $calls),
                    $this->p95($tool, $since) ?? '-',
                    $group->max('max_bytes') ?? '-',
                ])
                ->values()->all()
        );

        $this->newLine();
        $this->line('<comment>By client</comment>');
        $this->table(
            ['Client', 'Calls', 'Failed'],
            $rows->groupBy(fn ($row) => $row->client ?: '(none)')
                ->sortByDesc(fn (Collection $group) => $group->sum('calls'))
                ->map(fn (Collection $group, string $client) => [
                    Str::limit($client, 60),
                    $calls = (int) $group->sum('calls'),
                    $this->percent($this->failed($group), $calls),
                ])
                ->values()->all()
        );

        $messages = McpToolInvocation::where('created_at', '>=', $since)
            ->whereIn('outcome', Reply::FAILURES)
            ->selectRaw('tool, outcome, error, count(*) as calls')
            ->groupBy('tool', 'outcome', 'error')
            ->orderByDesc('calls')
            ->limit(15)
            ->get();

        if ($messages->isNotEmpty()) {
            $this->newLine();
            $this->line('<comment>Most frequent failures</comment>');
            $this->table(
                ['Calls', 'Tool', 'Outcome', 'Message'],
                $messages->map(fn ($row) => [$row->calls, $row->tool, $row->outcome, Str::limit((string) $row->error, 110)])->all()
            );
        }

        $unrecorded = (int) $rows->whereNull('outcome')->sum('calls');
        if ($unrecorded > 0) {
            $this->newLine();
            $this->line("{$unrecorded} calls have no outcome: they were logged before outcomes were recorded.");
        }

        return self::SUCCESS;
    }

    private function failed(Collection $rows): int
    {
        return (int) $rows->whereIn('outcome', Reply::FAILURES)->sum('calls');
    }

    private function percent(int $part, int $whole): string
    {
        return $whole === 0 ? '0%' : round(100 * $part / $whole, 1) . '%';
    }

    /** The duration 95% of a tool's calls stayed under. */
    private function p95(string $tool, \DateTimeInterface $since): ?int
    {
        $timed = McpToolInvocation::where('created_at', '>=', $since)
            ->where('tool', $tool)
            ->whereNotNull('duration_ms');

        $count = (clone $timed)->count();
        if ($count === 0) {
            return null;
        }

        return (int) $timed->orderBy('duration_ms')
            ->skip(max(0, (int) ceil(0.95 * $count) - 1))
            ->value('duration_ms');
    }
}
