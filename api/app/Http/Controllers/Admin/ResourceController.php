<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GameType;
use App\Models\Resource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/** Rate Card: the game types and the stations (resources) the cafe has of each. */
class ResourceController extends Controller
{
    private const RESOURCE_FIELDS = ['id', 'game_type_id', 'number', 'name', 'is_active'];

    public function index(): array
    {
        return [
            'types' => GameType::orderBy('sort_order')->get(['id', 'slug', 'name', 'short_label']),
            'resources' => Resource::query()
                ->join('game_types', 'game_types.id', '=', 'resources.game_type_id')
                ->orderBy('game_types.sort_order')
                ->orderBy('resources.number')
                ->get(array_map(fn ($f) => "resources.$f", self::RESOURCE_FIELDS)),
        ];
    }

    /** Add `quantity` stations of one type, numbered on from the highest number that type already has. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'game_type_id' => ['required', 'integer', 'exists:game_types,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:10'],
        ]);

        $created = DB::transaction(function () use ($data) {
            $type = GameType::lockForUpdate()->findOrFail($data['game_type_id']);
            $next = (int) $type->resources()->max('number') + 1;

            return collect(range($next, $next + $data['quantity'] - 1))->map(fn ($n) => $type->resources()->create([
                'number' => $n,
                'name' => "{$type->short_label}-{$n}",
            ]));
        });

        return response()->json(['resources' => $created->map->only(self::RESOURCE_FIELDS)->values()], 201);
    }

    public function destroy(Resource $resource): Response
    {
        $resource->delete();

        return response()->noContent();
    }
}
