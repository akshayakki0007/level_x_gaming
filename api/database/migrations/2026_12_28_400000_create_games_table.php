<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Admin → Game List: the games installed per game type, shown in the website's "Find your next game" section.
     * Starts from the list the website had built in (src/models/games.js).
     */
    public function up(): void
    {
        Schema::create('games', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_type_id')->constrained()->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('genre', 60)->nullable();
            $table->boolean('is_visible')->default(true);
            $table->timestamps();
            $table->unique(['game_type_id', 'name']);
        });

        $seed = [
            'ps4' => [
                ['FIFA 23', 'Football'], ['GTA V', 'Open world'], ['Mortal Kombat 11', 'Fighting'], ['Red Dead Redemption 2', 'Open world'],
                ['The Last of Us Part II', 'Action adventure'], ['Uncharted 4', 'Action adventure'], ['God of War (2018)', 'Action adventure'],
                ["Marvel's Spider-Man", 'Action adventure'], ['Tekken 7', 'Fighting'], ['WWE 2K22', 'Wrestling'], ['Need for Speed Heat', 'Racing'],
                ['Crash Bandicoot N. Sane Trilogy', 'Platformer'], ['Minecraft', 'Sandbox'], ['Overcooked! 2', 'Party co-op'],
            ],
            'ps5' => [
                ['EA Sports FC 25', 'Football'], ['WWE 2K25', 'Wrestling'], ['God of War Ragnarök', 'Action adventure'], ['Street Fighter 6', 'Fighting'],
                ['Resident Evil 4', 'Survival horror'], ['Mortal Kombat 11', 'Fighting'], ['GTA V', 'Open world'], ["Marvel's Spider-Man 2", 'Action adventure'],
                ['Tekken 8', 'Fighting'], ['Call of Duty: Black Ops 6', 'Shooter'], ['NBA 2K25', 'Basketball'], ['Ghost of Tsushima', 'Action adventure'],
                ['It Takes Two', 'Co-op adventure'], ['Elden Ring', 'Action RPG'],
            ],
            'steering-wheel' => [
                ['Gran Turismo 7', 'Sim racing'], ['F1 24', 'Formula 1'], ['Assetto Corsa Competizione', 'GT racing'], ['EA Sports WRC', 'Rally'],
                ['DiRT Rally 2.0', 'Rally'], ['Need for Speed Unbound', 'Street racing'], ['The Crew Motorfest', 'Open world racing'],
            ],
        ];
        $now = now();
        foreach ($seed as $slug => $games) {
            $typeId = DB::table('game_types')->where('slug', $slug)->value('id');
            if (! $typeId) {
                continue;
            }
            foreach ($games as [$name, $genre]) {
                DB::table('games')->insert(['game_type_id' => $typeId, 'name' => $name, 'genre' => $genre, 'created_at' => $now, 'updated_at' => $now]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('games');
    }
};
