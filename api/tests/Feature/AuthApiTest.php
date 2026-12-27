<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_clears_expired_tokens_but_keeps_live_ones(): void
    {
        $user = User::factory()->create(['email' => 'admin@example.com', 'password' => Hash::make('secret-pass')]);
        $user->createToken('old', ['admin'], now()->subHour());
        $user->createToken('other-device', ['admin'], now()->addHours(5));

        $this->postJson('/api/admin/login', ['email' => 'admin@example.com', 'password' => 'secret-pass'])
            ->assertOk()->assertJsonStructure(['token', 'user' => ['id', 'name', 'email']]);

        $this->assertEqualsCanonicalizing(['other-device', 'admin-panel'], $user->tokens()->pluck('name')->all());
    }

    public function test_wrong_password_is_rejected(): void
    {
        User::factory()->create(['email' => 'admin@example.com', 'password' => Hash::make('secret-pass')]);

        $this->postJson('/api/admin/login', ['email' => 'admin@example.com', 'password' => 'nope'])
            ->assertUnprocessable()->assertJsonValidationErrors(['email']);
    }
}
