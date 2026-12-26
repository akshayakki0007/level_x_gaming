<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Price of a game type for one billing interval, on a day of the week (1 = Mon … 7 = Sun), for a number of players. */
class GameTypeRate extends Model
{
    protected $fillable = ['game_type_id', 'day', 'players', 'price'];

    protected $casts = ['day' => 'integer', 'players' => 'integer', 'price' => 'decimal:2'];

    public function gameType(): BelongsTo
    {
        return $this->belongsTo(GameType::class);
    }
}
