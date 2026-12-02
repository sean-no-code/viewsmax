<?php

namespace Tests\Feature;

use Tests\TestCase;

/**
 * The SPA calls the API cross-origin with an Authorization header, so every
 * request is preceded by a preflight. The browser may cache that answer
 * (Access-Control-Max-Age); without it each API call costs two round trips.
 */
class CorsPreflightTest extends TestCase
{
    public function test_preflight_answers_are_cacheable_by_the_browser(): void
    {
        $response = $this->options('/api/posts', [], [
            'Origin' => 'http://localhost:5173',
            'Access-Control-Request-Method' => 'GET',
            'Access-Control-Request-Headers' => 'authorization',
        ]);

        $response->assertNoContent();
        $response->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
        $response->assertHeader('Access-Control-Max-Age', '7200');
    }
}
