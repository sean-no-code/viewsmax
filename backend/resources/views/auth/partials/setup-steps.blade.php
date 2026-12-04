{{--
    The agent signup steps, shared by /register/goals, /register/setup and
    /register/billing. $current is 'goals', 'setup' or 'billing'; the card
    step shows only while the paywall applies ($needsCard).
--}}
@php
    $steps = array_filter([
        'verify' => 'Verify email',
        'goals' => 'Your goals',
        'setup' => 'Connect channels',
        'billing' => $needsCard ? 'Add a card' : null,
        'finish' => $hasAgent ? 'Grant '.($client ?? 'your AI agent').' access' : 'Open ViewsMax',
    ]);
    $currentIndex = array_search($current, array_keys($steps), true);
@endphp
<div class="card-description setup-steps">
    @foreach (array_values($steps) as $i => $label)
        <span class="setup-step {{ $i < $currentIndex ? 'done' : ($i === $currentIndex ? 'current' : '') }}"><b>{{ $i < $currentIndex ? '✓' : $i + 1 }}</b> {{ $label }}</span>
    @endforeach
</div>
<style>
    .setup-steps { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 18px; }
    .setup-step { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; color: var(--muted-foreground); }
    .setup-step b { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 999px; background: var(--border); color: var(--foreground); font-size: 12px; }
    .setup-step.current { color: var(--foreground); font-weight: 600; }
    .setup-step.current b { background: var(--vm-red); color: #fff; }
    .setup-step.done b { background: #16A34A; color: #fff; }
</style>
