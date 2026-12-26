<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    /**
     * Create (or update) the first admin account from ADMIN_* in .env.
     */
    public function run(): void
    {
        $email = env('ADMIN_EMAIL');
        $password = env('ADMIN_PASSWORD');

        if (! $email || ! $password || $password === 'change-me') {
            throw new RuntimeException('Set ADMIN_EMAIL and ADMIN_PASSWORD in api/.env before seeding.');
        }

        User::updateOrCreate(
            ['email' => $email],
            ['name' => env('ADMIN_NAME', 'Level X Admin'), 'password' => $password],
        );
    }
}
