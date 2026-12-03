<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\PostController;
use App\Mcp\Reply;
use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('List posts')]
#[IsReadOnly(true)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class ListPosts extends ViewsMaxTool
{
    protected function requiresWrite(): bool
    {
        return false;
    }

    public function name(): string
    {
        return 'list_posts';
    }

    public function description(): string
    {
        return 'List the user\'s posts, newest first, with per-platform publish status. '
            . 'Filter by status (draft, scheduled, posted) and/or a scheduled_at date '
            . 'window (from/to, ISO-8601). Captions over 300 characters are cut (caption_truncated); '
            . 'get_post returns the whole post. Returns one page at a time (' . self::PAGE_SIZE . ' by default); when '
            . 'has_more is true, ask for the next page.';
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->raw('status', ['type' => 'string', 'enum' => CreatePost::STATUSES, 'description' => 'draft, scheduled, or posted.'])
            ->string('from')->description('Earliest scheduled_at (ISO-8601 date).')->optional()
            ->string('to')->description('Latest scheduled_at (ISO-8601 date).')->optional()
            ->integer('limit')->description('Posts per page (1-' . self::MAX_PAGE_SIZE . ', default ' . self::PAGE_SIZE . ').')->optional()
            ->integer('page')->description('Page number, starting at 1. Check has_more in the reply for further pages.')->optional();
    }

    /** Caption characters shown per post in the list; get_post has the whole caption. */
    private const CAPTION_CHARS = 300;

    /**
     * A post for the list: long captions are cut (a page of 3,000-character
     * captions would not fit a tool result), empty target fields are dropped,
     * and the per-post next_steps text, the same few sentences on every row,
     * is left to get_post.
     */
    private function summarize(Post $post): array
    {
        $row = $this->serializePost($post);
        unset($row['next_steps']);

        // A target's error, platform post id and publish time exist only once
        // it has published or failed; the empty ones are left out of the list.
        $row['targets'] = array_map(
            fn (array $target) => array_filter($target, fn ($value) => $value !== null),
            $row['targets']
        );

        if (mb_strlen((string) $row['caption']) > self::CAPTION_CHARS) {
            $row['caption'] = mb_substr($row['caption'], 0, self::CAPTION_CHARS) . '…';
            $row['caption_truncated'] = true;
        }

        return $row;
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = Validator::validate($arguments, [
            'status' => 'nullable|string|in:' . implode(',', [Post::STATUS_DRAFT, Post::STATUS_SCHEDULED, Post::STATUS_POSTED]),
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            ...self::pageRules(),
        ]);

        // PostController::index has no limit concept, so page after delegating.
        return $this->callController(
            fn (Request $request) => app(PostController::class)->index($request),
            array_intersect_key($validated, array_flip(['status', 'from', 'to'])),
            fn (array $data) => self::pageOf($data['data'], $validated, 'posts', fn ($post) => $this->summarize($post))
                + ['next_steps' => 'Each post has its own publish_result. For a post\'s full caption call get_post; '
                    . 'to change a draft or scheduled post call update_post.']
        );
    }
}
