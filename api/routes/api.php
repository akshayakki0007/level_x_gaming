<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\BillingController;
use App\Http\Controllers\Admin\CustomerController;
use App\Http\Controllers\Admin\GameController;
use App\Http\Controllers\Admin\ExpenseController;
use App\Http\Controllers\Admin\InvoiceController;
use App\Http\Controllers\Admin\LiveViewController;
use App\Http\Controllers\Admin\RateCardController;
use App\Http\Controllers\Admin\ResourceController;
use App\Http\Controllers\Admin\SnackController;
use App\Http\Controllers\Admin\StationController;
use App\Http\Controllers\Admin\UsageReportController;
use App\Http\Controllers\Admin\WinbackController;
use App\Http\Controllers\GameListController;
use App\Http\Controllers\LiveController;
use Illuminate\Support\Facades\Route;

// All routes here are served under /api.

Route::get('/health', fn () => ['ok' => true, 'app' => config('app.name')]);

// Live Session View: public, for customers who scan a station's QR code. The page polls every few seconds.
Route::get('/live/{token}', [LiveController::class, 'show'])->where('token', '[A-Za-z0-9]{8,32}')->middleware('throttle:120,1');

// Website: the game list in "Find your next game". Public.
Route::get('/games', [GameListController::class, 'index'])->middleware('throttle:60,1');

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

        // Shop Setup → Manage Snacks
        Route::get('/snacks', [SnackController::class, 'index']);
        Route::post('/snacks', [SnackController::class, 'store']);
        Route::put('/snacks/{snack}', [SnackController::class, 'update']);
        Route::delete('/snacks/{snack}', [SnackController::class, 'destroy']);

        // Game List (shown on the website)
        Route::get('/games', [GameController::class, 'index']);
        Route::post('/games', [GameController::class, 'store']);
        Route::put('/games/{game}', [GameController::class, 'update']);
        Route::patch('/games/{game}/visibility', [GameController::class, 'visibility']);
        Route::delete('/games/{game}', [GameController::class, 'destroy']);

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
        Route::get('/customers/{customer}/credits', [CustomerController::class, 'credits']);
        Route::post('/customers/{customer}/credits', [CustomerController::class, 'adjustCredits']);

        // Win Back: WhatsApp offers to customers who stopped coming.
        Route::get('/winback', [WinbackController::class, 'index']);
        Route::put('/winback/settings', [WinbackController::class, 'updateSettings']);
        Route::post('/winback/{customer}/offers', [WinbackController::class, 'send']);

        // Live Session View: station QR codes.
        Route::get('/live-view', [LiveViewController::class, 'index']);
        Route::put('/live-view/{resource}', [LiveViewController::class, 'update']);
        Route::post('/live-view/{resource}/regenerate', [LiveViewController::class, 'regenerate']);

        // Reports
        Route::get('/reports/usage', [UsageReportController::class, 'index']);
        Route::get('/reports/revenue', [InvoiceController::class, 'index']);
        Route::post('/invoices/bulk-delete', [InvoiceController::class, 'bulkDestroy']);
        Route::put('/invoices/{invoice}', [InvoiceController::class, 'update']);
        Route::delete('/invoices/{invoice}', [InvoiceController::class, 'destroy']);

        // Reports → Expenses: other income and expenses for a month, beside gaming revenue
        Route::get('/reports/expenses', [ExpenseController::class, 'index']);
        Route::post('/ledger-entries', [ExpenseController::class, 'store']);
        Route::put('/ledger-entries/{entry}', [ExpenseController::class, 'update']);
        Route::delete('/ledger-entries/{entry}', [ExpenseController::class, 'destroy']);
        Route::post('/ledger-categories', [ExpenseController::class, 'storeCategory']);
    });
});
