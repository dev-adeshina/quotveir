<?php

use App\Http\Controllers\Auth\AuthenticatedSessionController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

// UI prototype routes. These render mock React screens only; no backend
// business behavior or persistence exists.
Route::middleware('guest')->group(function () {
    Route::inertia('/login', 'prototype/identity')->name('login');
    Route::post('/login', [AuthenticatedSessionController::class, 'store'])
        ->middleware('throttle:login')
        ->name('login.store');
});

Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth')
    ->name('logout');

Route::inertia('/register', 'prototype/identity')->name('register');
Route::inertia('/email/verification-notice', 'prototype/identity')
    ->name('verification.notice');
Route::inertia('/email/verification-result', 'prototype/identity')
    ->name('verification.result');
Route::inertia('/password/forgot', 'prototype/identity')
    ->name('password.request');
Route::inertia('/password/recovery-result', 'prototype/identity')
    ->name('password.recovery-result');
Route::inertia('/dashboard/start', 'prototype/identity')
    ->name('dashboard.start');
Route::inertia('/dashboard/profiles', 'prototype/identity')
    ->name('dashboard.profiles');
Route::inertia('/provider/dashboard/business-profile', 'prototype/identity')
    ->name('provider.dashboard.business-profile');

Route::inertia('/client/dashboard', 'client/dashboard')->name('client.dashboard');
Route::inertia('/client/requests', 'workspace', ['pageKey' => 'client-requests'])
    ->name('client.requests');
Route::inertia('/client/quotations', 'workspace', ['pageKey' => 'client-quotations'])
    ->name('client.quotations');
Route::inertia('/client/invoices', 'workspace', ['pageKey' => 'client-invoices'])
    ->name('client.invoices');
Route::inertia('/client/projects', 'workspace', ['pageKey' => 'client-projects'])
    ->name('client.projects');
Route::inertia('/client/chat', 'workspace', ['pageKey' => 'client-chat'])
    ->name('client.chat');
Route::inertia('/client/notifications', 'workspace', ['pageKey' => 'client-notifications'])
    ->name('client.notifications');

Route::inertia('/provider/dashboard', 'provider/dashboard')
    ->name('provider.dashboard');
Route::inertia('/provider/requests', 'workspace', ['pageKey' => 'provider-requests'])
    ->name('provider.requests');
Route::inertia('/provider/quotations', 'workspace', ['pageKey' => 'provider-quotations'])
    ->name('provider.quotations');
Route::inertia('/provider/invoices', 'workspace', ['pageKey' => 'provider-invoices'])
    ->name('provider.invoices');
Route::inertia('/provider/projects', 'workspace', ['pageKey' => 'provider-projects'])
    ->name('provider.projects');
Route::inertia('/provider/chat', 'workspace', ['pageKey' => 'provider-chat'])
    ->name('provider.chat');
Route::inertia('/provider/notifications', 'workspace', ['pageKey' => 'provider-notifications'])
    ->name('provider.notifications');
