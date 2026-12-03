<?php

namespace App\Mcp\Tools;

use App\Http\Controllers\TrackingLinkController;
use App\Mcp\NextSteps;
use App\Mcp\Reply;
use App\Mcp\Tools\Concerns\RequiresMonetization;
use App\Mcp\Tools\Concerns\SerializesOffers;
use App\Models\TrackingLink;
use Illuminate\Support\Facades\Validator;
use Laravel\Mcp\Server\Tools\Annotations\IsDestructive;
use Laravel\Mcp\Server\Tools\Annotations\IsOpenWorld;
use Laravel\Mcp\Server\Tools\Annotations\IsReadOnly;
use Laravel\Mcp\Server\Tools\Annotations\Title;
use Laravel\Mcp\Server\Tools\ToolInputSchema;

#[Title('Create a tracking link')]
#[IsReadOnly(false)]
#[IsDestructive(false)]
#[IsOpenWorld(false)]
class CreateTrackingLink extends ViewsMaxTool
{
    use RequiresMonetization;
    use SerializesOffers;

    public function name(): string
    {
        return 'create_tracking_link';
    }

    public function description(): string
    {
        return 'Create a tracking link for an offer, to place in a video description, '
            . 'email, social bio, etc. Placement is one of: video, email, x, linkedin, '
            . 'podcast, blog, website, tiktok, ad, instagram, beehiiv, other — attaching '
            . 'a youtube_video_id or beehiiv_post_id auto-sets the matching placement. '
            . "Each call creates a new tracking link, so don't repeat a call that already succeeded."
            . self::PLAN_NOTE;
    }

    public function schema(ToolInputSchema $schema): ToolInputSchema
    {
        return $schema
            ->integer('tracking_event_id')->description('The offer id the link belongs to.')->required()
            ->raw('placement', [
                'type' => 'string',
                'enum' => self::PLACEMENTS,
                'description' => 'Where the link will be placed. Default: other.',
            ])
            ->string('name')->description('Display name.')->optional()
            ->string('description')->description('Notes about this link.')->optional()
            ->string('youtube_video_id')->description('Attach to one of the user\'s YouTube videos.')->optional()
            ->string('beehiiv_post_id')->description('Attach to one of the user\'s Beehiiv posts (from a connected Beehiiv account) for newsletter reach tracking.')->optional();
    }

    /** Placements the controller accepts for a single-placement link. */
    public const PLACEMENTS = [
        TrackingLink::PLACEMENT_VIDEO, TrackingLink::PLACEMENT_EMAIL, TrackingLink::PLACEMENT_X,
        TrackingLink::PLACEMENT_LINKEDIN, TrackingLink::PLACEMENT_PODCAST, TrackingLink::PLACEMENT_BLOG,
        TrackingLink::PLACEMENT_WEBSITE, TrackingLink::PLACEMENT_TIKTOK, TrackingLink::PLACEMENT_AD,
        TrackingLink::PLACEMENT_INSTAGRAM, TrackingLink::PLACEMENT_BEEHIIV, TrackingLink::PLACEMENT_OTHER,
    ];

    protected function run(array $arguments): array|Reply
    {
        $validated = Validator::validate($arguments, ['tracking_event_id' => 'required|integer']);

        $offer = $this->user()->offers()->find($validated['tracking_event_id']);
        if (! $offer) {
            return self::offerNotFound($validated['tracking_event_id']);
        }

        return $this->callController(
            fn ($request) => app(TrackingLinkController::class)->store($request),
            $arguments,
            fn (array $link) => [
                'id' => $link['id'],
                'offer_id' => $offer->id,
                'name' => $link['name'] ?? null,
                'placement' => $link['placement'] ?? null,
                'url' => self::trackedUrl((string) $offer->offer_url, (string) ($link['parameter_id'] ?? '')),
                'created_at' => $link['created_at'] ?? null,
                'next_steps' => NextSteps::LINK_CREATED,
            ],
        );
    }
}
