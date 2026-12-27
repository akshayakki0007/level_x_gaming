<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Shop Setup → Manage Snacks: the snacks and drinks the shop sells, with a sale price and an optional purchase price. */
    public function up(): void
    {
        Schema::create('snacks', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80)->unique();
            $table->decimal('sale_price', 10, 2);
            $table->decimal('purchase_price', 10, 2)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('snacks');
    }
};
