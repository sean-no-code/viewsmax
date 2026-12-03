<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\OutlierBreakdownController;
use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Models\OutlierVideo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Generate an outlier breakdown')]
#[IsReadOnly(false)]
#[IsDestructive(false)]
#[IsOpenWorld(true)]
class GenerateOutlierBreakdown extends ViewsMaxTool
{
    public function name(): string
    {
        return 'generate_outlier_breakdown';
    }

    public function description(): string
    {
        return 'Queue an AI breakdown of an outlier video: the AI watches it and returns the '
            . 'transcript plus an analysis of the hook, structure, visual layout and why it '
            . 'over-performed. Generation runs in the background and '
            . 'takes up to a couple of minutes — poll get_outlier_breakdown until status is '
            . 'completed. Re-running for a video that already has a breakdown returns the '
            . 'existing one instead of regenerating.';
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->raw('platform', self::outlierPlatform())->required()
            ->string('video_id')->description('The platform\'s video id (must already exist — see fetch_outlier).')->required();
    }

    protected function run(array $arguments): array|Reply
    {
        if ($limited = $this->hourlyLimit('generate_breakdown')) {
            return $limited;
        }

        $validated = Validator::validate($arguments, [
            'platform' => 'required|string|in:youtube,tiktok,instagram',
            'video_id' => 'required|string|max:255',
        ]);

        // A video nobody has fetched yet is the usual reason this can't run:
        // say what to do first instead of failing.
        $known = OutlierVideo::where('platform', $validated['platform'])
            ->where('youtube_video_id', $validated['video_id'])
            ->exists();
        if (! $known) {
            return Reply::state(
                'not_fetched',
                "Video {$validated['video_id']} on {$validated['platform']} is not in the outlier database yet.",
                NextSteps::NOT_FETCHED,
            );
        }

        return $this->callController(
            fn (Request $request) => app(OutlierBreakdownController::class)->store($request, $validated['platform'], $validated['video_id']),
            [],
            fn (array $data) => self::serializeBreakdown($data['data'] ?? $data)
        );
    }
}
