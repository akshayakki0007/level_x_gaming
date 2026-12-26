<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;

/** One price: playing for duration_min minutes with this many players costs price (₹). */
#[Fillable(['duration_min', 'players', 'price'])]
#[Hidden(['id', 'game_type_id', 'created_at', 'updated_at'])]
class GameTypeRate extends Model
{
    protected function casts(): array
    {
        return [
            'duration_min' => 'integer',
            'players' => 'integer',
            'price' => 'decimal:2',
        ];
    }
}
