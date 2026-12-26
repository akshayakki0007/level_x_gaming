<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A kind of gaming station: PS4, PS5, Steering Wheel, PC. */
class GameType extends Model
{
    protected $fillable = ['name', 'slug', 'short_label', 'sort_order'];

    public function resources(): HasMany
    {
        return $this->hasMany(Resource::class);
    }
}
