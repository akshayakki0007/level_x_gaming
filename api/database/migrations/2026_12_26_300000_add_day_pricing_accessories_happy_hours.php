<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Rate Card tabs: Day Pricing (a price per day of the week), Accessories and Happy Hours.
     * Days are 1 = Monday … 7 = Sunday.
     */
    public function up(): void
    {
        // Day Pricing: existing prices become Monday's, then are copied to every other day.
        Schema::table('game_type_rates', function (Blueprint $table) {
            $table->unsignedTinyInteger('day')->default(1)->after('game_type_id');
        });
        Schema::table('game_type_rates', function (Blueprint $table) {
            // Add the new unique key first: MySQL needs an index starting with game_type_id for the foreign key.
            $table->unique(['game_type_id', 'day', 'players']);
        });
        Schema::table('game_type_rates', function (Blueprint $table) {
            $table->dropUnique(['game_type_id', 'players']);
        });
        $now = now();
        foreach (DB::table('game_type_rates')->where('day', 1)->get() as $rate) {
            foreach (range(2, 7) as $day) {
                DB::table('game_type_rates')->insert([
                    'game_type_id' => $rate->game_type_id, 'day' => $day, 'players' => $rate->players,
                    'price' => $rate->price, 'created_at' => $now, 'updated_at' => $now,
                ]);
            }
        }

        Schema::create('game_type_accessories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_type_id')->constrained()->cascadeOnDelete();
            $table->string('name', 100);
            $table->enum('billing', ['fixed', 'per_interval'])->default('fixed');
            $table->decimal('price', 10, 2);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('game_type_happy_hours', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_type_id')->unique()->constrained()->cascadeOnDelete();
            $table->boolean('is_enabled')->default(false);
            $table->time('starts_at')->default('10:00:00');
            $table->time('ends_at')->default('16:00:00');
            $table->json('days'); // e.g. [1,2,3]
            $table->timestamps();
        });

        Schema::create('game_type_happy_hour_rates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_type_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('day');
            $table->unsignedTinyInteger('players');
            $table->decimal('price', 10, 2);
            $table->timestamps();
            $table->unique(['game_type_id', 'day', 'players']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_type_happy_hour_rates');
        Schema::dropIfExists('game_type_happy_hours');
        Schema::dropIfExists('game_type_accessories');

        DB::table('game_type_rates')->where('day', '<>', 1)->delete();
        Schema::table('game_type_rates', function (Blueprint $table) {
            $table->unique(['game_type_id', 'players']);
        });
        Schema::table('game_type_rates', function (Blueprint $table) {
            $table->dropUnique(['game_type_id', 'day', 'players']);
        });
        Schema::table('game_type_rates', function (Blueprint $table) {
            $table->dropColumn('day');
        });
    }
};
