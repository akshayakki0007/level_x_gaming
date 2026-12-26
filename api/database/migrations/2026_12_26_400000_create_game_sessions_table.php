<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Play sessions on a station, started from the dashboard.
     * The price per interval is fixed when the session starts (day of week, happy hours) so the cost never jumps mid-game.
     */
    public function up(): void
    {
        Schema::create('game_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('resource_id')->constrained()->cascadeOnDelete();
            $table->foreignId('game_type_id')->constrained()->cascadeOnDelete();
            $table->enum('status', ['running', 'paused', 'done'])->default('running');
            $table->unsignedTinyInteger('players')->default(1);
            $table->unsignedSmallInteger('interval_min');
            $table->decimal('rate', 10, 2)->nullable(); // price per interval; null = no price set for this player count
            $table->boolean('is_happy_hour')->default(false);
            $table->json('accessories'); // [{id, name, billing, price, qty}]
            $table->timestamp('started_at');
            $table->timestamp('paused_at')->nullable();
            $table->unsignedInteger('paused_seconds')->default(0);
            $table->timestamp('ended_at')->nullable();
            $table->decimal('amount', 10, 2)->nullable(); // set when the session is done
            $table->timestamps();
            $table->index(['resource_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_sessions');
    }
};
