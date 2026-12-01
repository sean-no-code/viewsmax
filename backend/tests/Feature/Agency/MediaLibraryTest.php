<?php

namespace Tests\Feature\Agency;

use App\Models\AgencyMember;
use App\Models\MediaAsset;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Every upload lands in the media library, filed under the brand being worked
 * in. The library lists what the brand scope allows; media still used by a
 * post that hasn't gone out can't be deleted.
 */
class MediaLibraryTest extends TestCase
{
    use AgencyTestHelpers;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        config(['filesystems.media_disk' => 'local']);
    }

    public function test_an_upload_is_filed_under_the_current_brand(): void
    {
        $owner = $this->agencyOwner();
        $brand = $this->brandFor($owner);

        $this->as($owner, ['X-Brand-Id' => (string) $brand->id])
            ->post('/api/posts/media', ['type' => 'image', 'file' => UploadedFile::fake()->image('a.jpg')])
            ->assertOk();

        $asset = MediaAsset::firstOrFail();
        $this->assertSame($owner->id, $asset->user_id);
        $this->assertSame($brand->id, $asset->brand_id);
        $this->assertSame('image', $asset->type);
        $this->assertGreaterThan(0, $asset->bytes);
        Storage::disk('local')->assertExists($asset->path);
    }

    public function test_a_member_upload_belongs_to_the_owner(): void
    {
        $owner = $this->agencyOwner();
        $brand = $this->brandFor($owner);
        $staff = $this->agencyMember($owner, AgencyMember::ROLE_STAFF, [$brand]);

        $this->as($staff)->post('/api/posts/media', ['type' => 'image', 'file' => UploadedFile::fake()->image('a.jpg')])->assertOk();

        $asset = MediaAsset::firstOrFail();
        $this->assertSame($owner->id, $asset->user_id);
        $this->assertSame($brand->id, $asset->brand_id, 'a staff member with one brand files under it');
        $this->assertStringStartsWith("posts/{$owner->id}/", $asset->path);
    }

    public function test_the_library_follows_the_brand_scope_and_filters_by_type(): void
    {
        $owner = $this->agencyOwner();
        $a = $this->brandFor($owner, 'A');
        $b = $this->brandFor($owner, 'B');
        $this->asset($owner, $a->id, 'image');
        $this->asset($owner, $a->id, 'video');
        $this->asset($owner, $b->id, 'image');
        $this->asset($owner, null, 'image');
        $this->asset(User::factory()->create(), null, 'image');
        $staff = $this->agencyMember($owner, AgencyMember::ROLE_STAFF, [$a]);

        $this->as($owner)->getJson('/api/media')->assertOk()->assertJsonPath('meta.total', 4);
        $this->as($owner, ['X-Brand-Id' => (string) $b->id])->getJson('/api/media')->assertJsonPath('meta.total', 1);
        $this->as($staff)->getJson('/api/media')->assertJsonPath('meta.total', 2);
        $this->as($staff)->getJson('/api/media?type=video')->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.type', 'video');
    }

    public function test_an_admin_refiles_media_under_another_brand(): void
    {
        $owner = $this->agencyOwner();
        $a = $this->brandFor($owner, 'A');
        $asset = $this->asset($owner, null, 'image');

        $this->as($owner)->patchJson("/api/media/{$asset->id}", ['brand_id' => $a->id])->assertOk()->assertJsonPath('data.brand_id', $a->id);

        $foreign = $this->brandFor(User::factory()->create(), 'X');
        $this->as($owner)->patchJson("/api/media/{$asset->id}", ['brand_id' => $foreign->id])->assertUnprocessable();
    }

    public function test_media_used_by_a_post_not_yet_out_is_kept(): void
    {
        $owner = $this->agencyOwner();
        $asset = $this->asset($owner, null, 'image');
        Post::create(['user_id' => $owner->id, 'status' => Post::STATUS_SCHEDULED, 'scheduled_at' => now()->addDay(), 'media' => [['type' => 'image', 'url' => $asset->url, 'path' => $asset->path]]]);

        $this->as($owner)->deleteJson("/api/media/{$asset->id}")->assertUnprocessable();
        Storage::disk('local')->assertExists($asset->path);
    }

    public function test_deleting_media_removes_the_file(): void
    {
        $owner = $this->agencyOwner();
        $asset = $this->asset($owner, null, 'image');

        $this->as($owner)->deleteJson("/api/media/{$asset->id}")->assertOk();

        Storage::disk('local')->assertMissing($asset->path);
        $this->assertSame(0, MediaAsset::count());
    }

    public function test_media_outside_the_scope_is_not_found(): void
    {
        $owner = $this->agencyOwner();
        $a = $this->brandFor($owner, 'A');
        $b = $this->brandFor($owner, 'B');
        $assetB = $this->asset($owner, $b->id, 'image');
        $staff = $this->agencyMember($owner, AgencyMember::ROLE_STAFF, [$a]);

        $this->as($staff)->deleteJson("/api/media/{$assetB->id}")->assertNotFound();
        $this->as(User::factory()->create())->deleteJson("/api/media/{$assetB->id}")->assertNotFound();
    }

    private function asset(User $user, ?int $brandId, string $type): MediaAsset
    {
        $path = "posts/{$user->id}/".uniqid().($type === 'video' ? '.mp4' : '.jpg');
        Storage::disk('local')->put($path, 'x');

        return MediaAsset::create([
            'user_id' => $user->id, 'brand_id' => $brandId, 'type' => $type, 'disk' => 'local',
            'path' => $path, 'url' => 'https://cdn.example/'.$path, 'bytes' => 1,
        ]);
    }
}
