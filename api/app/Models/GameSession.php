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
        'resource_id', 'game_type_id', 'customer_id', 'invoice_id', 'intervals', 'play_amount', 'accessories_amount', 'customer_name', 'customer_phone', 'note', 'game_name', 'played_seconds', 'status', 'players', 'interval_min', 'rate', 'is_happy_hour',
        'accessories', 'started_at', 'paused_at', 'paused_seconds', 'stop_after_min', 'ended_at', 'amount',
    ];

    protected $casts = [
        'players' => 'integer', 'interval_min' => 'integer', 'rate' => 'decimal:2', 'is_happy_hour' => 'boolean',
        'accessories' => 'array', 'started_at' => 'datetime', 'paused_at' => 'datetime', 'paused_seconds' => 'integer',
        'ended_at' => 'datetime', 'amount' => 'decimal:2', 'customer_id' => 'integer', 'played_seconds' => 'integer',
        'invoice_id' => 'integer', 'intervals' => 'integer', 'play_amount' => 'decimal:2', 'accessories_amount' => 'decimal:2',
        'stop_after_min' => 'integer',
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

    /** Stop timer: true when the limit has been played (a running session past it is still due to be paused). */
    public function isAtStopLimit(): bool
    {
        return $this->stop_after_min !== null && $this->playedSeconds() >= $this->stop_after_min * 60;
    }

    /**
     * Stop timer: pause a running session that has played its limit, from the exact moment the limit was reached
     * (not now), so the played time and the bill stop there even if nobody had the dashboard open.
     * Returns true when it paused the session.
     */
    public function applyStopLimit(): bool
    {
        if ($this->status !== 'running' || ! $this->isAtStopLimit()) {
            return false;
        }
        $this->paused_at = $this->started_at->copy()->addSeconds($this->paused_seconds + $this->stop_after_min * 60);
        $this->status = 'paused';
        $this->save();

        return true;
    }
}
