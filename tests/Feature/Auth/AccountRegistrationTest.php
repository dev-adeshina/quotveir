<?php

use App\Domain\Accounts\RegisterAccount;
use App\Models\ClientProfile;
use App\Models\ProviderProfile;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;

test('renders the registration form for guests', function () {
    $this->get(route('register'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('prototype/identity'));
});

test('registers an account, persists it, signs in, and sends verification email', function () {
    Notification::fake();
    Event::fake([Registered::class]);

    $this->get(route('register'))->assertOk();
    $sessionIdBeforeRegistration = session()->getId();

    $this->post(route('register.store'), [
        'name' => '  Jamie Rivera  ',
        'email' => '  Jamie.Rivera@Example.COM  ',
        'password' => 'correct-horse-battery-staple',
        'password_confirmation' => 'correct-horse-battery-staple',
    ])
        ->assertRedirect(route('verification.notice'))
        ->assertSessionHas('status', 'verification-link-sent');

    $user = User::query()->sole();

    expect($user->name)->toBe('Jamie Rivera');
    expect($user->email)->toBe('jamie.rivera@example.com');
    expect($user->email_verified_at)->toBeNull();
    expect($user->hasVerifiedEmail())->toBeFalse();
    expect($user->password)->not->toBe('correct-horse-battery-staple');
    expect(Hash::check('correct-horse-battery-staple', $user->password))->toBeTrue();
    expect(session()->getId())->not->toBe($sessionIdBeforeRegistration);
    $this->assertAuthenticatedAs($user);
    Event::assertDispatched(Registered::class, fn (Registered $event) => $event->user->is($user));
});

test('sends the account verification notification after registration', function () {
    Notification::fake();

    $this->post(route('register.store'), [
        'name' => 'Jamie Rivera',
        'email' => 'jamie@example.com',
        'password' => 'correct-horse-battery-staple',
        'password_confirmation' => 'correct-horse-battery-staple',
    ])->assertRedirect(route('verification.notice'));

    $user = User::query()->sole();

    Notification::assertSentTo($user, VerifyEmail::class, function (VerifyEmail $notification) use ($user): bool {
        $mail = $notification->toMail($user);

        return $mail->actionUrl === null
            ? false
            : str_contains($mail->actionUrl, "/email/verify/{$user->id}/");
    });
});

test('validates registration input before creating an account', function (array $payload, array $errorFields) {
    Notification::fake();

    $this->from(route('register'))
        ->post(route('register.store'), $payload)
        ->assertRedirect(route('register'))
        ->assertSessionHasErrors($errorFields);

    expect(User::query()->count())->toBe(0);
    $this->assertGuest();
    Notification::assertNothingSent();
})->with([
    'missing fields' => [[], ['name', 'email', 'password']],
    'invalid email' => [[
        'name' => 'Jamie Rivera',
        'email' => 'not-an-email',
        'password' => 'correct-horse-battery-staple',
        'password_confirmation' => 'correct-horse-battery-staple',
    ], ['email']],
    'unconfirmed password' => [[
        'name' => 'Jamie Rivera',
        'email' => 'jamie@example.com',
        'password' => 'correct-horse-battery-staple',
        'password_confirmation' => 'different-password',
    ], ['password']],
    'short password' => [[
        'name' => 'Jamie Rivera',
        'email' => 'jamie@example.com',
        'password' => 'short',
        'password_confirmation' => 'short',
    ], ['password']],
    'name too long' => [[
        'name' => str_repeat('a', 256),
        'email' => 'jamie@example.com',
        'password' => 'correct-horse-battery-staple',
        'password_confirmation' => 'correct-horse-battery-staple',
    ], ['name']],
]);

test('enforces one account per normalized email address', function () {
    Notification::fake();
    $existing = User::factory()->create(['email' => 'owner@example.com']);

    $this->from(route('register'))
        ->post(route('register.store'), [
            'name' => 'Another Person',
            'email' => ' OWNER@Example.Com ',
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
        ])
        ->assertRedirect(route('register'))
        ->assertSessionHasErrors([
            'email' => 'The email has already been taken.',
        ]);

    expect(User::query()->count())->toBe(1);
    expect(User::query()->first()?->is($existing))->toBeTrue();
    $this->assertGuest();
    Notification::assertNothingSent();
});

test('returns an email validation error when a concurrent registration violates the unique constraint', function () {
    Notification::fake();
    Event::fake([Registered::class]);
    $existing = User::factory()->create(['email' => 'owner@example.com']);

    $this->app->instance(RegisterAccount::class, new class extends RegisterAccount
    {
        public function register(string $name, string $email, string $password): User
        {
            return User::query()->create([
                'name' => $name,
                'email' => 'owner@example.com',
                'password' => $password,
            ]);
        }
    });

    $this->from(route('register'))
        ->post(route('register.store'), [
            'name' => 'Another Person',
            'email' => 'candidate@example.com',
            'password' => 'correct-horse-battery-staple',
            'password_confirmation' => 'correct-horse-battery-staple',
        ])
        ->assertRedirect(route('register'))
        ->assertSessionHasErrors([
            'email' => 'The email has already been taken.',
        ]);

    expect(User::query()->count())->toBe(1);
    expect(User::query()->first()?->is($existing))->toBeTrue();
    $this->assertGuest();
    Event::assertNotDispatched(Registered::class);
    Notification::assertNothingSent();
});

test('does not create team or profile records during registration', function () {
    Notification::fake();

    $this->post(route('register.store'), [
        'name' => 'Solo Provider',
        'email' => 'solo@example.com',
        'password' => 'correct-horse-battery-staple',
        'password_confirmation' => 'correct-horse-battery-staple',
        'team_name' => 'Ignored Team',
        'initial_profile' => 'provider',
        'active_role' => 'provider',
    ])->assertRedirect(route('verification.notice'));

    $user = User::query()->sole();

    expect($user->active_role)->toBeNull();
    expect(ClientProfile::query()->count())->toBe(0);
    expect(ProviderProfile::query()->count())->toBe(0);
    expect(Schema::hasTable('teams'))->toBeFalse();
    expect(Schema::hasTable('team_members'))->toBeFalse();
});
