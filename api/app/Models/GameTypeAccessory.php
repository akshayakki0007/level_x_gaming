<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** An extra a player can add to a session, e.g. a controller: charged once (fixed) or every billing interval. */
class GameTypeAccessory extends Model
{
    protected $fillable = ['game_type_id', 'name', 'billing', 'price', 'sort_order'];

    protected $casts = ['price' => 'decimal:2', 'sort_order' => 'integer'];
}
