<?php

use App\Http\Controllers\Admin\AuthController;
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

        // Rate Card: stations of each game type.
        Route::get('/resources', [ResourceController::class, 'index']);
        Route::post('/resources', [ResourceController::class, 'store']);
        Route::delete('/resources/{resource}', [ResourceController::class, 'destroy']);
    });
});
