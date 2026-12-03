<?php

namespace App\Mcp\Tools;

use App\Mcp\NextSteps;
use App\Mcp\Reply;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Delete a post')]
#[IsReadOnly(false)]
#[IsDestructive(true)]
#[IsOpenWorld(false)]
class DeletePost extends ViewsMaxTool
{
    public function name(): string
    {
        return 'delete_post';
    }

    public function description(): string
    {
        return 'Delete a post and its platform targets. Does not remove content '
            . 'already published to the platforms.';
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema->integer('id')->description('The post id.')->required();
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = $this->validate($arguments, ['id' => 'required|integer']);

        $post = $this->user()->posts()->find($validated['id']);

        if (! $post) {
            return Reply::notFound("Post {$validated['id']} not found.", NextSteps::FIND_POST);
        }

        $post->delete();

        return [
            'deleted' => true,
            'id' => (int) $validated['id'],
            'next_steps' => 'Tell the user the post is deleted. Anything it already published stays on the platforms.',
        ];
    }
}
