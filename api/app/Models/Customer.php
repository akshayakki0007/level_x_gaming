<?php

namespace App\Models;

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
}
