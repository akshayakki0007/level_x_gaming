<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Rate Card (fixed pricing): each game type has a billing interval and one price per player count for that interval.
     */
    public function up(): void
    {
        Schema::table('game_types', function (Blueprint $table) {
            $table->unsignedSmallInteger('billing_interval_min')->default(60)->after('short_label');
            $table->unsignedTinyInteger('max_players')->default(1)->after('billing_interval_min');
        });

        Schema::create('game_type_rates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_type_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('players');
            $table->decimal('price', 10, 2);
            $table->timestamps();
            $table->unique(['game_type_id', 'players']);
        });

        // Start from the website's current prices (src/models/pricing.js), per 60 minutes.
        $seed = ['ps5' => [150, 250, 400, 500], 'ps4' => [100, 200, 350, 450], 'steering-wheel' => [120], 'pc' => []];
        $now = now();
        foreach ($seed as $slug => $prices) {
            $id = DB::table('game_types')->where('slug', $slug)->value('id');
            if (! $id) {
                continue;
            }
            DB::table('game_types')->where('id', $id)->update(['max_players' => max(1, count($prices))]);
            foreach ($prices as $i => $price) {
                DB::table('game_type_rates')->insert([
                    'game_type_id' => $id, 'players' => $i + 1, 'price' => $price, 'created_at' => $now, 'updated_at' => $now,
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('game_type_rates');
        Schema::table('game_types', function (Blueprint $table) {
            $table->dropColumn(['billing_interval_min', 'max_players']);
        });
    }
};
