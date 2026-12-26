<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\BillingController;
use App\Http\Controllers\Admin\CustomerController;
use App\Http\Controllers\Admin\RateCardController;
use App\Http\Controllers\Admin\ResourceController;
use App\Http\Controllers\Admin\StationController;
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

        // Dashboard: stations and their play sessions.
        Route::get('/stations', [StationController::class, 'index']);
        Route::post('/stations/{resource}/sessions', [StationController::class, 'start']);
        Route::patch('/sessions/{session}', [StationController::class, 'update']);
        Route::post('/sessions/{session}/pause', [StationController::class, 'pause']);
        Route::post('/sessions/{session}/resume', [StationController::class, 'resume']);
        Route::post('/sessions/{session}/finish', [StationController::class, 'finish']);
        Route::delete('/sessions/{session}', [StationController::class, 'destroy']);

        // Dashboard Billing panel and invoices.
        Route::get('/billing', [BillingController::class, 'index']);
        Route::post('/billing/{session}/continue', [BillingController::class, 'continue']);
        Route::patch('/billing/{session}', [BillingController::class, 'update']);
        Route::delete('/billing/{session}', [BillingController::class, 'destroy']);
        Route::post('/invoices/preview', [BillingController::class, 'preview']);
        Route::post('/invoices', [BillingController::class, 'store']);

        // Customer Details.
        Route::get('/customers', [CustomerController::class, 'index']);
        Route::post('/customers', [CustomerController::class, 'store']);
        Route::put('/customers/default-credit', [CustomerController::class, 'setDefaultCredit']);
        Route::put('/customers/{customer}', [CustomerController::class, 'update']);
        Route::delete('/customers/{customer}', [CustomerController::class, 'destroy']);
        Route::get('/customers/{customer}/sessions', [CustomerController::class, 'sessions']);
    });
});
