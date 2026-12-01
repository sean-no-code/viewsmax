<?php

namespace App\Http\Controllers;

use App\Jobs\SendPostAssignedEmailJob;
use App\Models\Post;
use App\Models\PostReviewComment;
use App\Support\AgencyContext;
use App\Support\BrandScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

/**
 * A post's internal review thread and the approval decision. Runs on the
 * agency owner's posts (AgencyActor) within the brand scope; the author of a
 * comment is the person signed in (AgencyContext::actor), never the owner
 * whose data it is.
 */
class PostReviewController extends Controller
{
    public function index(Request $request, string $post): JsonResponse
    {
        $post = $this->find($post);

        return response()->json([
            'success' => true,
            'data' => $post->reviewComments()->with('user:id,name')->get()->map->toApiArray()->values(),
        ]);
    }

    public function store(Request $request, string $post): JsonResponse
    {
        $post = $this->find($post);
        $data = $request->validate(['body' => ['required', 'string', 'max:5000']]);

        $comment = $post->reviewComments()->create([
            'user_id' => AgencyContext::actor($request)->id,
            'kind' => PostReviewComment::KIND_COMMENT,
            'body' => $data['body'],
        ]);

        return response()->json(['success' => true, 'data' => $comment->load('user:id,name')->toApiArray()], 201);
    }

    public function destroy(Request $request, string $post, int $comment): JsonResponse
    {
        $comment = $this->find($post)->reviewComments()->findOrFail($comment);

        if ($comment->user_id !== AgencyContext::actor($request)->id && ! AgencyContext::isAdmin($request)) {
            return response()->json(['success' => false, 'message' => 'You can only delete your own comments.'], 403);
        }

        $comment->delete();

        return response()->json(['success' => true, 'message' => 'Comment deleted']);
    }

    /**
     * POST /api/posts/{post}/review {decision: approved|changes_requested,
     * body?, assigned_to_user_id?} — agency admins. Approving moves the post
     * to `approved` (someone still schedules it or posts it now); requesting
     * changes keeps it in review, optionally handing it to someone else.
     */
    public function decide(Request $request, string $post): JsonResponse
    {
        if (! AgencyContext::isAdmin($request)) {
            return response()->json(['success' => false, 'code' => 'approval_required', 'message' => 'Only an agency admin can approve posts.'], 403);
        }

        $post = $this->find($post);
        $owner = Auth::user();
        $data = $request->validate([
            'decision' => ['required', Rule::in(PostReviewComment::DECISIONS)],
            'body' => ['nullable', 'string', 'max:5000'],
            'assigned_to_user_id' => ['nullable', 'integer', Rule::in(array_merge([$owner->id], $owner->agencyMembers()->pluck('user_id')->all()))],
        ]);

        if (! in_array($post->status, [Post::STATUS_DRAFT, Post::STATUS_REVIEW, Post::STATUS_APPROVED], true)) {
            return response()->json(['success' => false, 'message' => 'Only a post that hasn’t been scheduled or published can be reviewed.'], 422);
        }

        $actor = AgencyContext::actor($request);
        $post->reviewComments()->create([
            'user_id' => $actor->id,
            'kind' => $data['decision'],
            'body' => $data['body'] ?? null,
        ]);

        $assignedBefore = $post->assigned_to_user_id;
        $post->status = $data['decision'] === PostReviewComment::KIND_APPROVED ? Post::STATUS_APPROVED : Post::STATUS_REVIEW;
        if (array_key_exists('assigned_to_user_id', $data)) {
            $post->assigned_to_user_id = $data['assigned_to_user_id'];
        }
        $post->save();

        if ($post->assigned_to_user_id && $post->assigned_to_user_id !== $assignedBefore && $post->assigned_to_user_id !== $actor->id) {
            SendPostAssignedEmailJob::dispatch($post->id, $post->assigned_to_user_id, $actor->name ?: 'Someone');
        }

        return response()->json($post->load(PostController::RELATIONS)->loadCount('reviewComments'));
    }

    private function find(string $id): Post
    {
        return BrandScope::for()->applyToPosts(Auth::user()->posts()->getQuery())->findOrFail($id);
    }
}
