<?php

namespace App\Console\Commands;

use App\Models\OnboardingProfile;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;

/**
 * What new signups say they are here to do (the onboarding goals step):
 * counts by persona, goal and audience size, then the write-ins — "other"
 * personas and goals, and the free-text notes — which are the roadmap
 * signal the step exists to collect.
 */
class OnboardingGoalsReport extends Command
{
    protected $signature = 'onboarding:goals
        {--days=30 : Only count answers saved in the last N days (0 for all time)}
        {--notes=20 : How many recent write-ins and notes to list}';

    protected $description = 'Report what new signups said they want from ViewsMax (persona, goals, audience size, write-ins).';

    public function handle(): int
    {
        $days = (int) $this->option('days');
        $query = OnboardingProfile::query()->latest('created_at');
        if ($days > 0) {
            $query->where('created_at', '>=', now()->subDays($days));
        }

        /** @var Collection<int, OnboardingProfile> $profiles */
        $profiles = $query->get();
        $window = $days > 0 ? "last {$days} days" : 'all time';

        if ($profiles->isEmpty()) {
            $this->info("No onboarding goals saved ({$window}).");

            return self::SUCCESS;
        }

        $this->info("Onboarding goals — {$profiles->count()} answers ({$window})");

        $this->section('Persona', $this->tally($profiles, OnboardingProfile::PERSONAS, fn ($p) => [$p->persona]), $profiles->count());
        $this->section('Goals (up to 3 each)', $this->tally($profiles, OnboardingProfile::GOALS, fn ($p) => $p->goals ?? []), $profiles->count());
        $this->section('Audience size', $this->tally($profiles, OnboardingProfile::STAGES, fn ($p) => $p->stage ? [$p->stage] : []), $profiles->count());

        $limit = max(1, (int) $this->option('notes'));

        $writeIns = $profiles
            ->flatMap(fn ($p) => array_filter([
                $p->persona_other ? [$p->created_at, 'persona', $p->persona_other] : null,
                $p->goals_other ? [$p->created_at, 'goal', $p->goals_other] : null,
            ]))
            ->take($limit);
        if ($writeIns->isNotEmpty()) {
            $this->newLine();
            $this->line('<comment>"Other" write-ins</comment>');
            $this->table(['When', 'Field', 'They wrote'], $writeIns->map(fn ($r) => [$r[0]->toDateString(), $r[1], $r[2]])->all());
        }

        $notes = $profiles->filter(fn ($p) => $p->note)->take($limit);
        if ($notes->isNotEmpty()) {
            $this->newLine();
            $this->line('<comment>A win in the next 90 days (their words)</comment>');
            $this->table(['When', 'Persona', 'Note'], $notes->map(fn ($p) => [$p->created_at->toDateString(), $p->personaLabel(), $p->note])->all());
        }

        return self::SUCCESS;
    }

    /** Count how many profiles chose each slug, in the catalog's order. */
    private function tally(Collection $profiles, array $catalog, callable $pick): array
    {
        $counts = array_fill_keys(array_keys($catalog), 0);
        foreach ($profiles as $profile) {
            foreach ($pick($profile) as $slug) {
                if (array_key_exists($slug, $counts)) {
                    $counts[$slug]++;
                }
            }
        }

        return $counts;
    }

    private function section(string $title, array $counts, int $total): void
    {
        $this->newLine();
        $this->line("<comment>{$title}</comment>");
        $this->table(['Answer', 'Users', '%'], collect($counts)->map(fn ($n, $slug) => [
            $slug, $n, $total ? round(100 * $n / $total).'%' : '0%',
        ])->values()->all());
    }
}
