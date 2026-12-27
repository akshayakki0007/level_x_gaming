<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GameSession;
use App\Models\Resource;
use Illuminate\Http\Request;

/**
 * Live Session View (admin): one QR code per station. Each links to /live/{code}, where a customer sees
 * their session's timer and cost. A link can be switched off, or replaced with a new code.
 */
class LiveViewController extends Controller
{
    public function index(): array
    {
        $resources = Resource::with('gameType:id,name')->orderBy('sort_order')->orderBy('id')->get();
        $live = GameSession::active()->whereIn('resource_id', $resources->pluck('id'))->pluck('resource_id')->flip();

        return ['stations' => $resources->map(fn (Resource $r) => $this->present($r, $live->has($r->id)))->values()];
    }

    /** Switch a station's link on or off. */
    public function update(Request $request, Resource $resource): array
    {
        $data = $request->validate(['enabled' => ['required', 'boolean']]);
        $resource->update(['live_enabled' => $data['enabled']]);

        return ['station' => $this->present($resource, $this->hasSession($resource))];
    }

    /** Give the station a new code: the old QR code stops working. */
    public function regenerate(Resource $resource): array
    {
        $resource->update(['live_token' => Resource::newLiveToken()]);

        return ['station' => $this->present($resource, $this->hasSession($resource))];
    }

    private function hasSession(Resource $r): bool
    {
        return GameSession::active()->where('resource_id', $r->id)->exists();
    }

    private function present(Resource $r, bool $inSession): array
    {
        $r->loadMissing('gameType:id,name');

        return [
            'id' => $r->id,
            'name' => $r->name,
            'type' => ['id' => $r->gameType->id, 'name' => $r->gameType->name],
            'token' => $r->live_token,
            'enabled' => $r->live_enabled,
            'in_session' => $inSession,
        ];
    }
}
