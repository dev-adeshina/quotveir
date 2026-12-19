<?php

use App\Domain\ServiceRequests\ServiceRequest;
use App\Models\ClientProfile;
use App\Models\ProviderProfile;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Inertia\Testing\AssertableInertia as Assert;

function unit19AuthClient(): User
{
    $user = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    ClientProfile::factory()->for($user)->create(['name' => 'Owning Client']);

    return $user->fresh();
}

function unit19AuthProvider(string $email = 'provider@example.test'): User
{
    $user = User::factory()->create([
        'email' => $email,
        'active_role' => User::ROLE_PROVIDER,
    ]);
    ProviderProfile::factory()->for($user)->create();

    return $user->fresh();
}

test('guests, unverified accounts, and wrong active roles cannot open service requests', function () {
    $client = unit19AuthClient();
    $provider = unit19AuthProvider();
    $unverified = User::factory()->unverified()->create([
        'active_role' => User::ROLE_CLIENT,
    ]);
    ClientProfile::factory()->for($unverified)->create();

    $this->get(route('client.requests'))->assertRedirect(route('login'));
    $this->get(route('provider.requests'))->assertRedirect(route('login'));
    $this->post(route('client.requests.store'))->assertRedirect(route('login'));

    $this->actingAs($unverified)
        ->get(route('client.requests'))
        ->assertRedirect(route('verification.notice'));

    $this->actingAs($provider)->get(route('client.requests'))->assertForbidden();
    $this->actingAs($client)->get(route('provider.requests'))->assertForbidden();
    $this->actingAs($provider)
        ->post(route('client.requests.store'), [
            'provider_email' => 'another@example.test',
            'title' => 'Unauthorized request',
            'requested_document' => 'quotation',
            'description' => 'This must not be created.',
        ])
        ->assertForbidden();

    expect(ServiceRequest::query()->count())->toBe(0);
});

test('accounts without the required profile cannot create or view requests', function () {
    $providerEmail = 'provider@example.test';
    $clientWithoutProfile = User::factory()->create([
        'active_role' => User::ROLE_CLIENT,
    ]);
    $claimant = User::factory()->create(['email' => $providerEmail]);
    $request = ServiceRequest::factory()->forProviderEmail($providerEmail)->create();

    $this->actingAs($clientWithoutProfile)
        ->post(route('client.requests.store'), [
            'provider_email' => $providerEmail,
            'title' => 'No client profile',
            'requested_document' => 'quotation',
            'description' => 'Authorization must fail.',
        ])
        ->assertForbidden();

    $this->actingAs($claimant)
        ->get(route('provider.requests', ['request' => $request->getKey()]))
        ->assertForbidden();

    expect(ServiceRequest::query()->count())->toBe(1);
});

test('unrelated clients and providers are denied access to another account request', function () {
    $owner = unit19AuthClient();
    $otherClient = unit19AuthClient();
    $intendedProvider = unit19AuthProvider('intended@example.test');
    $unrelatedProvider = unit19AuthProvider('unrelated@example.test');

    $request = ServiceRequest::factory()
        ->forProviderEmail($intendedProvider->email)
        ->create([
            'client_profile_id' => $owner->clientProfile->getKey(),
            'title' => 'Private request',
        ]);

    $this->actingAs($otherClient)
        ->get(route('client.requests', ['request' => $request->getKey()]))
        ->assertForbidden();

    $this->actingAs($otherClient)
        ->get(route('client.requests'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('requests', []));

    $this->actingAs($unrelatedProvider)
        ->get(route('provider.requests', ['request' => $request->getKey()]))
        ->assertForbidden();

    $this->actingAs($unrelatedProvider)
        ->get(route('provider.requests'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('requests', []));

    expect(Gate::forUser($otherClient)->allows('view', $request))->toBeFalse()
        ->and(Gate::forUser($unrelatedProvider)->allows('viewAsProvider', $request))->toBeFalse()
        ->and(Gate::forUser($intendedProvider)->allows('viewAsProvider', $request))->toBeTrue()
        ->and(Gate::forUser($owner)->allows('viewAsClient', $request))->toBeTrue();
});

test('provider email matching is case insensitive and still requires a provider profile', function () {
    $client = unit19AuthClient();
    $provider = unit19AuthProvider('Provider@Example.Test');

    $request = ServiceRequest::factory()
        ->forProviderEmail('PROVIDER@example.test')
        ->create(['client_profile_id' => $client->clientProfile->getKey()]);

    $this->actingAs($provider)
        ->get(route('provider.requests', ['request' => $request->getKey()]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('serviceRequest.id', $request->getKey()));
});

test('requests are read-only and expose no approval actions', function () {
    $client = unit19AuthClient();
    $provider = unit19AuthProvider();
    $request = ServiceRequest::factory()
        ->forProviderEmail($provider->email)
        ->create(['client_profile_id' => $client->clientProfile->getKey()]);

    expect(Gate::forUser($client)->allows('update', $request))->toBeFalse()
        ->and(Gate::forUser($client)->allows('delete', $request))->toBeFalse()
        ->and(Gate::forUser($provider)->allows('update', $request))->toBeFalse()
        ->and(Gate::forUser($provider)->allows('delete', $request))->toBeFalse();

    $this->actingAs($provider)
        ->get(route('provider.requests', ['request' => $request->getKey()]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('serviceRequest', fn ($data): bool => ! collect($data)->has('status')
                && ! collect($data)->has('approval')));
});

test('unknown request identifiers are rejected rather than listing another account request', function () {
    $provider = unit19AuthProvider();

    $this->actingAs($provider)
        ->get(route('provider.requests', ['request' => 999]))
        ->assertNotFound();
});
