<?php

namespace Tests\Feature;

use App\Models\GameType;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LiveViewApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.shop_timezone' => 'Asia/Kolkata', 'app.shop_name' => 'Test Arena']);
        Carbon::setTestNow(Carbon::parse('2026-12-28 18:00:00', 'Asia/Kolkata'));
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function station(string $name = 'PS5 1'): Resource
    {
        return Resource::create(['name' => $name, 'game_type_id' => GameType::where('slug', 'ps5')->value('id')]);
    }

    private function signIn(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['admin']);
    }

    public function test_each_new_station_gets_its_own_code(): void
    {
        $a = $this->station('PS5 1');
        $b = $this->station('PS5 2');
        $this->assertSame(16, strlen($a->live_token));
        $this->assertNotSame($a->live_token, $b->live_token);
        $this->assertTrue($a->live_enabled);
    }

    public function test_admin_lists_codes_and_needs_login(): void
    {
        $r = $this->station();
        $this->getJson('/api/admin/live-view')->assertUnauthorized();

        $this->signIn();
        $this->getJson('/api/admin/live-view')->assertOk()
            ->assertJsonPath('stations.0.token', $r->live_token)
            ->assertJsonPath('stations.0.enabled', true)
            ->assertJsonPath('stations.0.in_session', false);
    }

    public function test_public_view_shows_an_idle_station(): void
    {
        $r = $this->station();
        $this->getJson("/api/live/{$r->live_token}")->assertOk()
            ->assertJsonPath('shop', 'Test Arena')
            ->assertJsonPath('station.name', 'PS5 1')
            ->assertJsonPath('session', null);
    }

    public function test_public_view_shows_the_running_session_without_customer_details(): void
    {
        $r = $this->station();
        $this->signIn();
        $session = $this->postJson("/api/admin/stations/{$r->id}/sessions", ['players' => 1])->assertCreated()->json('station.session');
        $this->patchJson("/api/admin/sessions/{$session['id']}", ['customer_name' => 'Ravi', 'customer_phone' => '9876543210', 'note' => 'regular'])->assertOk();

        $res = $this->getJson("/api/live/{$r->live_token}")->assertOk()
            ->assertJsonPath('session.status', 'running')
            ->assertJsonPath('session.players', 1);
        $body = $res->getContent();
        $this->assertStringNotContainsString('9876543210', $body);
        $this->assertStringNotContainsString('Ravi', $body);
        $this->assertStringNotContainsString('regular', $body);
        $this->assertArrayNotHasKey('id', $res->json('session'));
    }

    public function test_switched_off_and_wrong_codes_are_refused(): void
    {
        $r = $this->station();
        $this->signIn();
        $this->putJson("/api/admin/live-view/{$r->id}", ['enabled' => false])->assertOk()->assertJsonPath('station.enabled', false);
        $this->getJson("/api/live/{$r->live_token}")->assertForbidden();

        $this->getJson('/api/live/'.strtolower($r->live_token).'X')->assertNotFound();
        $this->getJson('/api/live/'.($r->live_token === strtoupper($r->live_token) ? strtolower($r->live_token) : strtoupper($r->live_token)))->assertNotFound();
    }

    public function test_a_new_code_stops_the_old_one(): void
    {
        $r = $this->station();
        $old = $r->live_token;
        $this->signIn();
        $new = $this->postJson("/api/admin/live-view/{$r->id}/regenerate")->assertOk()->json('station.token');

        $this->assertNotSame($old, $new);
        $this->getJson("/api/live/{$old}")->assertNotFound();
        $this->getJson("/api/live/{$new}")->assertOk();
    }
}
