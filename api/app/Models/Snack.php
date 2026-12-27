<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** A snack or drink on the shop's menu. purchase_price is optional; with it, Reports → Snacks can show profit. */
class Snack extends Model
{
    protected $fillable = ['name', 'sale_price', 'purchase_price'];

    protected $casts = ['sale_price' => 'decimal:2', 'purchase_price' => 'decimal:2'];

    public function present(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'sale_price' => (float) $this->sale_price,
            'purchase_price' => $this->purchase_price === null ? null : (float) $this->purchase_price,
        ];
    }
}
