<?php

namespace Tests\Feature;

use Tests\TestCase;

class SecurityHeadersTest extends TestCase
{
    public function test_api_responses_carry_security_headers(): void
    {
        $this->getJson('/api/health')->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
            ->assertHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'")
            ->assertHeaderMissing('Strict-Transport-Security');
    }

    public function test_https_responses_add_hsts(): void
    {
        $this->getJson('https://localhost/api/health')->assertOk()
            ->assertHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    public function test_only_listed_sites_may_call_the_api_from_a_browser(): void
    {
        config(['cors.allowed_origins' => ['https://levelxesports.in', 'https://www.levelxesports.in']]);

        $this->getJson('/api/health', ['Origin' => 'https://www.levelxesports.in'])
            ->assertHeader('Access-Control-Allow-Origin', 'https://www.levelxesports.in');

        // An unlisted site is never named as allowed, so the browser blocks it from reading the answer.
        $evil = $this->getJson('/api/health', ['Origin' => 'https://evil.example']);
        $this->assertNotSame('https://evil.example', $evil->headers->get('Access-Control-Allow-Origin'));
        $this->assertNotSame('*', $evil->headers->get('Access-Control-Allow-Origin'));
    }
}
