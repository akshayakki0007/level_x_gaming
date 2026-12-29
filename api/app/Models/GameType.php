<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/** A kind of gaming station: PS4, PS5, Steering Wheel, PC. Priced per billing interval, per day and player count. */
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

    public function accessories(): HasMany
    {
        return $this->hasMany(GameTypeAccessory::class);
    }

    /** Game List: the games installed for this type. */
    public function games(): HasMany
    {
        return $this->hasMany(Game::class);
    }

    public function happyHour(): HasOne
    {
        return $this->hasOne(GameTypeHappyHour::class);
    }

    public function happyHourRates(): HasMany
    {
        return $this->hasMany(GameTypeHappyHourRate::class);
    }
}
