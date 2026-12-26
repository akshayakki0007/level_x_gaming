<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A kind of gaming station: PS4, PS5, Steering Wheel, PC. Priced per billing interval (fixed pricing). */
class GameType extends Model
{
    protected $fillable = ['name', 'slug', 'short_label', 'sort_order', 'billing_interval_min', 'max_players'];

    protected $casts = ['billing_interval_min' => 'integer', 'max_players' => 'integer', 'sort_order' => 'integer'];

    public function resources(): HasMany
    {
        return $this->hasMany(Resource::class);
    }

    public function rates(): HasMany
    {
        return $this->hasMany(GameTypeRate::class);
    }
}
