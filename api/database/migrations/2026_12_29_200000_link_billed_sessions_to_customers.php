<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Sessions paid with a number typed only at billing were linked to the customer on the invoice but not on the
     * session, so Customer Details showed 0 visits and ₹0 spent. Link them to their invoice's customer.
     */
    public function up(): void
    {
        DB::table('invoices')->whereNotNull('customer_id')->select('id', 'customer_id')->orderBy('id')
            ->each(fn ($inv) => DB::table('game_sessions')->where('invoice_id', $inv->id)->whereNull('customer_id')
                ->update(['customer_id' => $inv->customer_id]));
    }

    public function down(): void
    {
        // Nothing to undo: the links are correct data.
    }
};
