<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GameSession;
use App\Models\GameType;
use App\Models\Resource;
use Closure;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Manage Resources: the stations (machines) in the cafe, their game type and display order.
 * A station with a session running on the Dashboard can't be renamed or deleted until the session ends.
 */
class ResourceController extends Controller
{
    private const DUPLICATE = 'A station with this name already exists.';

    public function index(): array
    {
        return [
            'types' => GameType::orderBy('sort_order')->get(['id', 'slug', 'name', 'short_label']),
            'resources' => Resource::orderBy('sort_order')->orderBy('id')->get(Resource::FIELDS),
        ];
    }

    /** Add one station with the typed name. New stations go to the end of the list. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:50', $this->uniqueName()],
            'game_type_id' => ['required', 'integer', 'exists:game_types,id'],
        ]);

        $resource = $this->guardDuplicate(fn () => DB::transaction(fn () => Resource::create([
            'game_type_id' => $data['game_type_id'],
            'name' => $data['name'],
            'sort_order' => (int) Resource::max('sort_order') + 1,
        ])));

        return response()->json(['resources' => [$resource->only(Resource::FIELDS)]], 201);
    }

    /** Rename a station. Its game type is fixed once added (to change it, delete and add again). */
    public function update(Request $request, Resource $resource): array
    {
        $this->mustNotBeInSession([$resource->id]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:50', $this->uniqueName($resource->id)],
        ]);

        $this->guardDuplicate(fn () => $resource->update($data));

        return ['resource' => $resource->only(Resource::FIELDS)];
    }

    /** Save the display order: ids in the order they should appear. */
    public function reorder(Request $request): Response
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:500'],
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
            'ids' => ['required', 'array', 'min:1', 'max:500'],
            'ids.*' => ['integer', 'distinct'],
        ]);

        $this->mustNotBeInSession($data['ids']);
        Resource::whereIn('id', $data['ids'])->delete();

        return response()->noContent();
    }

    public function destroy(Resource $resource): Response
    {
        $this->mustNotBeInSession([$resource->id]);
        $resource->delete();

        return response()->noContent();
    }

    private function mustNotBeInSession(array $ids): void
    {
        $names = Resource::whereIn('id', $ids)
            ->whereIn('id', GameSession::active()->select('resource_id'))
            ->orderBy('sort_order')->pluck('name')->all();
        if ($names) {
            throw ValidationException::withMessages([
                'session' => implode(', ', $names).' '.(count($names) > 1 ? 'have' : 'has').' a session running. Finish or reset it on the Dashboard first.',
            ]);
        }
    }

    /** Station names are unique, ignoring upper/lower case ("VIP Station" = "vip station"). */
    private function uniqueName(?int $ignoreId = null): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) use ($ignoreId) {
            $taken = Resource::whereRaw('LOWER(name) = ?', [mb_strtolower((string) $value)])
                ->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))
                ->exists();
            if ($taken) {
                $fail(self::DUPLICATE);
            }
        };
    }

    /** Two admins saving the same name at the same moment: the unique index catches it; answer 422, not 500. */
    private function guardDuplicate(Closure $write): mixed
    {
        try {
            return $write();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => self::DUPLICATE]);
        }
    }
}
