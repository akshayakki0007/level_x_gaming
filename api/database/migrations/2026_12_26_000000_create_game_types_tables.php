<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Rate Card: the kinds of gaming station the shop prices (game types) and their prices.
     * Fixed pricing uses the rates where duration_min = billing_interval_min; custom pricing uses them all.
     */
    public function up(): void
    {
        Schema::create('game_types', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->boolean('is_active')->default(false);
            $table->unsignedSmallInteger('billing_interval_min')->default(60);
            $table->enum('pricing_mode', ['fixed', 'custom'])->default('fixed');
            $table->unsignedTinyInteger('max_players')->default(1);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('game_type_rates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_type_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('duration_min');
            $table->unsignedTinyInteger('players');
            $table->decimal('price', 10, 2);
            $table->timestamps();
            $table->unique(['game_type_id', 'duration_min', 'players']);
        });

        $this->seedGameTypes();
    }

    public function down(): void
    {
        Schema::dropIfExists('game_type_rates');
        Schema::dropIfExists('game_types');
    }

    /** The four game types, with the prices the website shows today (src/models/pricing.js). */
    private function seedGameTypes(): void
    {
        $ps5 = [60 => [150, 250, 400, 500], 180 => [450, 800, 1200, 1500], 300 => [750, 1300, 1800, 2500]];
        // PS4 Zone: every PS5 price minus ₹50 per hour.
        $ps4 = [];
        foreach ($ps5 as $min => $prices) {
            $ps4[$min] = array_map(fn ($p) => $p - 50 * ($min / 60), $prices);
        }

        $types = [
            ['ps4', 'PlayStation (PS4)', true, 'custom', 4, $ps4],
            ['ps5', 'PlayStation (PS5)', true, 'custom', 4, $ps5],
            ['steering-wheel', 'Steering Wheel', true, 'fixed', 1, [60 => [120]]],
            ['pc', 'PC/System Game', false, 'fixed', 1, []],
        ];

        $now = now();
        foreach ($types as $i => [$slug, $name, $active, $mode, $maxPlayers, $table]) {
            $id = DB::table('game_types')->insertGetId([
                'slug' => $slug, 'name' => $name, 'is_active' => $active, 'billing_interval_min' => 60,
                'pricing_mode' => $mode, 'max_players' => $maxPlayers, 'sort_order' => $i + 1,
                'created_at' => $now, 'updated_at' => $now,
            ]);

            $rates = [];
            foreach ($table as $min => $prices) {
                foreach ($prices as $p => $price) {
                    $rates[] = [
                        'game_type_id' => $id, 'duration_min' => $min, 'players' => $p + 1, 'price' => $price,
                        'created_at' => $now, 'updated_at' => $now,
                    ];
                }
            }
            if ($rates) {
                DB::table('game_type_rates')->insert($rates);
            }
        }
    }
};
