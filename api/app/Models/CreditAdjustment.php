<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Loyalty credits added to (+) or removed from (−) a customer by hand. */
class CreditAdjustment extends Model
{
    protected $fillable = ['customer_id', 'credits', 'note'];

    protected $casts = ['customer_id' => 'integer', 'credits' => 'integer'];
}
