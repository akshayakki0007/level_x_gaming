<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One income or expense entry on a shop day; cash_amount + online_amount always equal amount. */
class LedgerEntry extends Model
{
    protected $fillable = ['kind', 'title', 'ledger_category_id', 'amount', 'payment_type', 'cash_amount', 'online_amount', 'entry_date', 'notes'];

    protected $casts = [
        'amount' => 'decimal:2', 'cash_amount' => 'decimal:2', 'online_amount' => 'decimal:2',
        'entry_date' => 'date:Y-m-d', 'ledger_category_id' => 'integer',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(LedgerCategory::class, 'ledger_category_id');
    }
}
