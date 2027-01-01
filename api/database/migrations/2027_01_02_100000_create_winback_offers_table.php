<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Win Back: a WhatsApp offer sent to a customer who stopped coming. When they pay a bill before it expires,
     * the bonus is added to their credits (as a credit adjustment) and the offer is marked as come back.
     */
    public function up(): void
    {
        Schema::create('winback_offers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('bonus_credits');
            $table->unsignedSmallInteger('days_away'); // how long they had been away when messaged
            $table->timestamp('sent_at');
            $table->timestamp('expires_at');
            $table->timestamp('returned_at')->nullable();
            $table->foreignId('invoice_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('credit_adjustment_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
            $table->index(['customer_id', 'expires_at']);
            $table->index('sent_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('winback_offers');
    }
};
