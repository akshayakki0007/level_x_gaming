<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A kind of gaming station the shop prices on the Rate Card (PS4, PS5, Steering Wheel, PC). */
#[Fillable(['name', 'is_active', 'billing_interval_min', 'pricing_mode', 'max_players'])]
class GameType extends Model
{
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'billing_interval_min' => 'integer',
            'max_players' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    public function rates(): HasMany
    {
        return $this->hasMany(GameTypeRate::class)->orderBy('duration_min')->orderBy('players');
    }
}
