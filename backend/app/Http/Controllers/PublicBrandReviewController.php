<?php

namespace App\Http\Controllers;

use App\Jobs\SendPostAssignedEmailJob;
use App\Models\AgencyBranding;
use App\Models\BrandReviewLink;
use App\Models\Post;
use App\Models\PostReviewComment;
use App\Support\AgencyAccess;
use App\Support\BrandScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

/**
 * The client's no-login review page (GET/POST /api/review/{token}…). No
 * account: the link is the credential, plus an optional password whose pass
 * travels in X-Review-Pass. Only the link's brand, only posts in review or
 * approved, and nothing about the agency beyond its public name and logo.
 *
 *  - unknown or malformed token          404
 *  - turned off, or the agency lapsed    410
 *  - password set and no valid pass      401 password_required
 */
class PublicBrandReviewController extends Controller
{
    private const WAITING = [Post::STATUS_REVIEW, Post::STATUS_APPROVED];

    public function show(Request $request, string $token): JsonResponse
    {
        $link = $this->link($request, $token);
        $link->forceFill(['last_viewed_at' => now()])->saveQuietly();

        $posts = $this->posts($link)
            ->with(['targets.socialAccount:id,name,username', 'reviewComments.user:id,name'])
            ->orderByRaw('scheduled_at IS NULL')
            ->orderBy('scheduled_at')
            ->latest('id')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $this->header($link) + [
                'posts' => $posts->map(fn (Post $post) => $this->present($post))->values(),
            ],
        ]);
    }

    /** POST {password} → {pass} for X-Review-Pass. */
    public function unlock(Request $request, string $token): JsonResponse
    {
        $link = $this->link($request, $token, needPass: false);
        $data = $request->validate(['password' => ['required', 'string', 'max:100']]);

        if (! $link->checkPassword($data['password'])) {
            return response()->json(['success' => false, 'code' => 'password_wrong', 'message' => 'That password isn’t right.'], 401);
        }

        return response()->json(['success' => true, 'data' => ['pass' => $link->pass()]]);
    }

    public function comment(Request $request, string $token, int $post): JsonResponse
    {
        $link = $this->link($request, $token);
        $post = $this->posts($link)->findOrFail($post);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $comment = $post->reviewComments()->create([
            'author_name' => $data['name'],
            'kind' => PostReviewComment::KIND_COMMENT,
            'body' => $data['body'],
        ]);

        return response()->json(['success' => true, 'data' => $comment->toApiArray()], 201);
    }

    /**
     * POST {name, decision: approved|changes_requested, body?}. Approving marks
     * the post approved (the agency still schedules it); asking for changes
     * puts it back in review. The assignee — or the owner when nobody is — is
     * emailed.
     */
    public function decide(Request $request, string $token, int $post): JsonResponse
    {
        $link = $this->link($request, $token);
        $post = $this->posts($link)->findOrFail($post);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'decision' => ['required', Rule::in(PostReviewComment::DECISIONS)],
            'body' => ['nullable', 'string', 'max:5000'],
        ]);

        $post->reviewComments()->create([
            'author_name' => $data['name'],
            'kind' => $data['decision'],
            'body' => $data['body'] ?? null,
        ]);
        $post->update(['status' => $data['decision'] === PostReviewComment::KIND_APPROVED ? Post::STATUS_APPROVED : Post::STATUS_REVIEW]);

        SendPostAssignedEmailJob::dispatch($post->id, $post->assigned_to_user_id ?? $link->user_id, $data['name'], $data['decision'], $data['body'] ?? null);

        Log::channel('agency')->info('Client review decision', [
            'owner_id' => $link->user_id,
            'brand_id' => $link->brand_id,
            'post_id' => $post->id,
            'decision' => $data['decision'],
        ]);

        return response()->json(['success' => true, 'data' => $this->present($post->fresh(['targets.socialAccount:id,name,username', 'reviewComments.user:id,name']))]);
    }

    private function link(Request $request, string $token, bool $needPass = true): BrandReviewLink
    {
        $link = BrandReviewLink::fromToken($token);

        if (! $link || ! $link->brand) {
            $this->refuse(404, 'not_found', 'This review link doesn’t exist.');
        }
        if ($link->revoked_at || ! $link->user || ! AgencyAccess::isLive($link->user)) {
            $this->refuse(410, 'link_off', 'This review link has been turned off. Ask the agency for a new one.');
        }
        if ($needPass && ! $link->acceptsPass($request->header('X-Review-Pass'))) {
            throw new HttpResponseException(response()->json([
                'success' => false,
                'code' => 'password_required',
                'message' => 'Enter the password the agency gave you.',
                'data' => $this->header($link),
            ], 401));
        }

        return $link;
    }

    /** Posts of the link's brand waiting for approval. */
    private function posts(BrandReviewLink $link): Builder
    {
        return BrandScope::forBrand($link->user, $link->brand_id)
            ->applyToPosts(Post::query()->where('user_id', $link->user_id))
            ->whereIn('status', self::WAITING);
    }

    private function header(BrandReviewLink $link): array
    {
        $branding = $link->user->agencyBranding ?? new AgencyBranding;

        return [
            'agency' => [
                'name' => AgencyAccess::displayName($link->user),
                'logo_url' => $branding->logoUrl(),
                'accent_color' => $branding->accent_color ?: AgencyBranding::DEFAULT_COLOR,
            ],
            'brand' => ['name' => $link->brand->name],
        ];
    }

    private function present(Post $post): array
    {
        return [
            'id' => $post->id,
            'status' => $post->status,
            'caption' => $post->caption,
            'media' => collect($post->media ?? [])->map(fn ($m) => ['type' => $m['type'] ?? 'image', 'url' => $m['url'] ?? null])->filter(fn ($m) => $m['url'])->values(),
            'scheduled_at' => $post->scheduled_at?->toIso8601String(),
            'targets' => $post->targets->map(fn ($t) => [
                'platform' => $t->platform,
                'account' => $t->socialAccount?->name ?? $t->socialAccount?->username,
                'caption' => $t->caption_override,
            ])->values(),
            'comments' => $post->reviewComments->map->toApiArray()->values(),
        ];
    }

    private function refuse(int $status, string $code, string $message): never
    {
        throw new HttpResponseException(response()->json(['success' => false, 'code' => $code, 'message' => $message], $status));
    }
}
