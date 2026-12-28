<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Stop timer: the session pauses once this many minutes have been played (pauses don't count). Null = no limit. */
    public function up(): void
    {
        Schema::table('game_sessions', fn (Blueprint $t) => $t->unsignedSmallInteger('stop_after_min')->nullable()->after('paused_seconds'));
    }

    public function down(): void
    {
        Schema::table('game_sessions', fn (Blueprint $t) => $t->dropColumn('stop_after_min'));
    }
};
