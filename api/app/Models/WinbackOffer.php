<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A win-back offer sent on WhatsApp: bonus credits if the customer pays a bill before it expires. */
class WinbackOffer extends Model
{
    protected $fillable = [
        'customer_id', 'bonus_credits', 'days_away', 'sent_at', 'expires_at', 'returned_at', 'invoice_id', 'credit_adjustment_id',
    ];

    protected $casts = [
        'customer_id' => 'integer', 'bonus_credits' => 'integer', 'days_away' => 'integer', 'sent_at' => 'datetime',
        'expires_at' => 'datetime', 'returned_at' => 'datetime', 'invoice_id' => 'integer', 'credit_adjustment_id' => 'integer',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }

    /** Not used yet and not expired. */
    public function scopeOpen(Builder $q): Builder
    {
        return $q->whereNull('returned_at')->where('expires_at', '>', now());
    }

    /** sent (waiting), returned (came back and got the bonus) or expired. */
    public function status(): string
    {
        return $this->returned_at ? 'returned' : ($this->expires_at->isFuture() ? 'sent' : 'expired');
    }

    public function present(): array
    {
        return [
            'id' => $this->id,
            'customer_id' => $this->customer_id,
            'bonus_credits' => $this->bonus_credits,
            'days_away' => $this->days_away,
            'sent_at' => $this->sent_at->toIso8601ZuluString(),
            'expires_at' => $this->expires_at->toIso8601ZuluString(),
            'returned_at' => $this->returned_at?->toIso8601ZuluString(),
            'invoice_number' => $this->invoice?->number,
            'status' => $this->status(),
        ];
    }
}
