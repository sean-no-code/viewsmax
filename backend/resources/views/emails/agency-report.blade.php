@extends('emails.agency.layout', ['title' => $title])

@section('body')
    <p>Hello,</p>

    <p>Here is the performance report for <strong>{{ $period }}</strong> from {{ $agencyName }}. It is attached as a PDF.</p>

    <p>It covers followers and engagement, the best posts of the period and, where tracked, offer clicks and revenue.</p>
@endsection
