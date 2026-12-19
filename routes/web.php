<?php

use App\Http\Controllers\Account\ActiveRoleController;
use App\Http\Controllers\Account\ClientProfileController;
use App\Http\Controllers\Account\ProviderProfileController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\EmailVerificationNotificationController;
use App\Http\Controllers\Auth\EmailVerificationPromptController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Auth\VerifyEmailController;
use App\Http\Controllers\ServiceRequests\ServiceRequestController;
use App\Http\Middleware\EnsureActiveRole;
use App\Models\User;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware('guest')->group(function () {
    Route::inertia('/login', 'prototype/identity')->name('login');
    Route::post('/login', [AuthenticatedSessionController::class, 'store'])
        ->middleware('throttle:login')
        ->name('login.store');

    Route::inertia('/register', 'prototype/identity')->name('register');
    Route::post('/register', [RegisteredUserController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('register.store');

    Route::inertia('/password/forgot', 'prototype/identity')
        ->name('password.request');
    Route::post('/password/forgot', [PasswordResetLinkController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('password.email');
    Route::get('/password/reset/{token}', [NewPasswordController::class, 'create'])
        ->name('password.reset');
    Route::post('/password/reset', [NewPasswordController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('password.update');
});

Route::middleware('auth')->group(function () {
    Route::get('/email/verification-notice', [EmailVerificationPromptController::class, 'show'])
        ->name('verification.notice');
    Route::get('/email/verify/{id}/{hash}', [VerifyEmailController::class, 'verify'])
        ->middleware(['signed', 'throttle:6,1'])
        ->name('verification.verify');
    Route::post('/email/verification-notification', [EmailVerificationNotificationController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('verification.send');

    Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])
        ->name('logout');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('/dashboard/start', 'prototype/identity')
        ->name('dashboard.start');
    Route::inertia('/dashboard/profiles', 'prototype/identity')
        ->name('dashboard.profiles');
    Route::inertia('/provider/dashboard/business-profile', 'prototype/identity')
        ->name('provider.dashboard.business-profile');

    Route::post('/dashboard/profiles/client', [ClientProfileController::class, 'store'])
        ->name('dashboard.profiles.client.store');
    Route::patch('/dashboard/profiles/client/{clientProfile}', [ClientProfileController::class, 'update'])
        ->name('dashboard.profiles.client.update');
    Route::post('/dashboard/profiles/provider', [ProviderProfileController::class, 'store'])
        ->name('dashboard.profiles.provider.store');
    Route::patch('/dashboard/profiles/provider/{providerProfile}', [ProviderProfileController::class, 'update'])
        ->name('dashboard.profiles.provider.update');
    Route::post('/dashboard/active-role', [ActiveRoleController::class, 'store'])
        ->name('dashboard.active-role.store');
});

Route::middleware(['auth', 'verified', EnsureActiveRole::class.':'.User::ROLE_CLIENT])->group(function () {
    Route::get('/client/dashboard', [ServiceRequestController::class, 'clientDashboard'])
        ->name('client.dashboard');
    Route::get('/client/requests', [ServiceRequestController::class, 'clientIndex'])
        ->name('client.requests');
    Route::post('/client/requests', [ServiceRequestController::class, 'store'])
        ->name('client.requests.store');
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
});

Route::middleware(['auth', 'verified', EnsureActiveRole::class.':'.User::ROLE_PROVIDER])->group(function () {
    Route::get('/provider/dashboard', [ServiceRequestController::class, 'providerDashboard'])
        ->name('provider.dashboard');
    Route::get('/provider/requests', [ServiceRequestController::class, 'providerIndex'])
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
});
