<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GameType;
use App\Models\Resource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Manage Resources: the stations (machines) in the cafe, their game type and display order. */
class ResourceController extends Controller
{
    public function index(): array
    {
        return [
            'types' => GameType::orderBy('sort_order')->get(['id', 'slug', 'name', 'short_label']),
            'resources' => Resource::orderBy('sort_order')->orderBy('id')->get(Resource::FIELDS),
        ];
    }

    /**
     * Add stations. quantity 1 (default) → one station with the typed name;
     * more → "<name> 1", "<name> 2"… using the lowest numbers not already taken. New stations go to the end.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:50'],
            'game_type_id' => ['required', 'integer', 'exists:game_types,id'],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:10'],
        ]);
        $quantity = (int) ($data['quantity'] ?? 1);

        $created = DB::transaction(function () use ($data, $quantity) {
            $names = $quantity === 1 ? [$data['name']] : $this->freeNumberedNames($data['name'], $quantity);
            if ($quantity === 1 && Resource::where('name', $data['name'])->exists()) {
                throw ValidationException::withMessages(['name' => 'A station with this name already exists.']);
            }
            $order = (int) Resource::max('sort_order');

            return collect($names)->values()->map(fn ($name, $i) => Resource::create([
                'game_type_id' => $data['game_type_id'],
                'name' => $name,
                'sort_order' => $order + $i + 1,
            ]));
        });

        return response()->json(['resources' => $created->map->only(Resource::FIELDS)->values()], 201);
    }

    public function update(Request $request, Resource $resource): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:50', Rule::unique('resources', 'name')->ignore($resource->id)],
            'game_type_id' => ['required', 'integer', 'exists:game_types,id'],
        ], ['name.unique' => 'A station with this name already exists.']);

        $resource->update($data);

        return ['resource' => $resource->only(Resource::FIELDS)];
    }

    /** Save the display order: ids in the order they should appear. */
    public function reorder(Request $request): Response
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'distinct', 'exists:resources,id'],
        ]);

        DB::transaction(function () use ($data) {
            foreach ($data['ids'] as $i => $id) {
                Resource::whereKey($id)->update(['sort_order' => $i + 1]);
            }
        });

        return response()->noContent();
    }

    public function bulkDestroy(Request $request): Response
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'distinct'],
        ]);

        Resource::whereIn('id', $data['ids'])->delete();

        return response()->noContent();
    }

    public function destroy(Resource $resource): Response
    {
        $resource->delete();

        return response()->noContent();
    }

    /** @return string[] "<base> n" for the lowest n not already used by a station name. */
    private function freeNumberedNames(string $base, int $count): array
    {
        $taken = Resource::where('name', 'like', $base.' %')->pluck('name')->map(fn ($n) => mb_strtolower($n))->flip();
        $names = [];
        for ($n = 1; count($names) < $count; $n++) {
            if (! $taken->has(mb_strtolower("$base $n"))) {
                $names[] = "$base $n";
            }
        }

        return $names;
    }
}
