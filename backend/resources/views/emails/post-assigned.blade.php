@extends('emails.agency.layout', ['title' => $title])

@section('body')
    <p>Hi {{ $recipientName }},</p>

    <p>{{ $title }}.</p>

    @if ($caption !== '')
        <div class="quote">{{ $caption }}</div>
    @endif

    @if ($note)
        <p><strong>Note:</strong></p>
        <div class="quote">{{ $note }}</div>
    @endif

    <div style="text-align: center;">
        <a href="{{ $url }}" class="button">Open the post</a>
    </div>
@endsection
