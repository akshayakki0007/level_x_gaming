<?php

namespace Tests\Feature;

use App\Models\GameSession;
use App\Models\GameType;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class UsageReportApiTest extends TestCase
{
    use RefreshDatabase;

    private const TZ = 'Asia/Kolkata';

    protected function setUp(): void
    {
        parent::setUp();
        config(['app.shop_timezone' => self::TZ]);
        Carbon::setTestNow(Carbon::parse('2026-12-26 23:50:00', self::TZ));
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function station(string $name): Resource
    {
        return Resource::create(['name' => $name, 'game_type_id' => GameType::where('slug', 'ps5')->value('id')]);
    }

    /** A session that started at $start (shop time) and, when $end is given, finished then. */
    private function play(Resource $r, string $start, ?string $end, int $pausedSeconds = 0, string $status = 'done'): GameSession
    {
        $s = Carbon::parse($start, self::TZ)->utc();
        $e = $end ? Carbon::parse($end, self::TZ)->utc() : null;
        $played = $e ? (int) $s->diffInSeconds($e, true) - $pausedSeconds : null;

        return GameSession::create([
            'resource_id' => $r->id, 'game_type_id' => $r->game_type_id, 'status' => $status, 'players' => 1,
            'interval_min' => 30, 'accessories' => [], 'started_at' => $s, 'ended_at' => $e,
            'paused_seconds' => $pausedSeconds, 'played_seconds' => $status === 'done' ? $played : null,
        ]);
    }

    private function signIn(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['admin']);
    }

    public function test_needs_login(): void
    {
        $this->getJson('/api/admin/reports/usage?from=2026-12-26&to=2026-12-26')->assertUnauthorized();
    }

    public function test_lists_the_sessions_started_that_day_with_summary(): void
    {
        $a = $this->station('PS5 1');
        $b = $this->station('PS5 2');
        $this->station('PS5 3');
        $this->play($a, '2026-12-25 22:00', '2026-12-25 23:00');            // day before: left out
        $this->play($b, '2026-12-26 17:40', '2026-12-26 18:30');            // 50m
        $this->play($a, '2026-12-26 10:00', '2026-12-26 10:20', 600);       // 20m wall, 10m paused → 10m
        $this->play($a, '2026-12-27 00:10', '2026-12-27 00:40');            // next day: left out
        $this->signIn();

        $res = $this->getJson('/api/admin/reports/usage?from=2026-12-26&to=2026-12-26')->assertOk();

        $res->assertJsonPath('stations', 3)
            ->assertJsonPath('summary.sessions', 2)
            ->assertJsonPath('summary.played_seconds', 3600)
            ->assertJsonPath('summary.avg_seconds', 1800)
            ->assertJsonCount(2, 'rows')
            ->assertJsonPath('rows.0.station', 'PS5 1')            // earliest first
            ->assertJsonPath('rows.0.played_seconds', 600)
            ->assertJsonPath('rows.0.status', 'done')
            ->assertJsonPath('rows.1.game_type', 'PlayStation (PS5)')
            ->assertJsonPath('rows.1.started_at', '2026-12-26T17:40:00+05:30')
            ->assertJsonPath('rows.1.ended_at', '2026-12-26T18:30:00+05:30');
    }

    public function test_peak_hour_is_the_hour_with_most_play(): void
    {
        $a = $this->station('PS5 1');
        $this->play($a, '2026-12-26 17:40', '2026-12-26 18:30'); // 20m in 17h, 30m in 18h
        $this->play($a, '2026-12-26 18:40', '2026-12-26 18:55'); // 15m in 18h
        $this->signIn();

        $this->getJson('/api/admin/reports/usage?from=2026-12-26&to=2026-12-26')
            ->assertJsonPath('summary.peak.hour', 18)
            ->assertJsonPath('summary.peak.seconds', 2700);
    }

    public function test_running_session_counts_up_to_now(): void
    {
        $a = $this->station('PS5 1');
        $this->play($a, '2026-12-26 23:20', null, 0, 'running'); // now is 23:50
        $this->signIn();

        $this->getJson('/api/admin/reports/usage?from=2026-12-26&to=2026-12-26')
            ->assertJsonPath('rows.0.status', 'running')
            ->assertJsonPath('rows.0.ended_at', null)
            ->assertJsonPath('rows.0.played_seconds', 1800);
    }

    public function test_empty_day(): void
    {
        $this->signIn();

        $this->getJson('/api/admin/reports/usage?from=2026-12-26&to=2026-12-26')
            ->assertOk()
            ->assertJsonPath('summary.sessions', 0)
            ->assertJsonPath('summary.played_seconds', 0)
            ->assertJsonPath('summary.avg_seconds', 0)
            ->assertJsonPath('summary.peak', null)
            ->assertJsonCount(0, 'rows');
    }

    public function test_month_span_includes_every_day(): void
    {
        $a = $this->station('PS5 1');
        $this->play($a, '2026-12-01 10:00', '2026-12-01 11:00');
        $this->play($a, '2026-12-31 22:00', '2026-12-31 23:00');
        $this->play($a, '2027-01-01 00:00', '2027-01-01 01:00');
        $this->signIn();

        $this->getJson('/api/admin/reports/usage?from=2026-12-01&to=2026-12-31')->assertJsonPath('summary.sessions', 2);
    }

    public function test_rejects_bad_spans(): void
    {
        $this->signIn();
        $this->getJson('/api/admin/reports/usage?from=2026-12-27&to=2026-12-26')->assertUnprocessable()->assertJsonValidationErrors('to');
        $this->getJson('/api/admin/reports/usage?from=2025-01-01&to=2026-12-26')->assertUnprocessable()->assertJsonValidationErrors('to');
        $this->getJson('/api/admin/reports/usage?from=nope&to=2026-12-26')->assertUnprocessable()->assertJsonValidationErrors('from');
    }
}
