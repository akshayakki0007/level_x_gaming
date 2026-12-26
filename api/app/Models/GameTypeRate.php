<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Fixed price of a game type for one billing interval, for a given number of players. */
class GameTypeRate extends Model
{
    protected $fillable = ['game_type_id', 'players', 'price'];

    protected $casts = ['players' => 'integer', 'price' => 'decimal:2'];

    public function gameType(): BelongsTo
    {
        return $this->belongsTo(GameType::class);
    }
}
