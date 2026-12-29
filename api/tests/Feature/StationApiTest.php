<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\GameSession;
use App\Models\GameType;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StationApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.shop_timezone' => 'Asia/Kolkata']);
        // Monday 28 Dec 2026, 18:00 in Nashik.
        Carbon::setTestNow(Carbon::parse('2026-12-28 18:00:00', 'Asia/Kolkata'));
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function signIn(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['admin']);
    }

    private function type(string $slug): GameType
    {
        return GameType::where('slug', $slug)->firstOrFail();
    }

    private function station(string $name = 'PS5 1', string $slug = 'ps5'): Resource
    {
        return Resource::create(['name' => $name, 'game_type_id' => $this->type($slug)->id]);
    }

    private function start(Resource $r, array $body = [])
    {
        return $this->postJson("/api/admin/stations/{$r->id}/sessions", $body);
    }

    private function later(int $minutes): void
    {
        Carbon::setTestNow(now()->addMinutes($minutes));
    }

    public function test_guests_get_401(): void
    {
        $this->getJson('/api/admin/stations')->assertStatus(401);
        $this->postJson('/api/admin/stations/1/sessions')->assertStatus(401);
        $this->postJson('/api/admin/sessions/1/finish')->assertStatus(401);
    }

    public function test_lists_every_station_in_order_with_todays_rates(): void
    {
        $this->signIn();
        Resource::create(['name' => 'Sim', 'game_type_id' => $this->type('steering-wheel')->id, 'sort_order' => 2]);
        Resource::create(['name' => 'PS5 1', 'game_type_id' => $this->type('ps5')->id, 'sort_order' => 1]);

        $res = $this->getJson('/api/admin/stations')->assertOk();

        $this->assertSame(['PS5 1', 'Sim'], array_column($res->json('stations'), 'name'));
        $this->assertSame(['players' => 1, 'price' => 150], $res->json('stations.0.type.rates.0'));
        $this->assertSame(60, $res->json('stations.0.type.billing_interval_min'));
        $this->assertNull($res->json('stations.0.session'));
    }

    public function test_start_runs_a_session_priced_at_the_start_time(): void
    {
        $this->signIn();
        $r = $this->station();

        $this->start($r, ['players' => 2])->assertCreated()
            ->assertJsonPath('station.session.status', 'running')
            ->assertJsonPath('station.session.players', 2)
            ->assertJsonPath('station.session.rate', 250)
            ->assertJsonPath('station.session.interval_min', 60);
        $this->assertSame('busy', $r->fresh()->status);

        $this->start($r)->assertStatus(422)->assertJsonValidationErrors('session');
        $this->start($r, ['players' => 9])->assertStatus(422);
    }

    public function test_happy_hour_price_applies_when_started_inside_the_window(): void
    {
        $this->signIn();
        $type = $this->type('ps5');
        $type->happyHour()->create(['is_enabled' => true, 'starts_at' => '17:00', 'ends_at' => '19:00', 'days' => [1]]);
        $type->happyHourRates()->create(['day' => 1, 'players' => 1, 'price' => 80]);

        $this->start($this->station())->assertCreated()
            ->assertJsonPath('station.session.rate', 80)
            ->assertJsonPath('station.session.is_happy_hour', true);
    }

    public function test_done_bills_each_started_interval_minus_pauses_plus_accessories(): void
    {
        $this->signIn();
        $type = $this->type('ps5');
        $pad = $type->accessories()->create(['name' => 'Controller', 'billing' => 'fixed', 'price' => 10]);
        $vr = $type->accessories()->create(['name' => 'VR', 'billing' => 'per_interval', 'price' => 20]);
        $r = $this->station();
        $id = $this->start($r)->json('station.session.id');

        $this->patchJson("/api/admin/sessions/$id", ['accessories' => [['id' => $pad->id, 'qty' => 2], ['id' => $vr->id, 'qty' => 1]]])
            ->assertOk()->assertJsonPath('station.session.accessories.0.name', 'Controller');

        $this->later(50);
        $this->postJson("/api/admin/sessions/$id/pause")->assertOk()->assertJsonPath('station.session.status', 'paused');
        $this->later(30); // paused: not billed
        $this->postJson("/api/admin/sessions/$id/resume")->assertOk()->assertJsonPath('station.session.paused_seconds', 1800);
        $this->later(20); // 70 min played → 2 intervals

        $this->postJson("/api/admin/sessions/$id/finish")->assertOk()
            ->assertJsonPath('session.status', 'done')
            // 150 × 2 + controller 10 × 2 + VR 20 × 2 intervals
            ->assertJsonPath('session.amount', 360)
            ->assertJsonPath('station.session', null);
        $this->assertSame('idle', $r->fresh()->status);
        $this->postJson("/api/admin/sessions/$id/finish")->assertStatus(422);
    }

    public function test_changing_players_reprices_from_the_start_time(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');

        $this->patchJson("/api/admin/sessions/$id", ['players' => 3])->assertOk()->assertJsonPath('station.session.rate', 400);
        $this->patchJson("/api/admin/sessions/$id", ['players' => 5])->assertStatus(422);
    }

    public function test_accessories_must_belong_to_the_game_type(): void
    {
        $this->signIn();
        $other = $this->type('ps4')->accessories()->create(['name' => 'Pad', 'billing' => 'fixed', 'price' => 10]);
        $id = $this->start($this->station())->json('station.session.id');

        $this->patchJson("/api/admin/sessions/$id", ['accessories' => [['id' => $other->id, 'qty' => 1]]])
            ->assertStatus(422);
    }

    public function test_reset_discards_the_session(): void
    {
        $this->signIn();
        $r = $this->station();
        $id = $this->start($r)->json('station.session.id');

        $this->deleteJson("/api/admin/sessions/$id")->assertNoContent();

        $this->assertSame(0, GameSession::count());
        $this->assertSame('idle', $r->fresh()->status);
        $this->start($r)->assertCreated();
    }

    public function test_rate_card_is_read_only_while_a_station_of_that_type_is_in_session(): void
    {
        $this->signIn();
        $r = $this->station('PS5 1');
        $this->station('Sim', 'steering-wheel');
        $id = $this->start($r)->json('station.session.id');
        $ps5 = $this->type('ps5');
        $card = ['billing_interval_min' => 30, 'max_players' => 1, 'prices' => [], 'accessories' => [],
            'happy_hours' => ['is_enabled' => false, 'starts_at' => '10:00', 'ends_at' => '16:00', 'days' => [], 'prices' => []]];

        $list = $this->getJson('/api/admin/rate-card')->assertOk();
        $this->assertSame(['PS5 1'], $list->json('types.0.live_stations'));
        $this->assertSame([], $list->json('types.1.live_stations'));

        $this->putJson("/api/admin/rate-card/{$ps5->id}", $card)->assertStatus(422)->assertJsonValidationErrors('session');
        $this->deleteJson("/api/admin/rate-card/{$ps5->id}/prices")->assertStatus(422);
        $this->assertSame(60, $ps5->fresh()->billing_interval_min);
        // Other game types can still be edited.
        $this->putJson('/api/admin/rate-card/'.$this->type('steering-wheel')->id, $card)->assertOk();

        $this->postJson("/api/admin/sessions/$id/finish")->assertOk();
        $this->putJson("/api/admin/rate-card/{$ps5->id}", $card)->assertOk();
    }

    public function test_a_station_in_session_cannot_be_renamed_or_deleted(): void
    {
        $this->signIn();
        $r = $this->station('PS5 1');
        $free = $this->station('PS5 2');
        $id = $this->start($r)->json('station.session.id');
        $this->postJson("/api/admin/sessions/$id/pause")->assertOk(); // paused still counts

        $this->putJson("/api/admin/resources/{$r->id}", ['name' => 'New'])->assertStatus(422)->assertJsonValidationErrors('session');
        $this->deleteJson("/api/admin/resources/{$r->id}")->assertStatus(422);
        $this->postJson('/api/admin/resources/bulk-delete', ['ids' => [$r->id, $free->id]])->assertStatus(422);
        $this->assertSame(2, Resource::count());

        $this->putJson("/api/admin/resources/{$free->id}", ['name' => 'PS5 3'])->assertOk();
        $this->deleteJson("/api/admin/sessions/$id")->assertNoContent();
        $this->deleteJson("/api/admin/resources/{$r->id}")->assertNoContent();
    }

    private function limit(int $id, ?int $min)
    {
        return $this->patchJson("/api/admin/sessions/$id", ['stop_after_min' => $min]);
    }

    public function test_stop_limit_is_saved_and_returned(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');

        $this->limit($id, 60)->assertOk()->assertJsonPath('station.session.stop_after_min', 60);
        $this->limit($id, null)->assertOk()->assertJsonPath('station.session.stop_after_min', null);
    }

    public function test_stop_limit_must_be_more_than_played_minutes(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->later(45);

        $this->limit($id, 30)->assertStatus(422)->assertJsonPath('errors.stop_after_min.0', 'Choose more than 45 minutes.');
        $this->limit($id, 45)->assertStatus(422);
        $this->limit($id, 1441)->assertStatus(422)->assertJsonValidationErrors('stop_after_min');
        $this->limit($id, 46)->assertOk()->assertJsonPath('station.session.stop_after_min', 46);
    }

    public function test_reading_stations_pauses_at_the_exact_limit_moment(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id'); // 18:00 IST = 12:30Z
        $this->limit($id, 30)->assertOk();
        $this->later(50);

        $this->getJson('/api/admin/stations')->assertOk()
            ->assertJsonPath('stations.0.session.status', 'paused')
            ->assertJsonPath('stations.0.session.paused_at', '2026-12-28T13:00:00.000Z')
            ->assertJsonPath('stations.0.session.paused_seconds', 0);
        $this->assertSame(1800, GameSession::find($id)->playedSeconds());
    }

    public function test_resume_is_refused_at_the_limit(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->limit($id, 30)->assertOk();
        $this->later(40);

        $this->postJson("/api/admin/sessions/$id/resume")->assertStatus(422)
            ->assertJsonPath('errors.session.0', 'Time is up. Add time or turn off the stop timer first.');
        $this->limit($id, 60)->assertOk();
        $this->postJson("/api/admin/sessions/$id/resume")->assertOk()->assertJsonPath('station.session.status', 'running');
    }

    public function test_turning_the_stop_timer_off_after_time_up_resumes_the_session(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->limit($id, 30)->assertOk();
        $this->later(40);

        $this->limit($id, null)->assertOk()
            ->assertJsonPath('station.session.status', 'running')
            ->assertJsonPath('station.session.stop_after_min', null);
        $this->later(10);
        $this->assertSame(2400, GameSession::find($id)->playedSeconds()); // 30 played + 10 after resuming; the 10 min stopped aren't billed
    }

    public function test_adding_time_after_the_limit_resumes_in_the_same_request(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->limit($id, 30)->assertOk();
        $this->later(31); // nobody has read the session since the limit passed

        $this->limit($id, 60)->assertOk()
            ->assertJsonPath('station.session.status', 'running')
            ->assertJsonPath('station.session.paused_seconds', 60);
    }

    public function test_changing_the_limit_of_a_session_paused_by_staff_keeps_it_paused(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->later(10);
        $this->postJson("/api/admin/sessions/$id/pause")->assertOk();

        $this->limit($id, 60)->assertOk()->assertJsonPath('station.session.status', 'paused');
        $this->limit($id, null)->assertOk()->assertJsonPath('station.session.status', 'paused');
    }

    public function test_editing_the_timer_moves_the_start_back_and_keeps_counting(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id'); // 18:00 IST = 12:30Z
        $this->later(2);

        $this->patchJson("/api/admin/sessions/$id", ['elapsed_seconds' => 4500])->assertOk() // forgot Start: 1:15:00 played
            ->assertJsonPath('station.session.status', 'running')
            ->assertJsonPath('station.session.started_at', '2026-12-28T11:17:00.000Z');
        $this->later(10);
        $this->postJson("/api/admin/sessions/$id/finish")->assertOk()->assertJsonPath('session.amount', 300); // 85 min → 2 × 150
    }

    public function test_editing_a_paused_timer_keeps_it_paused_at_the_new_time(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->later(20);
        $this->postJson("/api/admin/sessions/$id/pause")->assertOk();
        $this->later(5);
        $this->postJson("/api/admin/sessions/$id/resume")->assertOk(); // 300 s paused so far
        $this->later(5);
        $this->postJson("/api/admin/sessions/$id/pause")->assertOk();

        $this->patchJson("/api/admin/sessions/$id", ['elapsed_seconds' => 600])->assertOk()
            ->assertJsonPath('station.session.status', 'paused');
        $this->later(30);
        $this->assertSame(600, GameSession::find($id)->playedSeconds());
    }

    public function test_editing_the_timer_past_the_stop_limit_stops_it_at_the_limit(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->limit($id, 60)->assertOk();

        $this->patchJson("/api/admin/sessions/$id", ['elapsed_seconds' => 4000])->assertOk()
            ->assertJsonPath('station.session.status', 'paused');
        $this->assertSame(3600, GameSession::find($id)->playedSeconds());
    }

    public function test_edited_timer_must_be_between_zero_and_24_hours(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');

        $this->patchJson("/api/admin/sessions/$id", ['elapsed_seconds' => -1])->assertStatus(422)->assertJsonValidationErrors('elapsed_seconds');
        $this->patchJson("/api/admin/sessions/$id", ['elapsed_seconds' => 86401])->assertStatus(422)->assertJsonValidationErrors('elapsed_seconds');
        $this->patchJson("/api/admin/sessions/$id", ['elapsed_seconds' => 0])->assertOk();
    }

    public function test_finish_after_the_limit_bills_only_up_to_the_limit(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->limit($id, 60)->assertOk();
        $this->later(150);

        $this->postJson("/api/admin/sessions/$id/finish")->assertOk()->assertJsonPath('session.amount', 150);
        $done = GameSession::find($id);
        $this->assertSame(3600, $done->played_seconds);
        $this->assertSame(1, $done->intervals);
    }

    public function test_live_view_shows_the_session_paused_at_the_limit(): void
    {
        $this->signIn();
        $r = $this->station();
        $id = $this->start($r)->json('station.session.id');
        $this->limit($id, 30)->assertOk();
        $this->later(40);

        $this->getJson("/api/live/{$r->fresh()->live_token}")->assertOk()->assertJsonPath('session.status', 'paused');
    }

    public function test_continue_from_billing_clears_the_limit(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->limit($id, 30)->assertOk();
        $this->later(40);
        $this->postJson("/api/admin/sessions/$id/finish")->assertOk();

        $this->postJson("/api/admin/billing/$id/continue")->assertOk();
        $this->getJson('/api/admin/stations')->assertOk()
            ->assertJsonPath('stations.0.session.status', 'running')
            ->assertJsonPath('stations.0.session.stop_after_min', null);
    }

    public function test_game_name_is_saved_trimmed_replaced_and_cleared(): void
    {
        $this->signIn();
        $id = $this->start($this->station())->json('station.session.id');
        $this->patchJson("/api/admin/sessions/$id", ['game_name' => '  GTA V '])->assertOk()->assertJsonPath('station.session.game_name', 'GTA V');
        $this->patchJson("/api/admin/sessions/$id", ['game_name' => 'Tekken 8'])->assertJsonPath('station.session.game_name', 'Tekken 8');
        $this->patchJson("/api/admin/sessions/$id", ['game_name' => ''])->assertJsonPath('station.session.game_name', null);
        $this->patchJson("/api/admin/sessions/$id", ['game_name' => str_repeat('x', 101)])->assertStatus(422)->assertJsonValidationErrors('game_name');
    }

    public function test_stations_list_their_types_games_including_hidden_ones(): void
    {
        $this->signIn();
        $this->station();
        Game::where('game_type_id', $this->type('ps5')->id)->update(['is_visible' => false]); // hidden on the website, still suggested
        $games = $this->getJson('/api/admin/stations')->json('stations.0.type.games');
        $this->assertContains('GTA V', $games);
        $this->assertNotContains('Gran Turismo 7', $games); // a steering-wheel game
        $this->assertSame($games, collect($games)->sort()->values()->all());
    }
}
