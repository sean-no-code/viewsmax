@extends('emails.agency.layout', ['title' => 'You’re invited to ViewsMax'])

@section('body')
    <p>Hi {{ $memberName }},</p>

    <p><strong>{{ $agencyName }}</strong> added you to their ViewsMax workspace, where they plan, review and publish social posts and track how they perform.</p>

    <p>Set a password to join:</p>

    <div style="text-align: center;">
        <a href="{{ $url }}" class="button">Set your password</a>
    </div>

    <p>Or copy and paste this link into your browser:</p>
    <p class="link">{{ $url }}</p>

    <p>This link works for {{ $days }} days. If it has run out, ask {{ $agencyName }} to send a new invite.</p>
@endsection
