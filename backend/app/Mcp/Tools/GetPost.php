<?php

namespace App\Mcp\Tools;

use App\Mcp\NextSteps;
use App\Mcp\Reply;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Get a post')]
#[IsReadOnly(true)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class GetPost extends ViewsMaxTool
{
    protected function requiresWrite(): bool
    {
        return false;
    }

    public function name(): string
    {
        return 'get_post';
    }

    public function description(): string
    {
        return 'Fetch one post by id, including each platform target\'s publish '
            . 'status (pending, publishing, published, failed) and error message.';
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema->integer('id')->description('The post id.')->required();
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = $this->validate($arguments, ['id' => 'required|integer']);

        $post = $this->user()->posts()->with('targets')->find($validated['id']);

        if (! $post) {
            return Reply::notFound("Post {$validated['id']} not found.", NextSteps::FIND_POST);
        }

        return $this->serializePost($post);
    }
}
