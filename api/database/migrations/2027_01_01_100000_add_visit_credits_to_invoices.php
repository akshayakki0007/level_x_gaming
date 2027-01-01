<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Loyalty credits. A customer's balance is the credits earned minus the credits redeemed on their invoices,
     * so deleting an invoice or correcting its customer keeps the balance right. Older invoices earned none.
     */
    public function up(): void
    {
        Schema::table('invoices', function (Blueprint $table) {
            $table->unsignedInteger('visit_credits')->default(0)->after('total'); // what the visit is worth to its customer
            $table->unsignedInteger('credits_redeemed')->default(0)->after('visit_credits');
            $table->decimal('credit_discount', 10, 2)->default(0)->after('credits_redeemed'); // ₹ taken off by the credits
        });
    }

    public function down(): void
    {
        Schema::table('invoices', function (Blueprint $table) {
            $table->dropColumn(['visit_credits', 'credits_redeemed', 'credit_discount']);
        });
    }
};
