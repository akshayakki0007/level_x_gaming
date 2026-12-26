<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GameType;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Rate Card: game types and their prices. */
class GameTypeController extends Controller
{
    /** GET /api/admin/game-types — every game type with its prices. */
    public function index(): JsonResponse
    {
        return response()->json([
            'game_types' => GameType::with('rates')->orderBy('sort_order')->get()->map(fn ($t) => $this->present($t)),
        ]);
    }

    /** PATCH /api/admin/game-types/{gameType}/active — tick or untick a game type. */
    public function setActive(Request $request, GameType $gameType): JsonResponse
    {
        $data = $request->validate(['is_active' => ['required', 'boolean']]);
        $gameType->update($data);

        return response()->json(['game_type' => $this->present($gameType)]);
    }

    /** PUT /api/admin/game-types/{gameType} — save a card: its settings, and all its prices (replaced). */
    public function update(Request $request, GameType $gameType): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:60'],
            'billing_interval_min' => ['required', 'integer', 'between:1,1440'],
            'pricing_mode' => ['required', Rule::in(['fixed', 'custom'])],
            'max_players' => ['required', 'integer', 'between:1,10'],
            'rates' => ['present', 'array', 'max:200'],
            'rates.*.duration_min' => ['required', 'integer', 'between:1,1440'],
            'rates.*.players' => ['required', 'integer', 'min:1', 'lte:max_players'],
            'rates.*.price' => ['required', 'numeric', 'between:0,1000000'],
        ], [
            'rates.*.players.lte' => 'A price is set for more players than Max Players allows.',
        ]);

        $keys = collect($data['rates'])->map(fn ($r) => $r['duration_min'].'|'.$r['players']);
        if ($keys->unique()->count() < $keys->count()) {
            throw ValidationException::withMessages(['rates' => 'Each duration and player count can only have one price.']);
        }

        DB::transaction(function () use ($gameType, $data) {
            $gameType->update(collect($data)->except('rates')->all());
            $gameType->rates()->delete();
            $gameType->rates()->createMany($data['rates']);
        });

        return response()->json(['game_type' => $this->present($gameType->fresh())]);
    }

    private function present(GameType $type): array
    {
        return $type->only(['id', 'slug', 'name', 'is_active', 'billing_interval_min', 'pricing_mode', 'max_players'])
            + ['rates' => $type->rates->toArray()];
    }
}
