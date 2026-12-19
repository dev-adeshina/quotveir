<?php

use App\Domain\ServiceRequests\CreateServiceRequest;
use App\Domain\ServiceRequests\ServiceRequest;
use App\Exceptions\TransactionalMailException;
use App\Mail\TransactionalEmail;
use App\Mail\TransactionalMailer;
use App\Models\ClientProfile;
use App\Models\ProviderProfile;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;

function unit19ClientUser(): User
{
    $user = User::factory()->create([
        'name' => 'Harbor Client',
        'email' => 'client@example.test',
        'active_role' => User::ROLE_CLIENT,
    ]);
    ClientProfile::factory()->for($user)->create(['name' => 'Harbor Client']);

    return $user->fresh();
}

function unit19ProviderUser(string $email = 'provider@example.test'): User
{
    $user = User::factory()->create([
        'name' => 'Avery Provider',
        'email' => $email,
        'active_role' => User::ROLE_PROVIDER,
    ]);
    ProviderProfile::factory()->for($user)->create([
        'business_name' => 'Avery Studio',
    ]);

    return $user->fresh();
}

/**
 * @return array<string, string>
 */
function unit19ValidPayload(): array
{
    return [
        'provider_email' => 'provider@example.test',
        'title' => 'Brand identity refresh',
        'requested_document' => 'quotation',
        'description' => 'Create a new visual identity for the product launch.',
    ];
}

test('a client creates a persisted request and the intended provider receives an invitation email', function () {
    Mail::fake();
    $client = unit19ClientUser();
    $provider = unit19ProviderUser();
    $otherClientProfile = ClientProfile::factory()->create();

    $response = $this->actingAs($client)->post(
        route('client.requests.store'),
        [
            ...unit19ValidPayload(),
            'provider_email' => '  PROVIDER@EXAMPLE.TEST  ',
            'title' => '  Brand identity refresh  ',
            'description' => '  Create a new visual identity for the product launch.  ',
            'client_profile_id' => $otherClientProfile->getKey(),
        ],
    );

    $serviceRequest = ServiceRequest::query()->sole();

    expect($serviceRequest->client_profile_id)->toBe($client->clientProfile->getKey())
        ->and($serviceRequest->provider_email)->toBe('provider@example.test')
        ->and($serviceRequest->title)->toBe('Brand identity refresh')
        ->and($serviceRequest->requested_document)->toBe(ServiceRequest::DOCUMENT_QUOTATION)
        ->and($serviceRequest->description)->toBe('Create a new visual identity for the product launch.')
        ->and($serviceRequest->invited_at)->not->toBeNull()
        ->and(ServiceRequest::query()->count())->toBe(1);

    $response
        ->assertRedirect(route('client.requests', ['request' => $serviceRequest->getKey()]))
        ->assertSessionHas('status', 'service-request-created');

    Mail::assertSent(TransactionalEmail::class, function (TransactionalEmail $mail) use ($provider, $serviceRequest): bool {
        return $mail->hasTo($provider->email)
            && str_contains($mail->mailSubject, 'quotation')
            && str_contains($mail->mailBody, $serviceRequest->title)
            && str_contains($mail->mailBody, route('provider.requests', ['request' => $serviceRequest->getKey()]));
    });
});

test('a created request is visible only in the owning client and intended provider workspaces', function () {
    $client = unit19ClientUser();
    $provider = unit19ProviderUser();
    $otherClient = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    $otherClientProfile = ClientProfile::factory()->for($otherClient)->create();

    $owned = ServiceRequest::factory()->create([
        'client_profile_id' => $client->clientProfile->getKey(),
        'provider_email' => $provider->email,
        'title' => 'Website redesign',
    ]);
    ServiceRequest::factory()->create([
        'client_profile_id' => $otherClientProfile->getKey(),
        'provider_email' => $provider->email,
        'title' => 'Not your request',
    ]);
    ServiceRequest::factory()->create([
        'client_profile_id' => $client->clientProfile->getKey(),
        'provider_email' => 'unrelated@example.test',
        'title' => 'Other provider request',
    ]);

    $this->actingAs($client)
        ->get(route('client.requests'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('workspace')
            ->where('pageKey', 'client-requests')
            ->where('view', 'list')
            ->where('requests', function ($requests) use ($owned): bool {
                return count($requests) === 2
                    && collect($requests)->contains(fn (array $request): bool => $request['id'] === $owned->getKey()
                        && $request['title'] === 'Website redesign'
                        && $request['client'] === 'Harbor Client'
                        && $request['requestedDocument'] === 'Quotation'
                        && $request['reference'] === 'SR-'.$owned->getKey());
            }));

    $this->actingAs($client)
        ->get(route('client.requests', ['request' => $owned->getKey()]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('view', 'detail')
            ->where('serviceRequest.id', $owned->getKey())
            ->where('serviceRequest.providerEmail', 'provider@example.test'));

    $this->actingAs($provider)
        ->get(route('provider.requests'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('workspace')
            ->where('pageKey', 'provider-requests')
            ->where('requests', function ($requests) use ($owned): bool {
                return count($requests) === 2
                    && collect($requests)->contains(fn (array $request): bool => $request['id'] === $owned->getKey()
                        && $request['client'] === 'Harbor Client');
            }));

    $this->actingAs($provider)
        ->get(route('provider.requests', ['request' => $owned->getKey()]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('view', 'detail')
            ->where('serviceRequest.id', $owned->getKey()));

    $this->actingAs($provider)
        ->get(route('provider.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('provider/dashboard')
            ->where('requests', fn ($requests): bool => collect($requests)->contains(
                fn (array $request): bool => $request['id'] === $owned->getKey(),
            )));
});

test('invalid request input is rejected without persistence or an invitation email', function (array $overrides, string $errorField) {
    Mail::fake();
    $client = unit19ClientUser();

    $this->actingAs($client)
        ->from(route('client.requests', ['view' => 'create']))
        ->post(route('client.requests.store'), [
            ...unit19ValidPayload(),
            ...$overrides,
        ])
        ->assertRedirect(route('client.requests', ['view' => 'create']))
        ->assertSessionHasErrors([$errorField]);

    expect(ServiceRequest::query()->count())->toBe(0);
    Mail::assertNothingSent();
})->with([
    'missing provider email' => [['provider_email' => ''], 'provider_email'],
    'invalid provider email' => [['provider_email' => 'not-an-email'], 'provider_email'],
    'overlong provider email' => [['provider_email' => str_repeat('a', 250).'@example.test'], 'provider_email'],
    'missing title' => [['title' => ''], 'title'],
    'overlong title' => [['title' => str_repeat('a', 256)], 'title'],
    'invalid document' => [['requested_document' => 'estimate'], 'requested_document'],
    'missing description' => [['description' => ''], 'description'],
    'overlong description' => [['description' => str_repeat('a', 5001)], 'description'],
    'control characters' => [['title' => "Brand\nidentity"], 'title'],
]);

test('repeated identical submissions are idempotent within the invitation window', function () {
    Mail::fake();
    $client = unit19ClientUser();
    unit19ProviderUser();

    $this->travelTo('2026-12-19 12:00:00');
    $this->actingAs($client)->post(route('client.requests.store'), unit19ValidPayload())
        ->assertRedirect(route('client.requests', ['request' => 1]));

    $this->actingAs($client)->post(route('client.requests.store'), unit19ValidPayload())
        ->assertRedirect(route('client.requests', ['request' => 1]));

    expect(ServiceRequest::query()->count())->toBe(1);
    Mail::assertSentCount(1);

    $this->actingAs($client)->post(route('client.requests.store'), [
        ...unit19ValidPayload(),
        'requested_document' => 'invoice',
    ])->assertRedirect(route('client.requests', ['request' => 2]));

    expect(ServiceRequest::query()->count())->toBe(2);
    Mail::assertSentCount(2);

    $this->travelTo('2026-12-19 13:00:00');
    $this->actingAs($client)->post(route('client.requests.store'), unit19ValidPayload())
        ->assertRedirect(route('client.requests', ['request' => 1]));

    expect(ServiceRequest::query()->count())->toBe(2);
    Mail::assertSentCount(2);

    $this->travelTo('2026-12-19 13:01:00');
    $this->actingAs($client)->post(route('client.requests.store'), unit19ValidPayload())
        ->assertRedirect(route('client.requests', ['request' => 3]));

    expect(ServiceRequest::query()->count())->toBe(3);
    Mail::assertSentCount(3);
    expect(CreateServiceRequest::IDEMPOTENCY_WINDOW_MINUTES)->toBe(60);
});

test('the invitation timestamp is persisted and serialized at the exact boundary', function () {
    $client = unit19ClientUser();
    unit19ProviderUser();

    $this->travelTo('2026-12-19 09:00:00');
    $this->actingAs($client)->post(route('client.requests.store'), unit19ValidPayload());

    $serviceRequest = ServiceRequest::query()->sole();

    expect($serviceRequest->invited_at->toIso8601String())
        ->toBe(now()->toIso8601String());

    $this->actingAs($client)
        ->get(route('client.requests', ['request' => $serviceRequest->getKey()]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('serviceRequest.invitedAt', $serviceRequest->invited_at->toIso8601String()));
});

test('email delivery failure does not undo the persisted request', function () {
    $client = unit19ClientUser();
    unit19ProviderUser();

    $mailer = $this->mock(TransactionalMailer::class);
    $mailer->shouldReceive('send')->once()->andThrow(new TransactionalMailException('Provider unavailable.'));

    $this->actingAs($client)
        ->post(route('client.requests.store'), unit19ValidPayload())
        ->assertRedirect(route('client.requests', ['request' => 1]))
        ->assertSessionHas('status', 'service-request-created');

    expect(ServiceRequest::query()->sole()->title)->toBe('Brand identity refresh');
});

test('the invitation slice has no approval state and no unrequested provider marketplace', function () {
    $approvalColumns = ['status', 'state', 'approval_state', 'approved_at', 'rejected_at'];

    foreach ($approvalColumns as $column) {
        expect(Schema::hasColumn('service_requests', $column))->toBeFalse();
    }

    expect(Schema::hasTable('providers'))->toBeFalse()
        ->and(Route::has('providers.index'))->toBeFalse()
        ->and(Route::has('requests.approve'))->toBeFalse()
        ->and(Route::has('requests.reject'))->toBeFalse()
        ->and(Route::has('client.requests.approve'))->toBeFalse();
});
