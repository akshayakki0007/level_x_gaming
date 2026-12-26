<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GameType;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** Rate Card: fixed prices for each game type that has stations in Manage Resources. */
class RateCardController extends Controller
{
    public function index(): array
    {
        $types = GameType::whereHas('resources')
            ->with(['resources' => fn ($q) => $q->orderBy('sort_order')->orderBy('id'), 'rates' => fn ($q) => $q->orderBy('players')])
            ->orderBy('sort_order')
            ->get();

        return ['types' => $types->map(fn (GameType $t) => $this->present($t))->values()];
    }

    /** Save one card: name, interval, max players and its prices (replaces all of the type's prices). */
    public function update(Request $request, GameType $gameType): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('game_types', 'name')->ignore($gameType->id)],
            'billing_interval_min' => ['required', 'integer', 'min:1', 'max:1440'],
            'max_players' => ['required', 'integer', 'min:1', 'max:10'],
            'prices' => ['present', 'array'],
            'prices.*.players' => ['required', 'integer', 'min:1', 'lte:max_players', 'distinct'],
            'prices.*.price' => ['required', 'numeric', 'min:0', 'max:1000000'],
        ], ['name.unique' => 'Another game type already has this name.', 'prices.*.players.lte' => 'Players must be between 1 and max players.']);

        DB::transaction(function () use ($gameType, $data) {
            $gameType->update(collect($data)->only(['name', 'billing_interval_min', 'max_players'])->all());
            $gameType->rates()->delete();
            $gameType->rates()->createMany(array_map(fn ($p) => ['players' => $p['players'], 'price' => $p['price']], $data['prices']));
        });

        $gameType->load(['resources' => fn ($q) => $q->orderBy('sort_order')->orderBy('id'), 'rates' => fn ($q) => $q->orderBy('players')]);

        return ['type' => $this->present($gameType)];
    }

    public function clearPrices(GameType $gameType): Response
    {
        $gameType->rates()->delete();

        return response()->noContent();
    }

    private function present(GameType $t): array
    {
        return [
            'id' => $t->id,
            'slug' => $t->slug,
            'name' => $t->name,
            'billing_interval_min' => $t->billing_interval_min,
            'max_players' => $t->max_players,
            'prices' => $t->rates->map(fn ($r) => ['players' => $r->players, 'price' => (float) $r->price])->values(),
            'resources' => $t->resources->map(fn ($r) => ['id' => $r->id, 'name' => $r->name])->values(),
        ];
    }
}
