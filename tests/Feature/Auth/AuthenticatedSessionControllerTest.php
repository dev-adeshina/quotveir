<?php

use App\Models\User;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

function registerProtectedUserRoute(): void
{
    Route::middleware(['web', 'auth', 'can:view,user'])
        ->get('/_test/users/{user}', fn (User $user) => response()->json(['id' => $user->id]));
}

it('redirects guests away from a protected account route', function () {
    $user = User::factory()->create();
    registerProtectedUserRoute();
    $protectedUrl = "/_test/users/{$user->id}";

    $this->get($protectedUrl)
        ->assertRedirect(route('login'))
        ->assertSessionHas('url.intended', url($protectedUrl));
});

it('redirects authenticated users away from the sign-in page', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('login'))
        ->assertRedirect(route('home'));
});

it('authenticates valid credentials and preserves the intended protected route', function () {
    $user = User::factory()->create(['password' => 'correct-horse-battery-staple']);
    registerProtectedUserRoute();
    $protectedUrl = "/_test/users/{$user->id}";

    expect($user->password)->not->toBe('correct-horse-battery-staple');
    expect(Hash::check('correct-horse-battery-staple', $user->password))->toBeTrue();

    $this->get($protectedUrl)->assertRedirect(route('login'));
    $sessionIdBeforeLogin = session()->getId();

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'correct-horse-battery-staple',
    ])->assertRedirect($protectedUrl);

    expect(session()->getId())->not->toBe($sessionIdBeforeLogin);
    $this->assertAuthenticatedAs($user);

    $this->get($protectedUrl)
        ->assertOk()
        ->assertJson(['id' => $user->id]);
});

it('forbids an authenticated account from viewing another account route', function () {
    $user = User::factory()->create();
    $anotherUser = User::factory()->create();
    registerProtectedUserRoute();

    $this->actingAs($user)
        ->get("/_test/users/{$anotherUser->id}")
        ->assertForbidden();
});

it('rejects invalid credentials without authenticating the account', function () {
    $user = User::factory()->create(['password' => 'correct-horse-battery-staple']);

    $this->from(route('login'))
        ->post(route('login.store'), [
            'email' => $user->email,
            'password' => 'incorrect-password',
        ])
        ->assertRedirect(route('login'))
        ->assertSessionHasErrors([
            'email' => 'The provided credentials do not match our records.',
        ]);

    $this->assertGuest();
});

it('validates the login email before attempting authentication', function () {
    $this->from(route('login'))
        ->post(route('login.store'), [
            'email' => 'not-an-email',
            'password' => 'any-password',
        ])
        ->assertRedirect(route('login'))
        ->assertSessionHasErrors(['email']);

    $this->assertGuest();
});

it('limits repeated login attempts', function () {
    $credentials = [
        'email' => 'unknown@example.test',
        'password' => 'incorrect-password',
    ];

    foreach (range(1, 5) as $attempt) {
        $this->post(route('login.store'), $credentials)
            ->assertSessionHasErrors(['email']);
    }

    $this->post(route('login.store'), $credentials)->assertTooManyRequests();

    $this->assertGuest();
});

it('logs out and invalidates the session', function () {
    $user = User::factory()->create(['password' => 'correct-horse-battery-staple']);

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'correct-horse-battery-staple',
    ])->assertRedirect(route('home'));

    $sessionIdBeforeLogout = session()->getId();
    session()->put('logout-marker', 'present');

    $this->post(route('logout'))
        ->assertRedirect(route('login'))
        ->assertSessionMissing('logout-marker');

    expect(session()->getId())->not->toBe($sessionIdBeforeLogout);
    $this->assertGuest();
});

it('shares only public authenticated user attributes with Inertia', function () {
    $user = User::factory()->create();

    $this->get(route('login'))
        ->assertInertia(fn (Assert $page) => $page->where('auth.user', null));

    $this->actingAs($user)
        ->get(route('dashboard.start'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user', [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ]));
});

it('issues a CSRF cookie and keeps login writes in the protected web middleware group', function () {
    $this->get(route('login'))
        ->assertOk()
        ->assertCookie('XSRF-TOKEN');

    expect(app('router')->getMiddlewareGroups()['web'])
        ->toContain(PreventRequestForgery::class);
});

it('normalizes email addresses during sign-in', function () {
    $user = User::factory()->create([
        'email' => 'owner@example.com',
        'password' => 'correct-horse-battery-staple',
    ]);

    $this->post(route('login.store'), [
        'email' => '  OWNER@Example.COM  ',
        'password' => 'correct-horse-battery-staple',
    ])->assertRedirect(route('home'));

    $this->assertAuthenticatedAs($user);
});

it('redirects an unverified account to the verification notice after sign-in', function () {
    $user = User::factory()->unverified()->create([
        'password' => 'correct-horse-battery-staple',
    ]);

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'correct-horse-battery-staple',
    ])->assertRedirect(route('verification.notice'));

    $this->assertAuthenticatedAs($user);
});

it('redirects authenticated unverified accounts away from guest pages', function () {
    $user = User::factory()->unverified()->create();

    $this->actingAs($user)
        ->get(route('login'))
        ->assertRedirect(route('verification.notice'));

    $this->actingAs($user)
        ->get(route('register'))
        ->assertRedirect(route('verification.notice'));
});
