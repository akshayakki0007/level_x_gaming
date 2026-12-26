<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GameSession;
use App\Models\GameType;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Validator;

/**
 * Rate Card for each game type that has stations: Day Pricing, Accessories and Happy Hours.
 * Days are 1 = Monday … 7 = Sunday. The game type's name is not edited here.
 * While any of its stations has a session running on the Dashboard, a card can be viewed but not changed.
 */
class RateCardController extends Controller
{
    private const HAPPY_DEFAULTS = ['is_enabled' => false, 'starts_at' => '10:00', 'ends_at' => '16:00', 'days' => [], 'prices' => []];

    public function index(): array
    {
        $types = GameType::whereHas('resources')->with($this->relations())->orderBy('sort_order')->get();

        return ['types' => $types->map(fn (GameType $t) => $this->present($t))->values()];
    }

    /** Save a whole card: interval, players, day prices, accessories and happy hours (each list replaced). */
    public function update(Request $request, GameType $gameType): array
    {
        $this->mustNotBeInSession($gameType);
        $happyOn = $request->boolean('happy_hours.is_enabled');
        $happyDays = (array) $request->input('happy_hours.days', []);

        $validator = validator($request->all(), [
            'billing_interval_min' => ['required', 'integer', 'min:1', 'max:1440'],
            'max_players' => ['required', 'integer', 'min:1', 'max:10'],
            'prices' => ['present', 'array'],
            'prices.*.day' => ['required', 'integer', 'between:1,7'],
            'prices.*.players' => ['required', 'integer', 'min:1', 'lte:max_players'],
            'prices.*.price' => ['required', 'numeric', 'min:0', 'max:1000000'],
            'accessories' => ['present', 'array', 'max:50'],
            'accessories.*.name' => ['required', 'string', 'max:100'],
            'accessories.*.billing' => ['required', Rule::in(['fixed', 'per_interval'])],
            'accessories.*.price' => ['required', 'numeric', 'min:0', 'max:1000000'],
            'happy_hours' => ['required', 'array'],
            'happy_hours.is_enabled' => ['required', 'boolean'],
            'happy_hours.starts_at' => ['required', 'date_format:H:i'],
            'happy_hours.ends_at' => ['required', 'date_format:H:i', 'after:happy_hours.starts_at'],
            'happy_hours.days' => [Rule::requiredIf($happyOn), 'array'],
            'happy_hours.days.*' => ['integer', 'between:1,7', 'distinct'],
            'happy_hours.prices' => ['present', 'array'],
            'happy_hours.prices.*.day' => ['required', 'integer', Rule::in($happyDays)],
            'happy_hours.prices.*.players' => ['required', 'integer', 'min:1', 'lte:max_players'],
            'happy_hours.prices.*.price' => ['required', 'numeric', 'min:0', 'max:1000000'],
        ], [
            'prices.*.players.lte' => 'Players must be between 1 and max players.',
            'happy_hours.prices.*.players.lte' => 'Players must be between 1 and max players.',
            'happy_hours.ends_at.after' => 'Happy hours must end after they start.',
            'happy_hours.days.required' => 'Pick at least one day for happy hours.',
            'happy_hours.prices.*.day.in' => 'Happy hour prices must be for a selected day.',
        ]);
        $validator->after(function (Validator $v) use ($request) {
            foreach (['prices' => 'prices', 'happy_hours.prices' => 'happy_hours.prices'] as $field => $key) {
                $pairs = collect((array) $request->input($field, []))->map(fn ($p) => ($p['day'] ?? '').'-'.($p['players'] ?? ''));
                if ($pairs->count() !== $pairs->unique()->count()) {
                    $v->errors()->add($key, 'Each day and player count can have only one price.');
                }
            }
        });
        $data = $validator->validate();

        DB::transaction(function () use ($gameType, $data) {
            $gameType->update(['billing_interval_min' => $data['billing_interval_min'], 'max_players' => $data['max_players']]);

            $gameType->rates()->delete();
            $gameType->rates()->createMany($this->priceRows($data['prices']));

            $gameType->accessories()->delete();
            $gameType->accessories()->createMany(array_map(fn ($a, $i) => [
                'name' => $a['name'], 'billing' => $a['billing'], 'price' => $a['price'], 'sort_order' => $i + 1,
            ], $data['accessories'], array_keys($data['accessories'])));

            $hh = $data['happy_hours'];
            $days = collect($hh['days'] ?? [])->map(fn ($d) => (int) $d)->unique()->sort()->values()->all();
            $gameType->happyHour()->updateOrCreate([], [
                'is_enabled' => (bool) $hh['is_enabled'], 'starts_at' => $hh['starts_at'], 'ends_at' => $hh['ends_at'], 'days' => $days,
            ]);
            $gameType->happyHourRates()->delete();
            $gameType->happyHourRates()->createMany($this->priceRows($hh['prices']));
        });

        return ['type' => $this->present($gameType->fresh($this->relations()))];
    }

    /** Clear day and happy-hour prices (accessories and settings stay). */
    public function clearPrices(GameType $gameType): Response
    {
        $this->mustNotBeInSession($gameType);
        DB::transaction(function () use ($gameType) {
            $gameType->rates()->delete();
            $gameType->happyHourRates()->delete();
        });

        return response()->noContent();
    }

    /** Names of this game type's stations that have a session running or paused. */
    private function liveStations(GameType $gameType): array
    {
        return GameSession::active()->where('game_sessions.game_type_id', $gameType->id)
            ->join('resources', 'resources.id', '=', 'game_sessions.resource_id')
            ->orderBy('resources.sort_order')->pluck('resources.name')->all();
    }

    private function mustNotBeInSession(GameType $gameType): void
    {
        if ($names = $this->liveStations($gameType)) {
            throw ValidationException::withMessages([
                'session' => implode(', ', $names).' '.(count($names) > 1 ? 'have' : 'has').' a session running. Finish or reset it on the Dashboard to change these prices.',
            ]);
        }
    }

    private function relations(): array
    {
        $byDay = fn ($q) => $q->orderBy('day')->orderBy('players');

        return [
            'resources' => fn ($q) => $q->orderBy('sort_order')->orderBy('id'),
            'rates' => $byDay,
            'happyHourRates' => $byDay,
            'accessories' => fn ($q) => $q->orderBy('sort_order')->orderBy('id'),
            'happyHour',
        ];
    }

    private function priceRows(array $prices): array
    {
        return array_map(fn ($p) => ['day' => (int) $p['day'], 'players' => (int) $p['players'], 'price' => $p['price']], $prices);
    }

    private function present(GameType $t): array
    {
        $price = fn ($r) => ['day' => $r->day, 'players' => $r->players, 'price' => (float) $r->price];
        $hh = $t->happyHour;

        return [
            'id' => $t->id,
            'slug' => $t->slug,
            'name' => $t->name,
            'billing_interval_min' => $t->billing_interval_min,
            'max_players' => $t->max_players,
            'prices' => $t->rates->map($price)->values(),
            'accessories' => $t->accessories->map(fn ($a) => [
                'id' => $a->id, 'name' => $a->name, 'billing' => $a->billing, 'price' => (float) $a->price,
            ])->values(),
            'happy_hours' => $hh ? [
                'is_enabled' => $hh->is_enabled,
                'starts_at' => substr($hh->starts_at, 0, 5),
                'ends_at' => substr($hh->ends_at, 0, 5),
                'days' => array_map('intval', $hh->days ?? []),
                'prices' => $t->happyHourRates->map($price)->values(),
            ] : self::HAPPY_DEFAULTS,
            'resources' => $t->resources->map(fn ($r) => ['id' => $r->id, 'name' => $r->name])->values(),
            'live_stations' => $this->liveStations($t),
        ];
    }
}
