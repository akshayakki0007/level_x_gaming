<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One physical machine in the cafe, e.g. "PS5-2". */
class Resource extends Model
{
    protected $fillable = ['game_type_id', 'number', 'name', 'is_active'];

    protected $casts = ['is_active' => 'boolean', 'number' => 'integer', 'game_type_id' => 'integer'];

    protected $attributes = ['is_active' => true];

    public function gameType(): BelongsTo
    {
        return $this->belongsTo(GameType::class);
    }
}
