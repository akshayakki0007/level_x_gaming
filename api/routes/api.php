<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\GameTypeController;
use Illuminate\Support\Facades\Route;

// All routes here are served under /api.

Route::get('/health', fn () => ['ok' => true, 'app' => config('app.name')]);

Route::prefix('admin')->group(function () {
    // 5 login attempts per minute per IP.
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);

        // Rate Card
        Route::get('/game-types', [GameTypeController::class, 'index']);
        Route::patch('/game-types/{gameType}/active', [GameTypeController::class, 'setActive']);
        Route::put('/game-types/{gameType}', [GameTypeController::class, 'update']);
    });
});
