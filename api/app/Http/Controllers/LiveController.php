<?php

namespace App\Http\Controllers;

use App\Models\GameSession;
use App\Models\Resource;
use Illuminate\Http\JsonResponse;

/**
 * Public Live Session View: what a customer sees after scanning a station's QR code.
 * No login; the secret code in the link is the key. Only play details are shared:
 * never the customer's name, phone or the staff note.
 */
class LiveController extends Controller
{
    public function show(string $token): JsonResponse
    {
        $resource = Resource::with('gameType:id,name')->where('live_token', $token)->first();
        // MySQL compares case-insensitively; the code must match exactly.
        if (! $resource || ! hash_equals($resource->live_token, $token)) {
            return response()->json(['message' => 'This QR code is not valid. Please ask the staff for help.'], 404);
        }
        if (! $resource->live_enabled) {
            return response()->json(['message' => 'Live view is switched off for this station.'], 403);
        }

        $s = GameSession::active()->where('resource_id', $resource->id)->first();
        $s?->applyStopLimit();
        $iso = fn ($d) => $d?->toIso8601ZuluString('millisecond');

        return response()->json([
            'now' => $iso(now()),
            'shop' => config('app.shop_name'),
            'station' => ['name' => $resource->name, 'type' => $resource->gameType->name],
            'session' => $s ? [
                'status' => $s->status,
                'players' => $s->players,
                'interval_min' => $s->interval_min,
                'rate' => $s->rate === null ? null : (float) $s->rate,
                'is_happy_hour' => $s->is_happy_hour,
                'accessories' => collect($s->accessories ?? [])->map(fn ($a) => [
                    'id' => $a['id'], 'name' => $a['name'], 'billing' => $a['billing'], 'price' => (float) $a['price'], 'qty' => (int) $a['qty'],
                ])->values(),
                'started_at' => $iso($s->started_at),
                'paused_at' => $iso($s->paused_at),
                'paused_seconds' => $s->paused_seconds,
                'ended_at' => null,
            ] : null,
        ])->header('Cache-Control', 'no-store');
    }
}
