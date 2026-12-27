<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ShopDaySpan;
use App\Http\Controllers\Controller;
use App\Models\GameSession;
use App\Models\Resource;
use Illuminate\Http\Request;

/**
 * Reports → System Usage: every session that started between two shop days (inclusive),
 * with total and average play, and the clock hour that saw the most play.
 */
class UsageReportController extends Controller
{
    use ShopDaySpan;

    public function index(Request $request): array
    {
        [$from, $end] = $this->shopDaySpan($request);
        $tz = config('app.shop_timezone');

        $sessions = GameSession::with(['resource:id,name', 'gameType:id,name'])
            ->where('started_at', '>=', $from->copy()->utc())
            ->where('started_at', '<', $end->copy()->utc())
            ->orderBy('started_at')->orderBy('id')
            ->get();

        $now = now();
        $rows = $sessions->map(fn (GameSession $s) => [
            'id' => $s->id,
            'station' => $s->resource?->name,
            'game_type' => $s->gameType?->name,
            'started_at' => $s->started_at->copy()->setTimezone($tz)->toIso8601String(),
            'ended_at' => $s->ended_at?->copy()->setTimezone($tz)->toIso8601String(),
            'played_seconds' => $s->status === 'done' && $s->played_seconds !== null ? $s->played_seconds : $s->playedSeconds($now),
            'status' => $s->status,
        ])->values();

        $total = (int) $rows->sum('played_seconds');
        $count = $rows->count();

        return [
            'from' => $from->toDateString(),
            'to' => $end->copy()->subDay()->toDateString(),
            'stations' => Resource::count(),
            'summary' => [
                'played_seconds' => $total,
                'sessions' => $count,
                'avg_seconds' => $count ? intdiv($total, $count) : 0,
                'peak' => $this->peakHour($sessions, $rows->pluck('played_seconds')->all(), $tz),
            ],
            'rows' => $rows,
        ];
    }

    /**
     * Spread each session's played time over the clock hours from its start (shop time) and
     * return the hour of day holding the most. Pauses are not placed in their exact hours.
     */
    private function peakHour($sessions, array $played, string $tz): ?array
    {
        $byHour = array_fill(0, 24, 0);
        foreach ($sessions->values() as $i => $s) {
            $left = $played[$i];
            $at = $s->started_at->copy()->setTimezone($tz);
            while ($left > 0) {
                $room = 3600 - ($at->minute * 60 + $at->second);
                $take = min($left, $room);
                $byHour[$at->hour] += $take;
                $left -= $take;
                $at->addSeconds($take);
            }
        }

        $best = max($byHour);
        if ($best === 0) {
            return null;
        }

        return ['hour' => array_search($best, $byHour, true), 'seconds' => $best];
    }
}
