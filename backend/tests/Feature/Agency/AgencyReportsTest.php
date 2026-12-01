<?php

namespace Tests\Feature\Agency;

use App\Jobs\SendAgencyReportJob;
use App\Mail\AgencyReportMail;
use App\Models\AgencyMember;
use App\Models\AgencyReportSchedule;
use App\Models\AudienceSnapshot;
use App\Models\SocialAccount;
use App\Models\User;
use App\Services\Reports\ReportBuilder;
use App\Services\Reports\ReportPdf;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Agency admins brand their reports (name, logo, colour) and schedule PDF
 * reports of the analytics pages by email, per brand or for every brand.
 */
class AgencyReportsTest extends TestCase
{
    use AgencyTestHelpers;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        config(['filesystems.media_disk' => 'local']);
    }

    public function test_an_admin_sets_report_branding_with_a_logo(): void
    {
        $owner = $this->agencyOwner();

        $this->as($owner)->post('/api/agency/branding', [
            'agency_name' => 'Northwind Social',
            'accent_color' => '#1F6FEB',
            'logo' => UploadedFile::fake()->image('logo.png', 200, 80),
        ])->assertOk()
            ->assertJsonPath('data.agency_name', 'Northwind Social')
            ->assertJsonPath('data.accent_color', '#1F6FEB');

        $branding = $owner->agencyBranding()->first();
        Storage::disk('local')->assertExists($branding->logo_path);
        $this->as($owner)->getJson('/api/agency/branding')->assertJsonPath('data.agency_name', 'Northwind Social');

        $this->as($owner)->deleteJson('/api/agency/branding/logo')->assertOk()->assertJsonPath('data.logo_url', null);
        Storage::disk('local')->assertMissing($branding->logo_path);
    }

    public function test_the_colour_must_be_a_hex_colour(): void
    {
        $this->as($this->agencyOwner())->post('/api/agency/branding', ['accent_color' => 'red'], ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors('accent_color');
    }

    public function test_the_branding_name_is_used_in_member_emails(): void
    {
        $owner = $this->agencyOwner(attributes: ['name' => 'Jo Bloggs']);
        $owner->agencyBranding()->create(['agency_name' => 'Northwind Social']);

        $this->assertSame('Northwind Social', \App\Support\AgencyAccess::displayName($owner));
    }

    public function test_an_admin_manages_report_schedules(): void
    {
        $owner = $this->agencyOwner();
        $brand = $this->brandFor($owner);

        $id = $this->as($owner)->postJson('/api/agency/report-schedules', [
            'brand_id' => $brand->id,
            'frequency' => 'weekly',
            'recipients' => ['client@example.com', 'boss@example.com'],
            'reports' => ['profile', 'revenue'],
        ])->assertCreated()->assertJsonPath('data.brand.name', 'Acme')->json('data.id');

        $this->as($owner)->patchJson("/api/agency/report-schedules/{$id}", ['frequency' => 'monthly', 'reports' => ['posts']])
            ->assertOk()->assertJsonPath('data.frequency', 'monthly')->assertJsonPath('data.reports', ['posts']);

        $this->as($owner)->getJson('/api/agency/report-schedules')->assertJsonCount(1, 'data');
        $this->as($owner)->deleteJson("/api/agency/report-schedules/{$id}")->assertOk();
        $this->assertSame(0, AgencyReportSchedule::count());
    }

    public function test_schedules_are_validated(): void
    {
        $owner = $this->agencyOwner();
        $foreign = $this->brandFor(User::factory()->create(), 'Theirs');

        $this->as($owner)->postJson('/api/agency/report-schedules', [
            'brand_id' => $foreign->id, 'frequency' => 'daily', 'recipients' => ['not-an-email'], 'reports' => ['nope'],
        ])->assertUnprocessable()->assertJsonValidationErrors(['brand_id', 'frequency', 'recipients.0', 'reports.0']);
    }

    public function test_staff_cannot_touch_reports_or_branding(): void
    {
        $owner = $this->agencyOwner();
        $staff = $this->agencyMember($owner, AgencyMember::ROLE_STAFF);

        $this->as($staff)->getJson('/api/agency/report-schedules')->assertForbidden();
        $this->as($staff)->getJson('/api/agency/branding')->assertForbidden();
    }

    public function test_send_now_queues_the_report(): void
    {
        Queue::fake();
        $owner = $this->agencyOwner();
        $schedule = $this->schedule($owner);

        $this->as($owner)->postJson("/api/agency/report-schedules/{$schedule->id}/send")->assertOk();

        Queue::assertPushed(SendAgencyReportJob::class, fn ($job) => $job->scheduleId === $schedule->id);
    }

    public function test_the_preview_is_a_pdf(): void
    {
        $owner = $this->agencyOwner();

        $response = $this->as($owner)->get('/api/agency/reports/preview?reports[]=profile&reports[]=posts&reports[]=revenue&reports[]=youtube');

        $response->assertOk()->assertHeader('Content-Type', 'application/pdf');
        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_the_report_covers_only_the_brand(): void
    {
        $owner = $this->agencyOwner();
        $a = $this->account($owner, 'a');
        $b = $this->account($owner, 'b');
        $brand = $this->brandFor($owner);
        $brand->socialAccounts()->attach($a->id);
        AudienceSnapshot::create(['social_account_id' => $a->id, 'snapshot_date' => now()->subDays(3)->toDateString(), 'follower_count' => 120]);
        AudienceSnapshot::create(['social_account_id' => $b->id, 'snapshot_date' => now()->subDays(3)->toDateString(), 'follower_count' => 999]);

        $data = app(ReportBuilder::class)->build($owner, $brand->id, ['profile'], now()->subDays(7)->startOfDay(), now()->startOfDay());

        $this->assertSame(['Acct a'], array_column($data['profile']['accounts'], 'name'));
        $this->assertSame(120, $data['profile']['followers_total']);
    }

    public function test_every_report_renders_to_pdf_with_branding(): void
    {
        $owner = $this->agencyOwner();
        Storage::disk('local')->put("agency/{$owner->id}/logo.png", UploadedFile::fake()->image('l.png', 120, 40)->getContent());
        $owner->agencyBranding()->create(['agency_name' => 'Northwind', 'accent_color' => '#123456', 'logo_path' => "agency/{$owner->id}/logo.png"]);

        $pdf = app(ReportPdf::class)->render($owner, null, ['profile', 'posts', 'revenue', 'youtube'], now()->subDays(7), now());

        $this->assertStringStartsWith('%PDF', $pdf);
    }

    public function test_the_daily_run_sends_due_reports_once(): void
    {
        Mail::fake();
        Carbon::setTestNow('2026-12-07 06:30:00'); // a Monday
        $owner = $this->agencyOwner();
        $weekly = $this->schedule($owner, ['frequency' => 'weekly']);
        $weekly->forceFill(['created_at' => now()->subWeeks(2)])->save();
        $monthly = $this->schedule($owner, ['frequency' => 'monthly']);
        $monthly->forceFill(['created_at' => now()->subWeeks(2)])->save();
        $justMade = $this->schedule($owner, ['frequency' => 'weekly']);

        Artisan::call('agency:send-reports');

        // Weekly (last Mon–Sun) and monthly (November: a new month began on the
        // 1st, nothing sent since), each once per recipient.
        Mail::assertSent(AgencyReportMail::class, 4);
        Mail::assertSent(AgencyReportMail::class, fn (AgencyReportMail $m) => $m->hasTo('client@example.com') && $m->periodStart->toDateString() === '2026-11-30' && $m->periodEnd->toDateString() === '2026-12-06');
        Mail::assertSent(AgencyReportMail::class, fn (AgencyReportMail $m) => $m->periodStart->toDateString() === '2026-11-01' && $m->periodEnd->toDateString() === '2026-11-30');
        $this->assertNotNull($weekly->fresh()->last_sent_at);
        $this->assertNotNull($monthly->fresh()->last_sent_at);
        $this->assertNull($justMade->fresh()->last_sent_at, 'a schedule made this week starts next week');

        Artisan::call('agency:send-reports');
        Mail::assertSent(AgencyReportMail::class, 4);

        Carbon::setTestNow();
    }

    public function test_a_lapsed_agency_gets_no_reports(): void
    {
        Mail::fake();
        Carbon::setTestNow('2026-12-07 06:30:00');
        $owner = $this->agencyOwner('expired');
        $this->schedule($owner)->forceFill(['created_at' => now()->subWeeks(2)])->save();

        Artisan::call('agency:send-reports');

        Mail::assertNothingSent();
        Carbon::setTestNow();
    }

    private function schedule(User $owner, array $extra = []): AgencyReportSchedule
    {
        return AgencyReportSchedule::create($extra + [
            'user_id' => $owner->id,
            'frequency' => 'weekly',
            'recipients' => ['client@example.com', 'boss@example.com'],
            'reports' => ['profile', 'posts'],
        ]);
    }

    private function account(User $owner, string $id): SocialAccount
    {
        return $owner->socialAccounts()->create([
            'platform' => 'x', 'platform_account_id' => $id, 'name' => "Acct {$id}", 'username' => $id,
            'access_token' => 't', 'token_expires_at' => now()->addDay(), 'scopes' => [], 'status' => SocialAccount::STATUS_CONNECTED,
        ]);
    }
}
