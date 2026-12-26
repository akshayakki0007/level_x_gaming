<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One physical machine in the cafe, e.g. "PS5 2". */
class Resource extends Model
{
    public const FIELDS = ['id', 'game_type_id', 'name', 'status', 'sort_order'];

    protected $fillable = ['game_type_id', 'name', 'status', 'sort_order'];

    protected $casts = ['game_type_id' => 'integer', 'sort_order' => 'integer'];

    protected $attributes = ['status' => 'idle'];

    public function gameType(): BelongsTo
    {
        return $this->belongsTo(GameType::class);
    }
}
