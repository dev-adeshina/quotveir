<?php

use App\Models\ClientProfile;
use App\Models\ProviderProfile;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;

test('enforces one client profile and one provider business profile per account in the database', function () {
    $user = User::factory()->create();
    $clientProfile = ClientProfile::factory()->for($user)->create();
    $providerProfile = ProviderProfile::factory()->for($user)->create();

    expect($clientProfile->user_id)->toBe($user->id);
    expect($providerProfile->user_id)->toBe($user->id);
    expect($user->clientProfile?->is($clientProfile))->toBeTrue();
    expect($user->providerProfile?->is($providerProfile))->toBeTrue();
    expect(fn () => ClientProfile::factory()->for($user)->create())
        ->toThrow(UniqueConstraintViolationException::class);
    expect(fn () => ProviderProfile::factory()->for($user)->create())
        ->toThrow(UniqueConstraintViolationException::class);

    expect(ClientProfile::query()->count())->toBe(1);
    expect(ProviderProfile::query()->count())->toBe(1);
    expect(Schema::hasTable('teams'))->toBeFalse();
    expect(Schema::hasTable('team_members'))->toBeFalse();
});

test('creates and updates a client profile without creating another account', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('dashboard.profiles'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('prototype/identity')
            ->where('auth.activeRole', null)
            ->where('auth.clientProfile', null)
            ->where('auth.providerProfile', null));

    $this->actingAs($user)
        ->post(route('dashboard.profiles.client.store'), [
            'name' => '  Harbor Client  ',
        ])
        ->assertRedirect(route('dashboard.profiles'))
        ->assertSessionHas('status', 'client-profile-saved');

    $profile = ClientProfile::query()->sole();

    expect($profile->name)->toBe('Harbor Client');
    expect($profile->user_id)->toBe($user->id);
    expect($user->fresh()?->active_role)->toBe(User::ROLE_CLIENT);
    expect(User::query()->count())->toBe(1);

    $this->actingAs($user->fresh())
        ->get(route('dashboard.profiles'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.activeRole', User::ROLE_CLIENT)
            ->where('auth.clientProfile.id', $profile->id)
            ->where('auth.clientProfile.name', 'Harbor Client')
            ->where('auth.providerProfile', null));

    $this->actingAs($user->fresh())
        ->patch(route('dashboard.profiles.client.update', [
            'clientProfile' => $profile,
        ]), [
            'name' => '  Updated Harbor Client  ',
        ])
        ->assertRedirect(route('dashboard.profiles'))
        ->assertSessionHas('status', 'client-profile-saved');

    expect($profile->fresh()?->name)->toBe('Updated Harbor Client');
    expect(ClientProfile::query()->count())->toBe(1);
    expect(User::query()->count())->toBe(1);
});

test('creates and updates exactly one provider business profile per account', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('dashboard.profiles.provider.store'), [
            'business_name' => '  Avery Morgan Studio  ',
        ])
        ->assertRedirect(route('provider.dashboard.business-profile'))
        ->assertSessionHas('status', 'provider-profile-saved');

    $profile = ProviderProfile::query()->sole();

    expect($profile->business_name)->toBe('Avery Morgan Studio');
    expect($profile->user_id)->toBe($user->id);
    expect($user->fresh()?->active_role)->toBe(User::ROLE_PROVIDER);
    expect(User::query()->count())->toBe(1);

    $this->actingAs($user->fresh())
        ->get(route('provider.dashboard.business-profile'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('prototype/identity')
            ->where('auth.activeRole', User::ROLE_PROVIDER)
            ->where('auth.clientProfile', null)
            ->where('auth.providerProfile.id', $profile->id)
            ->where('auth.providerProfile.businessName', 'Avery Morgan Studio'));

    $this->actingAs($user->fresh())
        ->patch(route('dashboard.profiles.provider.update', [
            'providerProfile' => $profile,
        ]), [
            'business_name' => '  Updated Avery Studio  ',
        ])
        ->assertRedirect(route('provider.dashboard.business-profile'))
        ->assertSessionHas('status', 'provider-profile-saved');

    expect($profile->fresh()?->business_name)->toBe('Updated Avery Studio');
    expect(ProviderProfile::query()->count())->toBe(1);
    expect(User::query()->count())->toBe(1);
});

test('keeps an existing active role when adding the other profile type', function () {
    $user = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    ClientProfile::factory()->for($user)->create();

    $this->actingAs($user)
        ->post(route('dashboard.profiles.provider.store'), [
            'business_name' => 'Avery Morgan Studio',
        ])
        ->assertRedirect(route('provider.dashboard.business-profile'));

    expect($user->fresh()?->active_role)->toBe(User::ROLE_CLIENT);
    expect(ClientProfile::query()->count())->toBe(1);
    expect(ProviderProfile::query()->count())->toBe(1);
});

test('ignores extra profile fields and attaches profiles only to the authenticated account', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();

    $this->actingAs($user)
        ->post(route('dashboard.profiles.provider.store'), [
            'business_name' => 'Owned Studio',
            'user_id' => $other->id,
            'active_role' => User::ROLE_CLIENT,
            'team_name' => 'Ignored Team',
        ])
        ->assertRedirect(route('provider.dashboard.business-profile'));

    $profile = ProviderProfile::query()->sole();

    expect($profile->user_id)->toBe($user->id);
    expect($other->providerProfile)->toBeNull();
    expect($user->fresh()?->active_role)->toBe(User::ROLE_PROVIDER);
    expect($user->fresh()?->name)->not->toBe('Ignored Team');
});

test('rejects duplicate profile creation and treats repeated identical updates idempotently', function () {
    $user = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    $clientProfile = ClientProfile::factory()->for($user)->create([
        'name' => 'Existing Client',
    ]);
    $providerProfile = ProviderProfile::factory()->for($user)->create([
        'business_name' => 'Existing Studio',
    ]);

    $this->actingAs($user)
        ->from(route('dashboard.profiles'))
        ->post(route('dashboard.profiles.client.store'), [
            'name' => 'Second Client',
        ])
        ->assertRedirect(route('dashboard.profiles'))
        ->assertSessionHasErrors([
            'name' => 'A client profile already exists for this account.',
        ]);

    $this->actingAs($user)
        ->from(route('provider.dashboard.business-profile'))
        ->post(route('dashboard.profiles.provider.store'), [
            'business_name' => 'Second Studio',
        ])
        ->assertRedirect(route('provider.dashboard.business-profile'))
        ->assertSessionHasErrors([
            'business_name' => 'A provider business profile already exists for this account.',
        ]);

    expect(ClientProfile::query()->count())->toBe(1);
    expect(ProviderProfile::query()->count())->toBe(1);
    expect($clientProfile->fresh()?->name)->toBe('Existing Client');
    expect($providerProfile->fresh()?->business_name)->toBe('Existing Studio');

    foreach ([1, 2] as $attempt) {
        $this->actingAs($user)
            ->patch(route('dashboard.profiles.client.update', [
                'clientProfile' => $clientProfile,
            ]), [
                'name' => 'Existing Client',
            ])
            ->assertRedirect(route('dashboard.profiles'))
            ->assertSessionHas('status', 'client-profile-saved');

        $this->actingAs($user)
            ->patch(route('dashboard.profiles.provider.update', [
                'providerProfile' => $providerProfile,
            ]), [
                'business_name' => 'Existing Studio',
            ])
            ->assertRedirect(route('provider.dashboard.business-profile'))
            ->assertSessionHas('status', 'provider-profile-saved');
    }

    expect(ClientProfile::query()->count())->toBe(1);
    expect(ProviderProfile::query()->count())->toBe(1);
});

test('validates profile names before persisting', function (string $routeName, string $field, array $payload) {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->from(route('dashboard.profiles'))
        ->post(route($routeName), $payload)
        ->assertRedirect(route('dashboard.profiles'))
        ->assertSessionHasErrors($field);

    expect(ClientProfile::query()->count())->toBe(0);
    expect(ProviderProfile::query()->count())->toBe(0);
    expect($user->fresh()?->active_role)->toBeNull();
})->with([
    'client missing name' => [
        'dashboard.profiles.client.store',
        'name',
        [],
    ],
    'client blank name' => [
        'dashboard.profiles.client.store',
        'name',
        ['name' => '   '],
    ],
    'client name too long' => [
        'dashboard.profiles.client.store',
        'name',
        ['name' => str_repeat('a', 256)],
    ],
    'provider missing business name' => [
        'dashboard.profiles.provider.store',
        'business_name',
        [],
    ],
    'provider blank business name' => [
        'dashboard.profiles.provider.store',
        'business_name',
        ['business_name' => '   '],
    ],
    'provider business name too long' => [
        'dashboard.profiles.provider.store',
        'business_name',
        ['business_name' => str_repeat('a', 256)],
    ],
]);

test('rejects invalid profile updates without changing saved profiles', function (
    string $routeName,
    string $field,
    array $payload,
    string $redirectRoute,
) {
    $user = User::factory()->create();
    $clientProfile = ClientProfile::factory()->for($user)->create([
        'name' => 'Original Client',
    ]);
    $providerProfile = ProviderProfile::factory()->for($user)->create([
        'business_name' => 'Original Studio',
    ]);
    $isClientProfile = str_contains($routeName, 'client');
    $profile = $isClientProfile ? $clientProfile : $providerProfile;
    $routeParameter = $isClientProfile ? 'clientProfile' : 'providerProfile';

    $this->actingAs($user)
        ->from(route($redirectRoute))
        ->patch(route($routeName, [$routeParameter => $profile]), $payload)
        ->assertRedirect(route($redirectRoute))
        ->assertSessionHasErrors($field);

    expect($clientProfile->fresh()?->name)->toBe('Original Client');
    expect($providerProfile->fresh()?->business_name)->toBe('Original Studio');
})->with([
    'client blank name' => [
        'dashboard.profiles.client.update',
        'name',
        ['name' => '   '],
        'dashboard.profiles',
    ],
    'provider blank business name' => [
        'dashboard.profiles.provider.update',
        'business_name',
        ['business_name' => '   '],
        'provider.dashboard.business-profile',
    ],
]);

test('accepts profile names at the maximum length boundary', function () {
    $clientUser = User::factory()->create();
    $providerUser = User::factory()->create();
    $maximumName = str_repeat('a', 255);

    $this->actingAs($clientUser)
        ->post(route('dashboard.profiles.client.store'), [
            'name' => "  {$maximumName}  ",
        ])
        ->assertRedirect(route('dashboard.profiles'));

    $this->actingAs($providerUser)
        ->post(route('dashboard.profiles.provider.store'), [
            'business_name' => "  {$maximumName}  ",
        ])
        ->assertRedirect(route('provider.dashboard.business-profile'));

    expect(ClientProfile::query()->sole()->name)->toBe($maximumName);
    expect(ProviderProfile::query()->sole()->business_name)->toBe($maximumName);
});

test('switches active roles without duplicating accounts or profiles', function () {
    $user = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    ClientProfile::factory()->for($user)->create();
    ProviderProfile::factory()->for($user)->create();

    $this->actingAs($user)
        ->post(route('dashboard.active-role.store'), ['role' => User::ROLE_PROVIDER])
        ->assertRedirect(route('provider.dashboard'));

    expect($user->fresh()?->active_role)->toBe(User::ROLE_PROVIDER);
    expect(User::query()->count())->toBe(1);
    expect(ClientProfile::query()->count())->toBe(1);
    expect(ProviderProfile::query()->count())->toBe(1);

    $this->actingAs($user->fresh())
        ->post(route('dashboard.active-role.store'), ['role' => User::ROLE_PROVIDER])
        ->assertRedirect(route('provider.dashboard'));

    expect($user->fresh()?->active_role)->toBe(User::ROLE_PROVIDER);
    expect(User::query()->count())->toBe(1);

    $this->actingAs($user->fresh())
        ->post(route('dashboard.active-role.store'), ['role' => User::ROLE_CLIENT])
        ->assertRedirect(route('client.dashboard'));

    expect($user->fresh()?->active_role)->toBe(User::ROLE_CLIENT);
    expect(ClientProfile::query()->count())->toBe(1);
    expect(ProviderProfile::query()->count())->toBe(1);
});

test('denies switching to a role without a profile and rejects invalid roles', function () {
    $user = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    ClientProfile::factory()->for($user)->create();

    $this->actingAs($user)
        ->post(route('dashboard.active-role.store'), ['role' => User::ROLE_PROVIDER])
        ->assertForbidden();

    expect($user->fresh()?->active_role)->toBe(User::ROLE_CLIENT);

    foreach ([['role' => 'admin'], []] as $payload) {
        $this->actingAs($user)
            ->from(route('dashboard.profiles'))
            ->post(route('dashboard.active-role.store'), $payload)
            ->assertRedirect(route('dashboard.profiles'))
            ->assertSessionHasErrors('role');
    }

    expect($user->fresh()?->active_role)->toBe(User::ROLE_CLIENT);
    expect(ClientProfile::query()->count())->toBe(1);
    expect(ProviderProfile::query()->count())->toBe(0);
});

test('protects profile and role actions from guests and unverified accounts', function () {
    $verified = User::factory()->create();
    $clientProfile = ClientProfile::factory()->for($verified)->create([
        'name' => 'Original Client',
    ]);
    $providerProfile = ProviderProfile::factory()->for($verified)->create([
        'business_name' => 'Original Studio',
    ]);
    $unverified = User::factory()->unverified()->create();

    $requests = [
        ['post', route('dashboard.profiles.client.store'), ['name' => 'Guest Client']],
        ['patch', route('dashboard.profiles.client.update', ['clientProfile' => $clientProfile]), ['name' => 'Guest Client']],
        ['post', route('dashboard.profiles.provider.store'), ['business_name' => 'Guest Studio']],
        ['patch', route('dashboard.profiles.provider.update', ['providerProfile' => $providerProfile]), ['business_name' => 'Guest Studio']],
        ['post', route('dashboard.active-role.store'), ['role' => User::ROLE_CLIENT]],
    ];

    foreach ($requests as [$method, $url, $payload]) {
        $this->{$method}($url, $payload)->assertRedirect(route('login'));
    }

    foreach ($requests as [$method, $url, $payload]) {
        $this->actingAs($unverified)
            ->{$method}($url, $payload)
            ->assertRedirect(route('verification.notice'));
    }

    expect($clientProfile->fresh()?->name)->toBe('Original Client');
    expect($providerProfile->fresh()?->business_name)->toBe('Original Studio');
    expect(ClientProfile::query()->count())->toBe(1);
    expect(ProviderProfile::query()->count())->toBe(1);
    expect($verified->fresh()?->active_role)->toBeNull();
});

test('forbids cross-account client and provider profile access through policies and routes', function () {
    $owner = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    $other = User::factory()->create(['active_role' => User::ROLE_PROVIDER]);
    $clientProfile = ClientProfile::factory()->for($owner)->create([
        'name' => 'Owner Client',
    ]);
    $providerProfile = ProviderProfile::factory()->for($owner)->create([
        'business_name' => 'Owner Studio',
    ]);
    ProviderProfile::factory()->for($other)->create();

    expect(Gate::forUser($owner)->allows('view', $clientProfile))->toBeTrue();
    expect(Gate::forUser($owner)->allows('update', $clientProfile))->toBeTrue();
    expect(Gate::forUser($owner)->allows('view', $providerProfile))->toBeTrue();
    expect(Gate::forUser($owner)->allows('update', $providerProfile))->toBeTrue();
    expect(Gate::forUser($other)->allows('view', $clientProfile))->toBeFalse();
    expect(Gate::forUser($other)->allows('update', $clientProfile))->toBeFalse();
    expect(Gate::forUser($other)->allows('view', $providerProfile))->toBeFalse();
    expect(Gate::forUser($other)->allows('update', $providerProfile))->toBeFalse();

    $this->actingAs($other)
        ->patch(route('dashboard.profiles.client.update', [
            'clientProfile' => $clientProfile,
        ]), [
            'name' => 'Hijacked Client',
        ])
        ->assertForbidden();

    $this->actingAs($other)
        ->patch(route('dashboard.profiles.provider.update', [
            'providerProfile' => $providerProfile,
        ]), [
            'business_name' => 'Hijacked Studio',
        ])
        ->assertForbidden();

    expect($clientProfile->fresh()?->name)->toBe('Owner Client');
    expect($providerProfile->fresh()?->business_name)->toBe('Owner Studio');
    expect($other->fresh()?->active_role)->toBe(User::ROLE_PROVIDER);
});

test('authorizes role-specific workspaces on the server using active role and owned profiles', function () {
    $clientWorkspaceRoutes = [
        'client.dashboard',
        'client.requests',
        'client.quotations',
        'client.invoices',
        'client.projects',
        'client.chat',
        'client.notifications',
    ];
    $providerWorkspaceRoutes = [
        'provider.dashboard',
        'provider.requests',
        'provider.quotations',
        'provider.invoices',
        'provider.projects',
        'provider.chat',
        'provider.notifications',
    ];
    $clientOnly = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    ClientProfile::factory()->for($clientOnly)->create();
    $providerOnly = User::factory()->create(['active_role' => User::ROLE_PROVIDER]);
    ProviderProfile::factory()->for($providerOnly)->create();
    $both = User::factory()->create(['active_role' => User::ROLE_CLIENT]);
    ClientProfile::factory()->for($both)->create();
    ProviderProfile::factory()->for($both)->create();
    $forgedRole = User::factory()->create(['active_role' => User::ROLE_PROVIDER]);
    $unverified = User::factory()->unverified()->create(['active_role' => User::ROLE_CLIENT]);
    ClientProfile::factory()->for($unverified)->create();

    $this->get(route('client.dashboard'))->assertRedirect(route('login'));
    $this->get(route('provider.dashboard'))->assertRedirect(route('login'));

    $this->actingAs($unverified)
        ->get(route('client.dashboard'))
        ->assertRedirect(route('verification.notice'));

    $this->actingAs($clientOnly)->get(route('client.dashboard'))->assertOk();
    foreach ($providerWorkspaceRoutes as $routeName) {
        $this->actingAs($clientOnly)->get(route($routeName))->assertForbidden();
    }

    $this->actingAs($providerOnly)->get(route('provider.dashboard'))->assertOk();
    foreach ($clientWorkspaceRoutes as $routeName) {
        $this->actingAs($providerOnly)->get(route($routeName))->assertForbidden();
    }

    $this->actingAs($both)->get(route('client.dashboard'))->assertOk();
    foreach ($providerWorkspaceRoutes as $routeName) {
        $this->actingAs($both)->get(route($routeName))->assertForbidden();
    }

    $this->actingAs($forgedRole)->get(route('provider.dashboard'))->assertForbidden();
    $this->actingAs($clientOnly)
        ->get(route('provider.dashboard.business-profile'))
        ->assertOk();

    $this->actingAs($both)
        ->post(route('dashboard.active-role.store'), ['role' => User::ROLE_PROVIDER])
        ->assertRedirect(route('provider.dashboard'));
    $this->actingAs($both->fresh())->get(route('provider.dashboard'))->assertOk();
    $this->actingAs($both->fresh())->get(route('client.dashboard'))->assertForbidden();
});
