<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\OutlierBreakdownController;
use App\Mcp\Reply;
use Illuminate\Http\Request;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Get an outlier breakdown')]
#[IsReadOnly(true)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class GetOutlierBreakdown extends ViewsMaxTool
{
    protected function requiresWrite(): bool
    {
        return false;
    }

    public function name(): string
    {
        return 'get_outlier_breakdown';
    }

    public function description(): string
    {
        return 'Read the AI breakdown of an outlier video (hook, structure, why it worked, '
            . 'how to replicate it). `status` is none (never generated — call '
            . 'generate_outlier_breakdown), pending/processing (poll again), completed '
            . '(`payload` holds the analysis) or failed (`error`). The transcript is only '
            . 'included with include_transcript; payload.transcript_lines says how long it is.';
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->raw('platform', self::outlierPlatform())->required()
            ->string('video_id')->description('The platform\'s video id.')->required()
            ->boolean('include_transcript')->description('Also return the spoken transcript (up to about 15,000 characters). Default false.')->optional();
    }

    protected function run(array $arguments): array|Reply
    {
        $validated = $this->validate($arguments, [
            'platform' => 'required|string|in:youtube,tiktok,instagram',
            'video_id' => 'required|string|max:255',
            'include_transcript' => 'nullable|boolean',
        ]);

        return $this->callController(
            fn (Request $request) => app(OutlierBreakdownController::class)->show($request, $validated['platform'], $validated['video_id']),
            [],
            fn (array $data) => self::serializeBreakdown($data['data'] ?? $data, (bool) ($validated['include_transcript'] ?? false))
        );
    }
}
