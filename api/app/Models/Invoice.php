<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A paid bill for one or more finished sessions. */
class Invoice extends Model
{
    protected $fillable = [
        'number', 'customer_id', 'customer_name', 'customer_phone', 'items', 'gaming_total', 'accessories_total', 'subtotal',
        'adjustment_type', 'adjustment_value', 'adjust_accessories', 'adjustment', 'total', 'payment_mode', 'paid_at',
    ];

    protected $casts = [
        'items' => 'array', 'gaming_total' => 'decimal:2', 'accessories_total' => 'decimal:2', 'subtotal' => 'decimal:2',
        'adjustment_value' => 'decimal:2', 'adjust_accessories' => 'boolean', 'adjustment' => 'decimal:2', 'total' => 'decimal:2',
        'paid_at' => 'datetime', 'customer_id' => 'integer',
    ];

    public function sessions(): HasMany
    {
        return $this->hasMany(GameSession::class);
    }
}
