<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/** One play session on a station: running → (paused ↔ running) → done. */
class GameSession extends Model
{
    protected $fillable = [
        'resource_id', 'game_type_id', 'customer_id', 'invoice_id', 'intervals', 'play_amount', 'accessories_amount', 'customer_name', 'customer_phone', 'note', 'played_seconds', 'status', 'players', 'interval_min', 'rate', 'is_happy_hour',
        'accessories', 'started_at', 'paused_at', 'paused_seconds', 'ended_at', 'amount',
    ];

    protected $casts = [
        'players' => 'integer', 'interval_min' => 'integer', 'rate' => 'decimal:2', 'is_happy_hour' => 'boolean',
        'accessories' => 'array', 'started_at' => 'datetime', 'paused_at' => 'datetime', 'paused_seconds' => 'integer',
        'ended_at' => 'datetime', 'amount' => 'decimal:2', 'customer_id' => 'integer', 'played_seconds' => 'integer',
        'invoice_id' => 'integer', 'intervals' => 'integer', 'play_amount' => 'decimal:2', 'accessories_amount' => 'decimal:2',
    ];

    public function resource(): BelongsTo
    {
        return $this->belongsTo(Resource::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function gameType(): BelongsTo
    {
        return $this->belongsTo(GameType::class);
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }

    /** Finished and waiting on the Dashboard's Billing panel. */
    public function scopeAwaitingBill(Builder $q): Builder
    {
        return $q->where($q->qualifyColumn('status'), 'done')->whereNull($q->qualifyColumn('invoice_id'));
    }

    public function scopeActive(Builder $q): Builder
    {
        return $q->whereIn($q->qualifyColumn('status'), ['running', 'paused']);
    }

    public function isActive(): bool
    {
        return $this->status !== 'done';
    }

    /** Seconds played: wall time since start, minus time spent paused (a pause still open counts as paused). */
    public function playedSeconds(?Carbon $now = null): int
    {
        $end = $this->ended_at ?? $this->paused_at ?? $now ?? now();

        return max(0, (int) $this->started_at->diffInSeconds($end, true) - $this->paused_seconds);
    }
}
