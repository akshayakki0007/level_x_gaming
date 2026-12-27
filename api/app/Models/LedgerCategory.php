<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** An income or expense category for Reports → Expenses; the defaults come from the migration, the shop adds more. */
class LedgerCategory extends Model
{
    protected $fillable = ['kind', 'name', 'is_default'];

    protected $casts = ['is_default' => 'boolean'];
}
