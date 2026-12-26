<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Happy-hour window for a game type: on/off, from–to time and the days it applies. */
class GameTypeHappyHour extends Model
{
    protected $fillable = ['game_type_id', 'is_enabled', 'starts_at', 'ends_at', 'days'];

    protected $casts = ['is_enabled' => 'boolean', 'days' => 'array'];
}
