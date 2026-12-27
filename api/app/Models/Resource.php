<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

/** One physical machine in the cafe, e.g. "PS5 2". */
class Resource extends Model
{
    public const FIELDS = ['id', 'game_type_id', 'name', 'status', 'sort_order'];

    protected $fillable = ['game_type_id', 'name', 'status', 'sort_order', 'live_token', 'live_enabled'];

    protected $casts = ['game_type_id' => 'integer', 'sort_order' => 'integer', 'live_enabled' => 'boolean'];

    protected $attributes = ['status' => 'idle', 'live_enabled' => true];

    /** Every new station gets its own link code for the Live Session View QR. */
    protected static function booted(): void
    {
        static::creating(function (Resource $r) {
            $r->live_token ??= static::newLiveToken();
        });
    }

    /** A random 16-character code: hard to guess, short enough for a small QR code. */
    public static function newLiveToken(): string
    {
        do {
            $token = Str::random(16);
        } while (static::where('live_token', $token)->exists());

        return $token;
    }

    public function gameType(): BelongsTo
    {
        return $this->belongsTo(GameType::class);
    }
}
