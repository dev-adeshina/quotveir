<?php

use App\Models\ClientProfile;
use App\Models\ProviderProfile;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('renders the prototype home screen', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('welcome'));
});

test('renders every in-scope client workspace route', function (string $routeName, string $pageKey) {
    $user = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    ClientProfile::factory()->for($user)->create();

    $this->actingAs($user)
        ->get(route($routeName))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('workspace')
            ->where('pageKey', $pageKey));
})->with([
    ['client.requests', 'client-requests'],
    ['client.quotations', 'client-quotations'],
    ['client.invoices', 'client-invoices'],
    ['client.projects', 'client-projects'],
    ['client.chat', 'client-chat'],
    ['client.notifications', 'client-notifications'],
]);

test('renders every in-scope provider workspace route', function (string $routeName, string $pageKey) {
    $user = User::factory()->create(['active_role' => User::ROLE_PROVIDER]);
    ProviderProfile::factory()->for($user)->create();

    $this->actingAs($user)
        ->get(route($routeName))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('workspace')
            ->where('pageKey', $pageKey));
})->with([
    ['provider.requests', 'provider-requests'],
    ['provider.quotations', 'provider-quotations'],
    ['provider.invoices', 'provider-invoices'],
    ['provider.projects', 'provider-projects'],
    ['provider.chat', 'provider-chat'],
    ['provider.notifications', 'provider-notifications'],
]);

test('renders dashboard and public identity screens', function (string $routeName, string $component, ?string $role) {
    $request = $this;

    if ($role !== null) {
        $user = User::factory()->create(['active_role' => $role]);

        if ($role === User::ROLE_CLIENT) {
            ClientProfile::factory()->for($user)->create();
        } else {
            ProviderProfile::factory()->for($user)->create();
        }

        $request = $this->actingAs($user);
    }

    $request->get(route($routeName))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component($component));
})->with([
    ['client.dashboard', 'client/dashboard', User::ROLE_CLIENT],
    ['provider.dashboard', 'provider/dashboard', User::ROLE_PROVIDER],
    ['login', 'prototype/identity', null],
    ['register', 'prototype/identity', null],
]);

test('renders dashboard and profile prototype screens for verified accounts', function (string $routeName, string $component) {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route($routeName))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component($component));
})->with([
    ['dashboard.start', 'prototype/identity'],
    ['dashboard.profiles', 'prototype/identity'],
    ['provider.dashboard.business-profile', 'prototype/identity'],
]);

test('does not expose state-changing prototype endpoints', function () {
    $response = $this->post('/client/quotations');

    expect($response->getStatusCode())->toBe(405);
});

test('does not expose prototype API endpoints', function () {
    $this->get('/api/prototype/state')->assertNotFound();
});
