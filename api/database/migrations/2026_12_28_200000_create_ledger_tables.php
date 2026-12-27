<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Reports → Expenses: money in and out besides gaming invoices. Each entry is income or an expense, in a category
     * of the same kind, paid in cash, online or split between the two. The shop can add its own categories.
     */
    public function up(): void
    {
        Schema::create('ledger_categories', function (Blueprint $table) {
            $table->id();
            $table->string('kind', 10); // income | expense
            $table->string('name', 40);
            $table->boolean('is_default')->default(false);
            $table->timestamps();
            $table->unique(['kind', 'name']);
        });

        Schema::create('ledger_entries', function (Blueprint $table) {
            $table->id();
            $table->string('kind', 10); // income | expense
            $table->string('title', 120);
            $table->foreignId('ledger_category_id')->constrained()->restrictOnDelete();
            $table->decimal('amount', 10, 2);
            $table->string('payment_type', 10); // cash | online | split
            $table->decimal('cash_amount', 10, 2);
            $table->decimal('online_amount', 10, 2);
            $table->date('entry_date');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['kind', 'entry_date']);
        });

        $defaults = [
            'income' => ['Tournament Income', 'Merchandise Sales', 'Sponsorship', 'Equipment Rental', 'Events & Bookings', 'Other Income'],
            'expense' => ['Shop Rent', 'Electricity Bill', 'Internet/Broadband', 'Equipment & Hardware', 'Game CDs / Inventory',
                'Stock Purchase', 'Salaries & Staff', 'Maintenance & Repairs', 'Marketing & Ads', 'Taxes & Fees', 'Other'],
        ];
        $now = now();
        foreach ($defaults as $kind => $names) {
            foreach ($names as $name) {
                DB::table('ledger_categories')->insert(['kind' => $kind, 'name' => $name, 'is_default' => true, 'created_at' => $now, 'updated_at' => $now]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('ledger_entries');
        Schema::dropIfExists('ledger_categories');
    }
};
