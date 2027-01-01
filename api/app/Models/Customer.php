<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A cafe customer, known by their 10-digit mobile number. */
class Customer extends Model
{
    protected $fillable = ['name', 'phone', 'credit_limit'];

    protected $casts = ['credit_limit' => 'decimal:2'];

    public function sessions(): HasMany
    {
        return $this->hasMany(GameSession::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function creditAdjustments(): HasMany
    {
        return $this->hasMany(CreditAdjustment::class);
    }

    public function winbackOffers(): HasMany
    {
        return $this->hasMany(WinbackOffer::class);
    }

    /** Loads what credits() needs, for lists. */
    public function scopeWithCredits(Builder $q): Builder
    {
        return $q->withSum('invoices as credits_earned', 'visit_credits')->withSum('invoices as credits_used', 'credits_redeemed')
            ->withSum('creditAdjustments as credits_adjusted', 'credits');
    }

    /**
     * Loyalty credits to spend (needs withCredits). Below zero when a visit was deleted after its credits were used;
     * billing it again evens that out.
     */
    public function credits(): int
    {
        return (int) $this->credits_earned + (int) $this->credits_adjusted - (int) $this->credits_used;
    }
}
