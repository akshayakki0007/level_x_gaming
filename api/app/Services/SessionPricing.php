<?php

namespace App\Services;

use App\Models\GameSession;
use App\Models\GameType;
use Illuminate\Support\Carbon;

/**
 * Prices for dashboard sessions, from the Rate Card.
 * The rate is for one billing interval and the player count, on the day (1 = Mon … 7 = Sun) and time the session started,
 * using the happy-hour price when happy hours are on for that day and time and a happy price is set.
 * Cost = rate × intervals started (at least 1) + accessories (fixed: price × qty; per interval: price × qty × intervals).
 * The frontend repeats the cost formula (models/admin/stationSession.js) to show a live total.
 */
class SessionPricing
{
    /** @return array{0: array<int, float>, 1: bool} rates keyed by player count, and whether they are happy-hour rates */
    public static function ratesAt(GameType $type, Carbon $at): array
    {
        $local = $at->copy()->setTimezone(config('app.shop_timezone'));
        $day = $local->isoWeekday();
        $time = $local->format('H:i:s');

        $rates = $type->rates->where('day', $day)->mapWithKeys(fn ($r) => [$r->players => (float) $r->price])->all();

        $isHappy = false;
        $hh = $type->happyHour;
        if ($hh && $hh->is_enabled && in_array($day, array_map('intval', $hh->days ?? []), true)
            && $time >= $hh->starts_at && $time < $hh->ends_at) {
            $happy = $type->happyHourRates->where('day', $day)->mapWithKeys(fn ($r) => [$r->players => (float) $r->price])->all();
            $isHappy = $happy !== [];
            $rates = array_replace($rates, $happy);
        }
        ksort($rates);

        return [$rates, $isHappy];
    }

    public static function intervals(GameSession $s, ?Carbon $now = null): int
    {
        return max(1, (int) ceil($s->playedSeconds($now) / max(60, $s->interval_min * 60)));
    }

    /** @return array{intervals: int, play: float, accessories: float, total: float} */
    public static function breakdown(GameSession $s, ?Carbon $now = null): array
    {
        $units = self::intervals($s, $now);
        $play = round((float) ($s->rate ?? 0) * $units, 2);
        $acc = 0.0;
        foreach ($s->accessories ?? [] as $a) {
            $acc += (float) $a['price'] * (int) $a['qty'] * ($a['billing'] === 'per_interval' ? $units : 1);
        }
        $acc = round($acc, 2);

        return ['intervals' => $units, 'play' => $play, 'accessories' => $acc, 'total' => round($play + $acc, 2)];
    }

    public static function amount(GameSession $s, ?Carbon $now = null): float
    {
        return self::breakdown($s, $now)['total'];
    }

    /**
     * Change to the bill in ₹ (negative = discount). It applies to gaming, plus accessories when chosen.
     * Percent: the value is a discount of 0–100 % off that base, so it always lowers the bill.
     * Flat: the value is in ₹ — negative for a discount, positive for a price increase.
     * A discount never takes the base below zero. Same rule as models/admin/billing.js.
     */
    public static function adjustment(float $gaming, float $accessories, string $type, float $value, bool $onAccessories): float
    {
        $base = $gaming + ($onAccessories ? $accessories : 0);
        $amount = $type === 'percent' ? -$base * $value / 100 : $value;

        return round(max(-$base, $amount), 2);
    }
}
