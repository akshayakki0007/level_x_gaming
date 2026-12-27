<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Live Session View: each station gets its own secret link code for its QR code (/live/{code}),
     * and a switch to turn that link off.
     */
    public function up(): void
    {
        Schema::table('resources', function (Blueprint $table) {
            $table->string('live_token', 32)->nullable()->unique()->after('sort_order');
            $table->boolean('live_enabled')->default(true)->after('live_token');
        });

        foreach (DB::table('resources')->pluck('id') as $id) {
            DB::table('resources')->where('id', $id)->update(['live_token' => Str::random(16)]);
        }
    }

    public function down(): void
    {
        Schema::table('resources', function (Blueprint $table) {
            $table->dropUnique(['live_token']);
            $table->dropColumn(['live_token', 'live_enabled']);
        });
    }
};
