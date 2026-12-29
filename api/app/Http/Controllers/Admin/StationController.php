<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GameSession;
use App\Models\GameType;
use App\Models\Resource;
use App\Services\CustomerDirectory;
use App\Services\SessionPricing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Dashboard stations: every station with its live session.
 * Start → Pause / Resume → Done (saves the total) or Reset (throws the session away).
 * While a session runs the admin can change the player count and add accessories.
 */
class StationController extends Controller
{
    public function index(): array
    {
        $resources = Resource::with(['gameType' => fn ($q) => $q->with($this->typeRelations())])
            ->orderBy('sort_order')->orderBy('id')->get();
        $sessions = GameSession::active()->whereIn('resource_id', $resources->pluck('id'))->get()->keyBy('resource_id');
        $sessions->each->applyStopLimit();

        return [
            'now' => now()->toIso8601ZuluString('millisecond'),
            'stations' => $resources->map(fn (Resource $r) => $this->present($r, $sessions->get($r->id)))->values(),
        ];
    }

    public function start(Request $request, Resource $resource): JsonResponse
    {
        $type = $resource->gameType()->with($this->typeRelations())->firstOrFail();
        $data = $request->validate(['players' => ['sometimes', 'integer', 'min:1', 'max:'.$type->max_players]]);
        $players = (int) ($data['players'] ?? 1);

        $session = DB::transaction(function () use ($resource, $type, $players) {
            Resource::whereKey($resource->id)->lockForUpdate()->first();
            if (GameSession::active()->where('resource_id', $resource->id)->exists()) {
                throw ValidationException::withMessages(['session' => 'A session is already running on this station.']);
            }
            $now = now();
            [$rates, $happy] = SessionPricing::ratesAt($type, $now);
            $resource->update(['status' => 'busy']);

            return GameSession::create([
                'resource_id' => $resource->id, 'game_type_id' => $type->id, 'status' => 'running', 'players' => $players,
                'interval_min' => $type->billing_interval_min, 'rate' => $rates[$players] ?? null, 'is_happy_hour' => $happy,
                'accessories' => [], 'started_at' => $now,
            ]);
        });

        return response()->json($this->station($resource), 201);
    }

    /**
     * Change players, accessories ([{id, qty}] — the whole list; qty 0 removes one) and/or customer details.
     * A 10-digit phone links the session to that customer, adding them to Customer Details if they're new and a name is given.
     */
    public function update(Request $request, GameSession $session): array
    {
        $this->mustBeActive($session);
        $type = $session->gameType()->with($this->typeRelations())->firstOrFail();
        $data = $request->validate([
            'players' => ['sometimes', 'integer', 'min:1', 'max:'.$type->max_players],
            'accessories' => ['sometimes', 'array', 'max:50'],
            'accessories.*.id' => ['required', 'integer', 'distinct', Rule::in($type->accessories->pluck('id')->all())],
            'accessories.*.qty' => ['required', 'integer', 'min:0', 'max:20'],
            'customer_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'customer_phone' => ['sometimes', 'nullable', 'regex:/^\d{10}$/'],
            'note' => ['sometimes', 'nullable', 'string', 'max:500'],
            'game_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'stop_after_min' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:1440'],
            'elapsed_seconds' => ['sometimes', 'integer', 'min:0', 'max:86400'],
        ], [
            'accessories.*.id.in' => 'That accessory is not on this game type’s Rate Card.',
            'customer_phone.regex' => 'Enter a 10-digit mobile number.',
        ]);

        if (array_key_exists('players', $data)) {
            [$rates] = SessionPricing::ratesAt($type, $session->started_at);
            $session->players = $data['players'];
            $session->rate = $rates[$data['players']] ?? null;
        }
        if (array_key_exists('accessories', $data)) {
            $byId = $type->accessories->keyBy('id');
            $session->accessories = collect($data['accessories'])->where('qty', '>', 0)->map(function ($a) use ($byId) {
                $acc = $byId[$a['id']];

                return ['id' => $acc->id, 'name' => $acc->name, 'billing' => $acc->billing, 'price' => (float) $acc->price, 'qty' => (int) $a['qty']];
            })->values()->all();
        }
        foreach (['customer_name', 'customer_phone', 'note', 'game_name'] as $field) {
            if (array_key_exists($field, $data)) {
                $session->{$field} = trim((string) $data[$field]) ?: null;
            }
        }
        if (array_key_exists('elapsed_seconds', $data)) {
            // Edit timer (staff forgot to press Start): move the start back so the time played reads as entered.
            $session->started_at = ($session->paused_at ?? now())->copy()->subSeconds($data['elapsed_seconds'] + $session->paused_seconds);
        }
        if (array_key_exists('stop_after_min', $data)) {
            $played = intdiv($session->playedSeconds(), 60);
            if ($data['stop_after_min'] !== null && $data['stop_after_min'] <= $played) {
                throw ValidationException::withMessages(['stop_after_min' => "Choose more than {$played} minutes."]);
            }
            $stoppedByLimit = $session->status === 'paused' && $session->isAtStopLimit();
            $session->stop_after_min = $data['stop_after_min'];
            // Add time or switching the stop timer off after time is up: play carries on straight away.
            if ($stoppedByLimit) {
                $this->closePause($session);
                $session->status = 'running';
            }
        }
        if (array_intersect_key($data, ['customer_name' => 1, 'customer_phone' => 1])) {
            $this->linkCustomer($session);
        }
        $session->save();
        $session->applyStopLimit(); // an edited timer may already be past the stop limit

        return $this->station($session->resource);
    }

    private function linkCustomer(GameSession $session): void
    {
        $customer = CustomerDirectory::forPhone($session->customer_phone, $session->customer_name);
        $session->customer_id = $customer?->id;
        if ($customer && ! $session->customer_name) {
            $session->customer_name = $customer->name;
        }
    }

    public function pause(GameSession $session): array
    {
        $this->mustBeActive($session);
        if ($session->status === 'running') {
            $session->update(['status' => 'paused', 'paused_at' => now()]);
        }

        return $this->station($session->resource);
    }

    public function resume(GameSession $session): array
    {
        $this->mustBeActive($session);
        if ($session->status === 'paused') {
            if ($session->isAtStopLimit()) {
                throw ValidationException::withMessages(['session' => 'Time is up. Add time or turn off the stop timer first.']);
            }
            $this->closePause($session);
            $session->update(['status' => 'running']);
        }

        return $this->station($session->resource);
    }

    /** End the session and save its total. The station is free again. */
    public function finish(GameSession $session): array
    {
        $this->mustBeActive($session);
        DB::transaction(function () use ($session) {
            $this->closePause($session);
            $session->ended_at = now();
            $session->status = 'done';
            $bill = SessionPricing::breakdown($session);
            $session->amount = $bill['total'];
            $session->intervals = $bill['intervals'];
            $session->play_amount = $bill['play'];
            $session->accessories_amount = $bill['accessories'];
            $session->played_seconds = $session->playedSeconds();
            $session->save();
            $session->resource->update(['status' => 'idle']);
        });

        return [
            'session' => $this->presentSession($session),
            ...$this->station($session->resource->fresh()),
        ];
    }

    /** Reset: throw the session away without billing it. */
    public function destroy(GameSession $session): Response
    {
        $this->mustBeActive($session);
        DB::transaction(function () use ($session) {
            $session->delete();
            $session->resource->update(['status' => 'idle']);
        });

        return response()->noContent();
    }

    private function mustBeActive(GameSession $session): void
    {
        $session->applyStopLimit();
        if (! $session->isActive()) {
            throw ValidationException::withMessages(['session' => 'This session has already ended.']);
        }
    }

    private function closePause(GameSession $session): void
    {
        if ($session->paused_at) {
            $session->paused_seconds += (int) $session->paused_at->diffInSeconds(now(), true);
            $session->paused_at = null;
        }
    }

    private function typeRelations(): array
    {
        return ['rates', 'happyHour', 'happyHourRates', 'accessories' => fn ($q) => $q->orderBy('sort_order')->orderBy('id'),
            'games' => fn ($q) => $q->orderBy('name')];
    }

    private function station(Resource $resource): array
    {
        $resource->load(['gameType' => fn ($q) => $q->with($this->typeRelations())]);

        return [
            'now' => now()->toIso8601ZuluString('millisecond'),
            'station' => $this->present($resource, tap(GameSession::active()->where('resource_id', $resource->id)->first(), fn ($s) => $s?->applyStopLimit())),
        ];
    }

    private function present(Resource $r, ?GameSession $session): array
    {
        $t = $r->gameType;
        // A running session keeps the prices of the moment it started.
        [$rates, $happy] = SessionPricing::ratesAt($t, $session?->started_at ?? now());

        return [
            'id' => $r->id,
            'name' => $r->name,
            'type' => [
                'id' => $t->id, 'name' => $t->name, 'slug' => $t->slug,
                'billing_interval_min' => $t->billing_interval_min,
                'max_players' => $t->max_players,
                'rates' => collect($rates)->map(fn ($price, $players) => ['players' => $players, 'price' => $price])->values(),
                'is_happy_hour' => $happy,
                'accessories' => $t->accessories->map(fn ($a) => [
                    'id' => $a->id, 'name' => $a->name, 'billing' => $a->billing, 'price' => (float) $a->price,
                ])->values(),
                // Suggestions for the "Game being played" box; hidden games too (staff only).
                'games' => $t->games->pluck('name')->values(),
            ],
            'session' => $session ? $this->presentSession($session) : null,
        ];
    }

    private function presentSession(GameSession $s): array
    {
        $iso = fn ($d) => $d?->toIso8601ZuluString('millisecond');

        return [
            'id' => $s->id,
            'status' => $s->status,
            'players' => $s->players,
            'interval_min' => $s->interval_min,
            'rate' => $s->rate === null ? null : (float) $s->rate,
            'is_happy_hour' => $s->is_happy_hour,
            'customer_id' => $s->customer_id,
            'customer_name' => $s->customer_name,
            'customer_phone' => $s->customer_phone,
            'note' => $s->note,
            'game_name' => $s->game_name,
            'accessories' => $s->accessories ?? [],
            'started_at' => $iso($s->started_at),
            'paused_at' => $iso($s->paused_at),
            'paused_seconds' => $s->paused_seconds,
            'stop_after_min' => $s->stop_after_min,
            'ended_at' => $iso($s->ended_at),
            'amount' => $s->amount === null ? null : (float) $s->amount,
        ];
    }
}
