<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Billing: finished sessions wait on the Dashboard until they are put on an invoice and paid.
     * A session keeps its cost split (play / accessories) so a discount can apply to either.
     */
    public function up(): void
    {
        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->string('number', 30)->unique(); // INV-20261226-0001
            $table->foreignId('customer_id')->nullable()->constrained()->nullOnDelete();
            $table->string('customer_name', 100)->nullable();
            $table->string('customer_phone', 10)->nullable();
            $table->json('items'); // what was printed: stations, times and lines
            $table->decimal('gaming_total', 10, 2);
            $table->decimal('accessories_total', 10, 2);
            $table->decimal('subtotal', 10, 2);
            $table->enum('adjustment_type', ['flat', 'percent'])->default('flat');
            $table->decimal('adjustment_value', 10, 2)->default(0);
            $table->boolean('adjust_accessories')->default(true);
            $table->decimal('adjustment', 10, 2)->default(0); // − discount / + increase, in ₹
            $table->decimal('total', 10, 2);
            $table->enum('payment_mode', ['cash', 'upi', 'card']);
            $table->timestamp('paid_at');
            $table->timestamps();
            $table->index('paid_at');
        });

        Schema::table('game_sessions', function (Blueprint $table) {
            $table->foreignId('invoice_id')->nullable()->after('customer_id')->constrained()->nullOnDelete();
            $table->unsignedInteger('intervals')->nullable()->after('played_seconds');
            $table->decimal('play_amount', 10, 2)->nullable()->after('intervals');
            $table->decimal('accessories_amount', 10, 2)->nullable()->after('play_amount');
        });
    }

    public function down(): void
    {
        Schema::table('game_sessions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('invoice_id');
            $table->dropColumn(['intervals', 'play_amount', 'accessories_amount']);
        });
        Schema::dropIfExists('invoices');
    }
};
