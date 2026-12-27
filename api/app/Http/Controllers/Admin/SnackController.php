<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Snack;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

/** Shop Setup → Manage Snacks: list, add, change and delete menu items. */
class SnackController extends Controller
{
    public function index(): array
    {
        return ['snacks' => Snack::orderBy('name')->get()->map->present()->values()];
    }

    public function store(Request $request): array
    {
        return ['snack' => Snack::create($this->validated($request))->present()];
    }

    public function update(Request $request, Snack $snack): array
    {
        $snack->update($this->validated($request, $snack));

        return ['snack' => $snack->present()];
    }

    public function destroy(Snack $snack): Response
    {
        $snack->delete();

        return response()->noContent();
    }

    private function validated(Request $request, ?Snack $snack = null): array
    {
        $request->merge(['name' => trim((string) $request->input('name'))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80', Rule::unique('snacks', 'name')->ignore($snack?->id)],
            'sale_price' => ['required', 'numeric', 'min:0', 'max:999999'],
            'purchase_price' => ['nullable', 'numeric', 'min:0', 'max:999999'],
        ], [
            'name.required' => 'Enter the item name.',
            'name.unique' => 'An item with this name already exists.',
            'sale_price.required' => 'Enter the sale price.',
        ]);

        return [
            'name' => $data['name'],
            'sale_price' => round((float) $data['sale_price'], 2),
            'purchase_price' => isset($data['purchase_price']) ? round((float) $data['purchase_price'], 2) : null,
        ];
    }
}
