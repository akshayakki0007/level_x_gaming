<?php

namespace App\Http\Controllers;

use App\Models\Game;
use App\Models\GameType;

/** Public: the website's game list — each game type with at least one visible game, and those games. No login. */
class GameListController extends Controller
{
    public function index(): array
    {
        $games = Game::where('is_visible', true)->orderBy('id')->get(['game_type_id', 'name', 'genre'])->groupBy('game_type_id');

        $platforms = GameType::orderBy('sort_order')->orderBy('id')->get(['id', 'name', 'slug', 'short_label'])
            ->filter(fn (GameType $t) => $games->has($t->id))
            ->map(fn (GameType $t) => [
                'slug' => $t->slug,
                'name' => $t->name,
                'tag' => $t->short_label,
                'games' => $games[$t->id]->map(fn (Game $g) => [$g->name, $g->genre ?? ''])->values(),
            ])->values();

        return ['platforms' => $platforms];
    }
}
