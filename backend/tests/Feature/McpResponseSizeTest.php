<?php

namespace Tests\Feature;

use App\Models\OutlierBreakdown;
use App\Models\OutlierChannel;
use App\Models\OutlierVideo;
use App\Models\Post;
use App\Models\User;
use App\Models\Video;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\CallsMcpTools;
use Tests\TestCase;

/**
 * What tools leave out so their results stay small, and how they say so.
 * (McpToolContractTest holds every tool to the size limit; these pin the
 * behavior behind it.)
 */
class McpResponseSizeTest extends TestCase
{
    use CallsMcpTools;
    use RefreshDatabase;

    public function test_list_offers_is_one_summary_per_offer_and_get_offer_names_the_video_only(): void
    {
        // list_offers used to return each link with its whole video row; the
        // description alone is up to 5,000 characters per link.
        $user = $this->agencyUser();
        Video::create(['youtube_video_id' => 'vid1', 'title' => 'How I grew to 10k', 'description' => 'DESCRIPTION-MARKER ' . str_repeat('lorem ', 300)]);
        $offer = $user->offers()->create(['name' => 'دورة', 'offer_url' => 'https://example.com/course']);
        $offer->links()->create(['youtube_video_id' => 'vid1', 'placement' => 'video', 'name' => 'Pinned comment', 'parameter_id' => 'abc123']);
        $key = $this->mcpKey($user);

        $list = $this->toolText($this->callTool($key, 'list_offers'));
        $this->assertStringNotContainsString('DESCRIPTION-MARKER', $list);
        $this->assertStringNotContainsString('abc123', $list);
        $this->assertStringContainsString('"name":"دورة"', $list);
        $this->assertStringContainsString('"offer_url":"https://example.com/course"', $list);
        $this->assertSame(
            ['id', 'name', 'offer_url', 'created_at', 'link_count', 'clicks', 'link_visitors', 'conversions', 'calls_booked',
                'email_signups', 'revenue', 'video_views', 'view_conversion_rate'],
            array_keys(json_decode($list, true)['offers'][0])
        );

        $detail = $this->toolText($this->callTool($key, 'get_offer', ['id' => $offer->id]));
        $this->assertStringNotContainsString('DESCRIPTION-MARKER', $detail);
        $link = json_decode($detail, true)['links'][0];
        $this->assertSame(['id' => 'vid1', 'title' => 'How I grew to 10k'], $link['video']);
        $this->assertSame('https://example.com/course?trk=abc123', $link['url']);
    }

    public function test_the_transcript_is_left_out_unless_asked_for_and_then_cut_at_a_whole_line(): void
    {
        $channel = OutlierChannel::create(['platform' => 'youtube', 'youtube_channel_id' => 'c1', 'channel_name' => 'Creator']);
        OutlierVideo::create(['platform' => 'youtube', 'channel_id' => $channel->id, 'youtube_video_id' => 'longvideo01', 'title' => 'Long']);
        OutlierVideo::create(['platform' => 'youtube', 'channel_id' => $channel->id, 'youtube_video_id' => 'shortvideo1', 'title' => 'Short']);
        $line = fn (int $i) => ['time' => "{$i}:00", 'text' => str_repeat('word ', 20), 'label' => null];
        OutlierBreakdown::create([
            'platform' => 'youtube', 'video_id' => 'longvideo01', 'status' => OutlierBreakdown::STATUS_COMPLETED,
            'payload' => ['hook' => [['time' => '0:00', 'line' => 'Bold claim', 'note' => 'x']], 'transcript' => array_map($line, range(1, 400))],
        ]);
        OutlierBreakdown::create([
            'platform' => 'youtube', 'video_id' => 'shortvideo1', 'status' => OutlierBreakdown::STATUS_COMPLETED,
            'payload' => ['transcript' => array_map($line, range(1, 5))],
        ]);
        $key = $this->mcpKey($this->agencyUser());

        // By default: the analysis without the transcript (about 20,000
        // characters for a 12-minute video), and how long the transcript is.
        $text = $this->toolText($this->callTool($key, 'get_outlier_breakdown', ['platform' => 'youtube', 'video_id' => 'longvideo01']));
        $default = json_decode($text, true);
        $this->assertArrayNotHasKey('transcript', $default['payload']);
        $this->assertSame(400, $default['payload']['transcript_lines']);
        $this->assertSame('Bold claim', $default['payload']['hook'][0]['line']);
        $this->assertStringContainsString('include_transcript', $default['next_steps']);
        $this->assertLessThan(2000, mb_strlen($text));

        $long = $this->toolJson($this->callTool($key, 'get_outlier_breakdown', [
            'platform' => 'youtube', 'video_id' => 'longvideo01', 'include_transcript' => true,
        ]));
        $this->assertTrue($long['payload']['transcript_truncated']);
        // 100 characters a line, 15,000 characters kept: 150 whole lines.
        $this->assertCount(150, $long['payload']['transcript']);
        $this->assertSame('Bold claim', $long['payload']['hook'][0]['line']);

        $short = $this->toolJson($this->callTool($key, 'get_outlier_breakdown', [
            'platform' => 'youtube', 'video_id' => 'shortvideo1', 'include_transcript' => 'true',
        ]));
        $this->assertCount(5, $short['payload']['transcript']);
        $this->assertArrayNotHasKey('transcript_truncated', $short['payload']);
    }

    public function test_list_posts_cuts_long_captions_and_get_post_returns_them_whole(): void
    {
        $user = $this->agencyUser();
        $long = $user->posts()->create(['caption' => str_repeat('كلمة ', 400), 'status' => Post::STATUS_DRAFT, 'media' => []]);
        $short = $user->posts()->create(['caption' => 'Short one', 'status' => Post::STATUS_DRAFT, 'media' => []]);
        $long->targets()->create(['platform' => 'x', 'status' => 'pending']);
        $key = $this->mcpKey($user);

        $posts = collect($this->toolJson($this->callTool($key, 'list_posts'))['posts'])->keyBy('id');

        $this->assertTrue($posts[$long->id]['caption_truncated']);
        $this->assertSame(301, mb_strlen($posts[$long->id]['caption']));
        $this->assertStringEndsWith('…', $posts[$long->id]['caption']);
        $this->assertSame('Short one', $posts[$short->id]['caption']);
        $this->assertArrayNotHasKey('caption_truncated', $posts[$short->id]);
        // Empty target fields are left out; the state is still there.
        $this->assertSame([['platform' => 'x', 'status' => 'pending']], $posts[$long->id]['targets']);
        $this->assertSame('draft', $posts[$long->id]['publish_result']['state']);

        $whole = $this->toolJson($this->callTool($key, 'get_post', ['id' => $long->id]));
        $this->assertSame(2000, mb_strlen($whole['caption']));
        $this->assertArrayHasKey('error', $whole['targets'][0]);
    }
}
