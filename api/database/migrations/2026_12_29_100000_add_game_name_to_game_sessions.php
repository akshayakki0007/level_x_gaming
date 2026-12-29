<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** The game being played, typed on the dashboard (free text, suggested from Game List); printed on the bill. */
    public function up(): void
    {
        Schema::table('game_sessions', fn (Blueprint $t) => $t->string('game_name', 100)->nullable()->after('note'));
    }

    public function down(): void
    {
        Schema::table('game_sessions', fn (Blueprint $t) => $t->dropColumn('game_name'));
    }
};
