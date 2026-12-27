<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Game;
use App\Models\GameType;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

/** Admin → Game List: the games per game type that the website lists; add, change, show / hide and delete. */
class GameController extends Controller
{
    public function index(): array
    {
        return [
            'game_types' => GameType::orderBy('sort_order')->orderBy('id')->get(['id', 'name', 'slug', 'short_label']),
            'games' => Game::orderBy('id')->get()->map->present()->values(),
        ];
    }

    public function store(Request $request): array
    {
        return ['game' => Game::create(['is_visible' => true, ...$this->validated($request)])->present()];
    }

    public function update(Request $request, Game $game): array
    {
        $game->update($this->validated($request, $game));

        return ['game' => $game->present()];
    }

    /** Show or hide on the website without opening the form. */
    public function visibility(Request $request, Game $game): array
    {
        $game->update(['is_visible' => $request->validate(['visible' => ['required', 'boolean']])['visible']]);

        return ['game' => $game->present()];
    }

    public function destroy(Game $game): Response
    {
        $game->delete();

        return response()->noContent();
    }

    private function validated(Request $request, ?Game $game = null): array
    {
        $request->merge(['name' => trim((string) $request->input('name')), 'genre' => trim((string) $request->input('genre')) ?: null]);
        $data = $request->validate([
            'game_type_id' => ['required', 'integer', 'exists:game_types,id'],
            'name' => ['required', 'string', 'max:100',
                Rule::unique('games', 'name')->where('game_type_id', $request->input('game_type_id'))->ignore($game?->id)],
            'genre' => ['nullable', 'string', 'max:60'],
            'visible' => ['sometimes', 'boolean'],
        ], [
            'game_type_id.required' => 'Choose a platform.',
            'game_type_id.exists' => 'Choose a platform.',
            'name.required' => 'Enter the game name.',
            'name.unique' => 'This game is already listed for that platform.',
        ]);

        return [
            'game_type_id' => $data['game_type_id'],
            'name' => $data['name'],
            'genre' => $data['genre'] ?? null,
            ...(array_key_exists('visible', $data) ? ['is_visible' => (bool) $data['visible']] : []),
        ];
    }
}
