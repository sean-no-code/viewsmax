<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Support\Carbon;

/** A scheduled agency report: a short note with the PDF attached. */
class AgencyReportMail extends Mailable
{
    public function __construct(
        public string $agencyName,
        public ?string $brandName,
        public Carbon $periodStart,
        public Carbon $periodEnd,
        public string $pdf,
        public string $filename,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "{$this->agencyName}: ".($this->brandName ?? 'All brands').' report, '.$this->period());
    }

    public function content(): Content
    {
        return new Content(view: 'emails.agency-report', with: [
            'title' => ($this->brandName ?? 'All brands').' performance report',
            'agencyName' => $this->agencyName,
            'period' => $this->period(),
        ]);
    }

    public function attachments(): array
    {
        return [Attachment::fromData(fn () => $this->pdf, $this->filename)->withMime('application/pdf')];
    }

    private function period(): string
    {
        return $this->periodStart->format('j M').' – '.$this->periodEnd->format('j M Y');
    }
}
