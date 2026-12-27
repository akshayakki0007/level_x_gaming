<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A game installed on one game type's stations. Hidden games stay in the admin list but are left off the website. */
class Game extends Model
{
    protected $fillable = ['game_type_id', 'name', 'genre', 'is_visible'];

    protected $casts = ['game_type_id' => 'integer', 'is_visible' => 'boolean'];

    public function gameType(): BelongsTo
    {
        return $this->belongsTo(GameType::class);
    }

    public function present(): array
    {
        return ['id' => $this->id, 'game_type_id' => $this->game_type_id, 'name' => $this->name, 'genre' => $this->genre, 'visible' => $this->is_visible];
    }
}
