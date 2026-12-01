<?php

namespace App\Jobs;

use App\Mail\PostAssignedMail;
use App\Models\Post;
use App\Models\User;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/**
 * Tells someone a post now waits on them in the review workflow: assigned to
 * them by a colleague, or decided on by a client through the review link
 * ($decision set). Sent from the queue so a slow mailer never holds up saving
 * the post; a post or person deleted since is skipped.
 */
class SendPostAssignedEmailJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(
        public int $postId,
        public int $recipientId,
        public string $byName,
        public ?string $decision = null,
        public ?string $note = null,
    ) {}

    public function handle(): void
    {
        $post = Post::find($this->postId);
        $recipient = User::find($this->recipientId);

        if (! $post || ! $recipient) {
            return;
        }

        Mail::to($recipient->email)->send(new PostAssignedMail($post, $recipient->name ?: $recipient->email, $this->byName, $this->decision, $this->note));

        Log::channel('agency')->info($this->decision ? 'Review decision emailed' : 'Post assignment emailed', [
            'post_id' => $post->id,
            'recipient_id' => $recipient->id,
            'decision' => $this->decision,
        ]);
    }
}
