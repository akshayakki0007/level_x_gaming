<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Reports read by date: System Usage filters game_sessions on started_at, Expenses filters ledger_entries on
     * entry_date alone. That replaces the (kind, entry_date) index, which no query uses (kind is filtered in PHP).
     */
    public function up(): void
    {
        Schema::table('game_sessions', fn (Blueprint $t) => $t->index('started_at'));
        Schema::table('ledger_entries', function (Blueprint $t) {
            $t->index('entry_date');
            $t->dropIndex(['kind', 'entry_date']);
        });
    }

    public function down(): void
    {
        Schema::table('game_sessions', fn (Blueprint $t) => $t->dropIndex(['started_at']));
        Schema::table('ledger_entries', function (Blueprint $t) {
            $t->index(['kind', 'entry_date']);
            $t->dropIndex(['entry_date']);
        });
    }
};
