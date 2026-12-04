@extends('oauth.layout')

@section('title', 'Tell us about you — ViewsMax')
@section('width', '40rem')

{{--
    The goals step of the agent signup flow: the same three questions as the
    SPA wizard's first step (frontend/src/components/onboarding/GoalsStep.tsx),
    with the same English labels (locales/en onboarding.goals.*). Slugs come
    from App\Models\OnboardingProfile; OnboardingProfileRequest validates.
    Works without JavaScript; the script only greys out goals past the limit.
--}}
@php
    $personaLabels = [
        'creator' => 'Creator / personal brand',
        'ai_creator' => 'AI video creator',
        'clipper' => 'Clipper',
        'affiliate' => 'Affiliate or UGC marketer',
        'business' => 'Business or brand owner',
        'agency' => 'Agency or freelancer managing clients',
        'other' => 'Other',
    ];
    $goalLabels = [
        'grow_audience' => 'Grow my audience',
        'proven_ideas' => 'Find proven ideas before I post',
        'post_consistently' => 'Post consistently and save time',
        'monetize_deals' => 'Make money from affiliate deals and sponsorships',
        'sell_product' => 'Sell my own product or service',
        'get_leads' => 'Get leads or clients',
        'manage_accounts' => 'Manage several accounts or clients',
        'other' => 'Other',
    ];
    $oldGoals = (array) old('goals', []);
@endphp

@section('content')
    <div class="card">
        <h1 class="card-title">Tell us about you</h1>
        @include('auth.partials.setup-steps', ['current' => 'goals'])

        @if (session('status'))
            <div class="status">{{ session('status') }}</div>
        @endif
        @if ($errors->any())
            <div class="error">
                @foreach ($errors->all() as $message)
                    <div>{{ $message }}</div>
                @endforeach
            </div>
        @endif

        <div class="goals-head">
            <h2 class="goals-title">What are you here to do?</h2>
            <span class="goals-badge">30 seconds</span>
        </div>
        <p class="muted goals-lede">Your answers shape what we recommend for you, and what we build next.</p>

        <form method="post" action="{{ route('register.goals.store') }}" class="goals-form">
            @csrf

            <fieldset class="goals-q">
                <legend><span class="goals-n goals-n-red">1</span><span>Who are you? <span class="goals-hint">Pick one</span></span></legend>
                <div class="chips">
                    @foreach (array_keys(\App\Models\OnboardingProfile::PERSONAS) as $slug)
                        <label class="chip chip-red">
                            <input type="radio" name="persona" value="{{ $slug }}" @checked(old('persona') === $slug) required>
                            <span>{{ $personaLabels[$slug] ?? $slug }}</span>
                        </label>
                    @endforeach
                </div>
                <input type="text" name="persona_other" value="{{ old('persona_other') }}" maxlength="120"
                       class="goals-other persona-other" placeholder="Tell us in a few words" aria-label="Who you are, in a few words">
            </fieldset>

            <fieldset class="goals-q">
                <legend><span class="goals-n goals-n-volt">2</span><span>What do you want to achieve? <span class="goals-hint">Pick up to {{ $maxGoals }}</span></span></legend>
                <div class="chips" data-max="{{ $maxGoals }}">
                    @foreach (array_keys(\App\Models\OnboardingProfile::GOALS) as $slug)
                        <label class="chip chip-volt">
                            <input type="checkbox" name="goals[]" value="{{ $slug }}" @checked(in_array($slug, $oldGoals, true))>
                            <span>{{ $goalLabels[$slug] ?? $slug }}</span>
                        </label>
                    @endforeach
                </div>
                <input type="text" name="goals_other" value="{{ old('goals_other') }}" maxlength="120"
                       class="goals-other goal-other" placeholder="What else are you after?" aria-label="What else you are after">
            </fieldset>

            <div class="goals-q">
                <label for="goals-note" class="goals-note-label"><span class="goals-n">3</span><span>What would make ViewsMax a win for you in the next 90 days? <span class="goals-hint">Optional</span></span></label>
                <textarea id="goals-note" name="note" rows="2" maxlength="300" placeholder="A sentence or two in your own words">{{ old('note') }}</textarea>
            </div>

            <button type="submit" class="btn btn-primary goals-submit">Continue</button>
        </form>
    </div>

    <script>
        // Grey out the remaining goals once the limit is picked (the server checks it too).
        (function () {
            var group = document.querySelector('.chips[data-max]');
            if (!group) return;
            var max = parseInt(group.getAttribute('data-max'), 10);
            var boxes = group.querySelectorAll('input[type=checkbox]');
            function sync() {
                var picked = group.querySelectorAll('input:checked').length;
                boxes.forEach(function (b) { b.disabled = !b.checked && picked >= max; });
            }
            group.addEventListener('change', sync);
            sync();
        })();
    </script>

    <style>
        .card { max-width: none; }
        .goals-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 8px; }
        .goals-title { font-family: var(--font-display); font-size: 20px; font-weight: 700; letter-spacing: -.01em; margin: 0; }
        .goals-badge { font-size: 11px; font-weight: 700; letter-spacing: .02em; text-transform: uppercase; padding: 3px 9px; border-radius: 999px; background: #E3FBF7; color: #0B7F6F; }
        .goals-lede { font-size: 13px; margin: 4px 0 0; }
        .goals-q { border: 0; padding: 0; margin: 20px 0 0; min-width: 0; }
        .goals-q legend, .goals-note-label { display: flex; align-items: flex-start; gap: 8px; padding: 0; font-size: 15px; font-weight: 700; line-height: 22px; margin-bottom: 10px; }
        .goals-hint { font-size: 12px; font-weight: 400; color: var(--muted-foreground); margin-left: 4px; white-space: nowrap; }
        .goals-n { display: inline-grid; place-items: center; width: 20px; height: 20px; margin-top: 1px; flex-shrink: 0; border-radius: 999px; font-size: 11px; font-weight: 800; background: var(--paper-2); color: var(--ink-on-paper-2); }
        .goals-n-red { background: #FFE7EA; color: #B8001A; }
        .goals-n-volt { background: #E3FBF7; color: #0B7F6F; }
        .chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .chip { position: relative; display: inline-flex; align-items: center; margin: 0; padding: 8px 14px; border: 1px solid var(--line-2); border-radius: 999px; background: var(--paper-0); font-size: 14px; font-weight: 600; line-height: 1.2; cursor: pointer; transition: all 150ms ease; }
        .chip input { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; pointer-events: none; }
        .chip:hover { border-color: var(--ink-on-paper-3); background: var(--paper-1); }
        .chip:has(input:focus-visible) { box-shadow: 0 0 0 2px var(--background), 0 0 0 4px var(--ring); }
        .chip-red:has(input:checked) { background: var(--vm-red); border-color: var(--vm-red); color: #fff; }
        .chip-volt:has(input:checked) { background: var(--vm-volt); border-color: var(--vm-volt); color: var(--ink-900); }
        .chip:has(input:disabled) { opacity: .45; cursor: default; }
        /* The write-in boxes show once "Other" is picked (always, in a browser without :has). */
        .goals-other { margin: 10px 0 0; }
        @supports selector(:has(*)) {
            .goals-other { display: none; }
            .goals-q:has(input[name=persona][value=other]:checked) .persona-other,
            .goals-q:has(input[name="goals[]"][value=other]:checked) .goal-other { display: block; }
        }
        textarea { width: 100%; min-height: 58px; padding: 10px 12px; font-family: var(--font-body); font-size: 14px; color: var(--foreground); background: var(--background); border: 1px solid var(--input); border-radius: calc(var(--radius) - 2px); outline: none; resize: vertical; }
        textarea:focus-visible { box-shadow: 0 0 0 2px var(--background), 0 0 0 4px var(--ring); }
        .goals-submit { margin-top: 20px; }
    </style>
@endsection
