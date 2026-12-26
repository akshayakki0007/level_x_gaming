<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Happy-hour price for one billing interval, on a day of the week, for a number of players. */
class GameTypeHappyHourRate extends Model
{
    protected $fillable = ['game_type_id', 'day', 'players', 'price'];

    protected $casts = ['day' => 'integer', 'players' => 'integer', 'price' => 'decimal:2'];
}
