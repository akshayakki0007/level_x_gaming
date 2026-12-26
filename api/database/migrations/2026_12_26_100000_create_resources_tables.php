<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Rate Card resources: the kinds of gaming station (game types) and one row per physical machine (resources), in the order the owner arranges them.
     */
    public function up(): void
    {
        Schema::create('game_types', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('slug', 50)->unique();
            $table->string('short_label', 20);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('resources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_type_id')->constrained()->cascadeOnDelete();
            $table->string('name', 50)->unique();
            $table->enum('status', ['idle', 'busy', 'offline'])->default('idle');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
            $table->index('sort_order');
        });

        $now = now();
        DB::table('game_types')->insert([
            ['name' => 'PlayStation (PS4)', 'slug' => 'ps4', 'short_label' => 'PS4', 'sort_order' => 1, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'PlayStation (PS5)', 'slug' => 'ps5', 'short_label' => 'PS5', 'sort_order' => 2, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'Steering Wheel', 'slug' => 'steering-wheel', 'short_label' => 'Wheel', 'sort_order' => 3, 'created_at' => $now, 'updated_at' => $now],
            ['name' => 'PC/System Game', 'slug' => 'pc', 'short_label' => 'PC', 'sort_order' => 4, 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('resources');
        Schema::dropIfExists('game_types');
    }
};
