<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Customers (one per 10-digit mobile number), shop settings such as the default credit limit,
     * and the customer details typed on a station card during a session.
     */
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('phone', 10)->unique();
            $table->decimal('credit_limit', 10, 2)->nullable(); // null = use the shop default
            $table->timestamps();
        });

        Schema::create('settings', function (Blueprint $table) {
            $table->string('key', 50)->primary();
            $table->text('value')->nullable();
            $table->timestamps();
        });

        Schema::table('game_sessions', function (Blueprint $table) {
            $table->foreignId('customer_id')->nullable()->after('game_type_id')->constrained()->nullOnDelete();
            $table->string('customer_name', 100)->nullable()->after('customer_id');
            $table->string('customer_phone', 10)->nullable()->after('customer_name');
            $table->string('note', 500)->nullable()->after('customer_phone');
            $table->unsignedInteger('played_seconds')->nullable()->after('ended_at'); // set when the session is done
        });
    }

    public function down(): void
    {
        Schema::table('game_sessions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('customer_id');
            $table->dropColumn(['customer_name', 'customer_phone', 'note', 'played_seconds']);
        });
        Schema::dropIfExists('settings');
        Schema::dropIfExists('customers');
    }
};
