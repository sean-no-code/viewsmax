<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Log;
use Tests\TestCase;

/**
 * A 422 is the caller's mistake, logged for diagnosis (laravel.log, with the
 * input) but not as an error: the error-level channels post to Slack
 * synchronously, so logging it there made every validation failure wait on
 * a webhook before the response went out.
 */
class ValidationErrorLoggingTest extends TestCase
{
    use RefreshDatabase;

    public function test_validation_failures_are_logged_as_warnings_not_errors(): void
    {
        Log::spy();
        $token = User::factory()->create()->createToken('mobile-app')->plainTextToken;

        $this->withHeaders(['Authorization' => 'Bearer '.$token])
            ->getJson('/api/outliers?sort_by=bogus')
            ->assertStatus(422);

        Log::shouldHaveReceived('warning')
            ->withArgs(fn (string $message, array $context = []) => $message === 'Validation Error (422)'
                && isset($context['validation_errors']['sort_by']))
            ->once();
        Log::shouldNotHaveReceived('error');
    }
}
