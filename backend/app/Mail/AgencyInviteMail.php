<?php

namespace App\Mail;

use App\Services\AgencyInvites;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * "{Agency} added you to ViewsMax": a set-password link (the password-reset
 * token, accepted by POST /api/reset-password, which also accepts the invite).
 */
class AgencyInviteMail extends Mailable
{
    public function __construct(
        public string $token,
        public string $email,
        public string $agencyName,
        public string $memberName,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "{$this->agencyName} invited you to ViewsMax");
    }

    public function content(): Content
    {
        $url = rtrim((string) config('app.frontend_url'), '/')
            .'/reset-password?invite=1&token='.$this->token.'&email='.urlencode($this->email);

        return new Content(
            view: 'emails.agency-invite',
            with: [
                'url' => $url,
                'agencyName' => $this->agencyName,
                'memberName' => $this->memberName,
                'days' => AgencyInvites::INVITE_DAYS,
            ],
        );
    }
}
