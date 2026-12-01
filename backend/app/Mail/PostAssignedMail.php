<?php

namespace App\Mail;

use App\Models\Post;
use App\Models\PostReviewComment;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Support\Str;

/**
 * A post waits on the recipient: "{by} assigned you a post to review", or,
 * with a decision, "{by} approved / asked for changes on a post" (a client on
 * the no-login review link). Links to the post in the composer.
 */
class PostAssignedMail extends Mailable
{
    public function __construct(
        public Post $post,
        public string $recipientName,
        public string $byName,
        public ?string $decision = null,
        public ?string $note = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->headline());
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.post-assigned',
            with: [
                'title' => $this->headline(),
                'recipientName' => $this->recipientName,
                'caption' => Str::limit((string) $this->post->caption, 400),
                'note' => $this->note,
                'url' => rtrim((string) config('app.frontend_url'), '/').'/dashboard/post/'.$this->post->id,
            ],
        );
    }

    private function headline(): string
    {
        return match ($this->decision) {
            PostReviewComment::KIND_APPROVED => "{$this->byName} approved a post",
            PostReviewComment::KIND_CHANGES_REQUESTED => "{$this->byName} asked for changes to a post",
            default => "{$this->byName} assigned you a post to review",
        };
    }
}
