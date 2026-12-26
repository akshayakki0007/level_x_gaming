<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\RateCardController;
use App\Http\Controllers\Admin\ResourceController;
use Illuminate\Support\Facades\Route;

// All routes here are served under /api.

Route::get('/health', fn () => ['ok' => true, 'app' => config('app.name')]);

Route::prefix('admin')->group(function () {
    // 5 login attempts per minute per IP.
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);

        // Manage Resources: the stations (machines) in the cafe.
        Route::get('/resources', [ResourceController::class, 'index']);
        Route::post('/resources', [ResourceController::class, 'store']);
        Route::put('/resources/order', [ResourceController::class, 'reorder']);
        Route::post('/resources/bulk-delete', [ResourceController::class, 'bulkDestroy']);
        Route::put('/resources/{resource}', [ResourceController::class, 'update']);
        Route::delete('/resources/{resource}', [ResourceController::class, 'destroy']);

        // Rate Card: fixed prices per game type (only types that have stations).
        Route::get('/rate-card', [RateCardController::class, 'index']);
        Route::put('/rate-card/{gameType}', [RateCardController::class, 'update']);
        Route::delete('/rate-card/{gameType}/prices', [RateCardController::class, 'clearPrices']);
    });
});
