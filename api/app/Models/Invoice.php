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

    /** The invoice as shown and printed: shop, number, date and time in shop time, lines and totals. */
    public function receipt(): array
    {
        $at = $this->paid_at->copy()->setTimezone(config('app.shop_timezone'));

        return [
            'id' => $this->id,
            'number' => $this->number,
            'shop_name' => config('app.shop_name'),
            'date' => $at->format('d/m/Y'),
            'time' => $at->format('H:i'),
            'customer_name' => $this->customer_name,
            'customer_phone' => $this->customer_phone,
            'items' => $this->items,
            'gaming_total' => (float) $this->gaming_total,
            'accessories_total' => (float) $this->accessories_total,
            'subtotal' => (float) $this->subtotal,
            'adjustment_type' => $this->adjustment_type,
            'adjustment_value' => (float) $this->adjustment_value,
            'adjust_accessories' => $this->adjust_accessories,
            'adjustment' => (float) $this->adjustment,
            'total' => (float) $this->total,
            'payment_mode' => $this->payment_mode,
            'paid' => true,
            'paid_at' => $this->paid_at->toIso8601ZuluString(),
        ];
    }
}
