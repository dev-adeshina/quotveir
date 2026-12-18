<?php

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Mail\Transport\ResendTransport;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Inertia\Testing\AssertableInertia as Assert;
use Resend\Contracts\Client as ResendClient;
use Resend\Email as ResendEmail;

function postPasswordResetRequest($test, string $email)
{
    return $test->from(route('password.request'))
        ->post(route('password.email'), ['email' => $email]);
}

function capturePasswordResetToken(User $user): string
{
    $notification = Notification::sent($user, ResetPassword::class)->last();

    expect($notification)->toBeInstanceOf(ResetPassword::class);

    $token = $notification instanceof ResetPassword ? $notification->token : '';
    $mail = $notification instanceof ResetPassword ? $notification->toMail($user) : null;

    expect($mail?->actionUrl)
        ->toContain('/password/reset/'.$token)
        ->toContain('email='.urlencode($user->email));

    expect($token)->toBeString();

    return $token;
}

test('renders password recovery and reset screens for guests', function () {
    $this->get(route('password.request'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('prototype/identity'));

    $this->get(route('password.reset', [
        'token' => 'sample-reset-token',
        'email' => 'recipient@example.com',
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('prototype/identity')
            ->where('token', 'sample-reset-token')
            ->where('email', 'recipient@example.com'));

    $verified = User::factory()->create();

    $this->actingAs($verified)
        ->get(route('password.request'))
        ->assertRedirect(route('home'));

    $unverified = User::factory()->unverified()->create();

    $this->actingAs($unverified)
        ->get(route('password.request'))
        ->assertRedirect(route('verification.notice'));
});

test('sends a hashed password reset token and notification', function () {
    Notification::fake();
    $user = User::factory()->create(['email' => 'recipient@example.com']);

    $response = postPasswordResetRequest($this, '  RECIPIENT@Example.COM  ');

    $response->assertRedirect(route('password.request'))
        ->assertSessionHas('status', __('passwords.sent'));

    $token = capturePasswordResetToken($user);
    $record = DB::table('password_reset_tokens')->where('email', $user->email)->first();

    expect($record)->not->toBeNull();
    expect($record->token)->not->toBe($token);
    expect(Hash::check($token, $record->token))->toBeTrue();
    expect($record->created_at)->not->toBeNull();
});

test('does not reveal unknown accounts or send email for unknown or invalid addresses', function (string $email, bool $expectsError) {
    Notification::fake();
    $user = User::factory()->create();

    $response = postPasswordResetRequest($this, $email);

    if ($expectsError) {
        $response->assertRedirect(route('password.request'))
            ->assertSessionHasErrors(['email']);
    } else {
        $response->assertRedirect(route('password.request'))
            ->assertSessionHas('status', __('passwords.sent'));
    }

    expect(DB::table('password_reset_tokens')->count())->toBe(0);
    Notification::assertNothingSent();
})->with([
    'unknown account' => ['unknown@example.com', false],
    'invalid email' => ['not-an-email', true],
    'empty email' => ['', true],
]);

test('throttles duplicate password reset link requests and permits retry after the throttle window', function () {
    Notification::fake();
    $this->travelTo(CarbonImmutable::parse('2026-12-18 09:00:00', 'UTC'));
    $user = User::factory()->create(['email' => 'recipient@example.com']);

    postPasswordResetRequest($this, $user->email)
        ->assertRedirect(route('password.request'))
        ->assertSessionHas('status', __('passwords.sent'));

    $firstToken = capturePasswordResetToken($user);
    $firstStoredToken = DB::table('password_reset_tokens')->where('email', $user->email)->value('token');

    postPasswordResetRequest($this, $user->email)
        ->assertRedirect(route('password.request'))
        ->assertSessionHasErrors([
            'email' => __('passwords.throttled'),
        ]);

    Notification::assertSentToTimes($user, ResetPassword::class, 1);

    $this->travel(61)->seconds();

    postPasswordResetRequest($this, $user->email)
        ->assertRedirect(route('password.request'))
        ->assertSessionHas('status', __('passwords.sent'));

    Notification::assertSentToTimes($user, ResetPassword::class, 2);
    $secondToken = capturePasswordResetToken($user);
    $secondStoredToken = DB::table('password_reset_tokens')->where('email', $user->email)->value('token');

    expect($secondToken)->not->toBe($firstToken);
    expect($secondStoredToken)->not->toBe($firstStoredToken);
    expect(DB::table('password_reset_tokens')->where('email', $user->email)->count())->toBe(1);
});

test('resets a password with a valid single-use token through the configured resend transport', function () {
    $this->travelTo(CarbonImmutable::parse('2026-12-18 09:00:00', 'UTC'));
    $user = User::factory()->create([
        'email' => 'recipient@example.com',
        'password' => 'old-password-value',
        'remember_token' => 'old-remember-token',
    ]);

    $client = new RecoveryFakeResendClient;
    configureRecoveryResendTransport($client);

    postPasswordResetRequest($this, 'RECIPIENT@example.com')
        ->assertRedirect(route('password.request'));

    expect($client->sent)->toHaveCount(1);
    $payload = $client->sent[0];

    expect($payload['to'])->toBe(['recipient@example.com']);
    expect($payload['subject'])->toBe('Reset your password');
    expect($payload['text'])->toContain('/password/reset/');
    expect($payload['html'])->toContain('/password/reset/');

    preg_match('#/password/reset/([A-Za-z0-9]+)#', (string) $payload['text'], $matches);

    expect($matches[1] ?? null)->toBeString();
    $token = $matches[1];

    Event::fake([PasswordReset::class]);

    $this->from(route('password.reset', ['token' => $token]))
        ->post(route('password.update'), [
            'token' => $token,
            'email' => '  RECIPIENT@Example.com  ',
            'password' => 'new-correct-horse-password',
            'password_confirmation' => 'new-correct-horse-password',
        ])
        ->assertRedirect(route('login'))
        ->assertSessionHas('status', __('passwords.reset'));

    $user->refresh();

    expect(Hash::check('new-correct-horse-password', $user->password))->toBeTrue();
    expect(Hash::check('old-password-value', $user->password))->toBeFalse();
    expect($user->remember_token)->not->toBe('old-remember-token');
    expect(DB::table('password_reset_tokens')->where('email', $user->email)->exists())->toBeFalse();
    Event::assertDispatched(PasswordReset::class, fn (PasswordReset $event) => $event->user->is($user));
    $this->assertGuest();

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'new-correct-horse-password',
    ])->assertRedirect(route('home'));
    $this->assertAuthenticatedAs($user);
});

test('rejects invalid, reused, cross-account, and expired reset tokens without changing passwords', function () {
    $this->travelTo(CarbonImmutable::parse('2026-12-18 09:00:00', 'UTC'));
    $user = User::factory()->create([
        'email' => 'recipient@example.com',
        'password' => 'old-password-value',
    ]);
    $other = User::factory()->create([
        'email' => 'other@example.com',
        'password' => 'other-password-value',
    ]);

    $token = Password::broker()->createToken($user);

    $this->from(route('password.reset', ['token' => 'invalid-token']))
        ->post(route('password.update'), [
            'token' => 'invalid-token',
            'email' => $user->email,
            'password' => 'new-correct-horse-password',
            'password_confirmation' => 'new-correct-horse-password',
        ])
        ->assertRedirect(route('password.reset', ['token' => 'invalid-token']))
        ->assertSessionHasErrors(['email' => __('passwords.token')]);

    $this->from(route('password.reset', ['token' => $token]))
        ->post(route('password.update'), [
            'token' => $token,
            'email' => $other->email,
            'password' => 'new-correct-horse-password',
            'password_confirmation' => 'new-correct-horse-password',
        ])
        ->assertSessionHasErrors(['email' => __('passwords.token')]);

    expect(Hash::check('old-password-value', $user->fresh()?->password))->toBeTrue();
    expect(Hash::check('other-password-value', $other->fresh()?->password))->toBeTrue();

    $this->post(route('password.update'), [
        'token' => $token,
        'email' => $user->email,
        'password' => 'new-correct-horse-password',
        'password_confirmation' => 'new-correct-horse-password',
    ])->assertRedirect(route('login'));

    $this->post(route('password.update'), [
        'token' => $token,
        'email' => $user->email,
        'password' => 'second-correct-horse-password',
        'password_confirmation' => 'second-correct-horse-password',
    ])->assertSessionHasErrors(['email' => __('passwords.token')]);

    expect(Hash::check('new-correct-horse-password', $user->fresh()?->password))->toBeTrue();

    $this->travel(5)->minutes();
    $secondToken = Password::broker()->createToken($other);
    $this->travel(61)->minutes();

    $this->post(route('password.update'), [
        'token' => $secondToken,
        'email' => $other->email,
        'password' => 'second-correct-horse-password',
        'password_confirmation' => 'second-correct-horse-password',
    ])->assertSessionHasErrors(['email' => __('passwords.token')]);

    expect(Hash::check('other-password-value', $other->fresh()?->password))->toBeTrue();
});

test('validates new password input without consuming a valid reset token', function () {
    $user = User::factory()->create([
        'email' => 'recipient@example.com',
        'password' => 'old-password-value',
    ]);
    $token = Password::broker()->createToken($user);

    $this->from(route('password.reset', ['token' => $token, 'email' => $user->email]))
        ->post(route('password.update'), [
            'token' => $token,
            'email' => $user->email,
            'password' => 'new-correct-horse-password',
            'password_confirmation' => 'different-password',
        ])
        ->assertRedirect(route('password.reset', ['token' => $token, 'email' => $user->email]))
        ->assertSessionHasErrors(['password']);

    $this->post(route('password.update'), [
        'token' => $token,
        'email' => $user->email,
        'password' => 'short',
        'password_confirmation' => 'short',
    ])->assertSessionHasErrors(['password']);

    expect(Hash::check('old-password-value', $user->fresh()?->password))->toBeTrue();

    $this->post(route('password.update'), [
        'token' => $token,
        'email' => $user->email,
        'password' => 'new-correct-horse-password',
        'password_confirmation' => 'new-correct-horse-password',
    ])->assertRedirect(route('login'));

    expect(Hash::check('new-correct-horse-password', $user->fresh()?->password))->toBeTrue();
});

test('accepts a reset token just before expiry and rejects it after the one-hour boundary', function () {
    $this->travelTo(CarbonImmutable::parse('2026-12-18 09:00:00', 'UTC'));
    $user = User::factory()->create([
        'email' => 'recipient@example.com',
        'password' => 'old-password-value',
    ]);
    $token = Password::broker()->createToken($user);

    $this->travelTo(CarbonImmutable::parse('2026-12-18 09:59:59', 'UTC'));

    $this->post(route('password.update'), [
        'token' => $token,
        'email' => $user->email,
        'password' => 'new-correct-horse-password',
        'password_confirmation' => 'new-correct-horse-password',
    ])->assertRedirect(route('login'));

    expect(Hash::check('new-correct-horse-password', $user->fresh()?->password))->toBeTrue();

    $other = User::factory()->create([
        'email' => 'other@example.com',
        'password' => 'other-password-value',
    ]);
    $secondToken = Password::broker()->createToken($other);

    $this->travelTo(CarbonImmutable::parse('2026-12-18 12:00:01', 'UTC'));

    $this->post(route('password.update'), [
        'token' => $secondToken,
        'email' => $other->email,
        'password' => 'second-correct-horse-password',
        'password_confirmation' => 'second-correct-horse-password',
    ])->assertSessionHasErrors(['email' => __('passwords.token')]);

    expect(Hash::check('other-password-value', $other->fresh()?->password))->toBeTrue();
});

test('returns a safe generic error when password reset email delivery fails', function () {
    $client = new RecoveryFakeResendClient;
    $client->failure = new RuntimeException('Provider rejected test-reset-secret for recipient@example.com.');
    configureRecoveryResendTransport($client);
    $user = User::factory()->create([
        'email' => 'recipient@example.com',
        'password' => 'old-password-value',
    ]);

    $response = postPasswordResetRequest($this, 'recipient@example.com');

    $response->assertRedirect(route('password.request'))
        ->assertSessionHasErrors([
            'email' => 'We could not send the password reset email. Please try again later.',
        ]);
    expect($response->getContent())
        ->not->toContain('test-reset-secret')
        ->not->toContain('recipient@example.com');
    expect(Hash::check('old-password-value', $user->fresh()?->password))->toBeTrue();
});

function configureRecoveryResendTransport(RecoveryFakeResendClient $client): void
{
    config([
        'mail.default' => 'resend',
        'mail.mailers.resend.transport' => 'resend',
        'mail.from.address' => 'no-reply@quotveir.test',
        'mail.from.name' => 'Quotveir',
        'services.resend.key' => 'test-resend-key',
    ]);

    app('mail.manager')->extend('resend', fn () => new ResendTransport($client));
    app('mail.manager')->forgetMailers();
}

final class RecoveryFakeResendClient implements ResendClient
{
    /**
     * @var array<int, array<string, mixed>>
     */
    public array $sent = [];

    public ?Throwable $failure = null;

    public object $emails;

    public function __construct()
    {
        $this->emails = new class($this)
        {
            public function __construct(private readonly RecoveryFakeResendClient $client) {}

            /**
             * @param  array<string, mixed>  $parameters
             */
            public function send(array $parameters): ResendEmail
            {
                if ($this->client->failure !== null) {
                    throw $this->client->failure;
                }

                $this->client->sent[] = $parameters;

                return new ResendEmail([
                    'id' => 'resend-message-'.count($this->client->sent),
                ]);
            }
        };
    }
}
