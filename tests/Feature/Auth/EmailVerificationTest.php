<?php

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Events\Verified;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Mail\Transport\ResendTransport;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Resend\Contracts\Client as ResendClient;
use Resend\Email as ResendEmail;

function verificationUrlFor(User $user, ?CarbonImmutable $expiresAt = null): string
{
    return URL::temporarySignedRoute(
        'verification.verify',
        $expiresAt ?? now()->addMinutes((int) config('auth.verification.expire', 60)),
        [
            'id' => $user->getKey(),
            'hash' => sha1($user->getEmailForVerification()),
        ],
    );
}

test('redirects guests and verified users away from the verification notice', function () {
    $this->get(route('verification.notice'))
        ->assertRedirect(route('login'));

    $verified = User::factory()->create();

    $this->actingAs($verified)
        ->get(route('verification.notice'))
        ->assertRedirect(route('home'));

    $unverified = User::factory()->unverified()->create();

    $this->actingAs($unverified)
        ->get(route('verification.notice'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('prototype/identity'));
});

test('verifies an email through a signed link and persists the result', function () {
    Event::fake([Verified::class]);
    $verifiedAt = CarbonImmutable::parse('2026-12-18 10:15:00', 'UTC');
    $this->travelTo($verifiedAt);

    $user = User::factory()->unverified()->create();
    $url = verificationUrlFor($user);

    $this->actingAs($user)
        ->get($url)
        ->assertRedirect(route('dashboard.start'))
        ->assertSessionHas('status', 'email-verified');

    $user->refresh();

    expect($user->hasVerifiedEmail())->toBeTrue();
    expect($user->email_verified_at?->equalTo($verifiedAt))->toBeTrue();
    Event::assertDispatched(Verified::class, fn (Verified $event) => $event->user->is($user));
});

test('treats repeated verification and resend attempts for a verified account idempotently', function () {
    Notification::fake();
    Event::fake([Verified::class]);
    $verifiedAt = CarbonImmutable::parse('2026-12-18 11:00:00', 'UTC');
    $this->travelTo($verifiedAt);

    $user = User::factory()->unverified()->create();
    $url = verificationUrlFor($user);

    $this->actingAs($user)->get($url)->assertRedirect(route('dashboard.start'));

    $originalVerifiedAt = $user->fresh()?->email_verified_at;

    $this->travel(5)->minutes();

    $this->actingAs($user->fresh())
        ->get($url)
        ->assertRedirect(route('dashboard.start'))
        ->assertSessionHas('status', 'email-verified');

    expect($user->fresh()?->email_verified_at?->equalTo($originalVerifiedAt))->toBeTrue();
    Event::assertDispatchedTimes(Verified::class, 1);

    $this->actingAs($user->fresh())
        ->post(route('verification.send'))
        ->assertRedirect(route('home'));

    Notification::assertNothingSent();
});

test('denies expired, tampered, cross-account, and mismatched verification links', function () {
    $user = User::factory()->unverified()->create();
    $other = User::factory()->unverified()->create();

    $expiredUrl = verificationUrlFor($user, now()->subSecond());

    $this->actingAs($user)
        ->get($expiredUrl)
        ->assertForbidden();

    $tamperedUrl = verificationUrlFor($user).'tampered';
    $this->actingAs($user)
        ->get($tamperedUrl)
        ->assertForbidden();

    $crossAccountUrl = verificationUrlFor($other);
    $this->actingAs($user)
        ->get($crossAccountUrl)
        ->assertForbidden();

    $user->forceFill(['email' => 'changed@example.com'])->save();
    $staleHashUrl = verificationUrlFor($user);
    $user->forceFill(['email' => 'original@example.com'])->save();

    $this->actingAs($user)
        ->get($staleHashUrl)
        ->assertForbidden();

    expect($user->fresh()?->hasVerifiedEmail())->toBeFalse();
    expect($other->fresh()?->hasVerifiedEmail())->toBeFalse();
});

test('enforces verification link expiry at the time boundary', function () {
    $user = User::factory()->unverified()->create();
    $this->travelTo(CarbonImmutable::parse('2026-12-18 12:00:00', 'UTC'));
    $url = verificationUrlFor($user, now()->addMinutes(60));

    $this->travelTo(CarbonImmutable::parse('2026-12-18 12:59:59', 'UTC'));

    $this->actingAs($user)
        ->get($url)
        ->assertRedirect(route('dashboard.start'));

    expect($user->fresh()?->hasVerifiedEmail())->toBeTrue();

    $secondUser = User::factory()->unverified()->create();
    $this->travelTo(CarbonImmutable::parse('2026-12-18 13:00:00', 'UTC'));
    $secondUrl = verificationUrlFor($secondUser, now()->addMinutes(60));
    $this->travelTo(CarbonImmutable::parse('2026-12-18 14:00:01', 'UTC'));

    $this->actingAs($secondUser)
        ->get($secondUrl)
        ->assertForbidden();

    expect($secondUser->fresh()?->hasVerifiedEmail())->toBeFalse();
});

test('resends verification email only for the current unverified account', function () {
    Notification::fake();
    $user = User::factory()->unverified()->create();
    $other = User::factory()->unverified()->create();

    $this->from(route('verification.notice'))
        ->post(route('verification.send'))
        ->assertRedirect(route('login'));

    Notification::assertNothingSent();

    $this->actingAs($user)
        ->from(route('verification.notice'))
        ->post(route('verification.send'))
        ->assertRedirect(route('verification.notice'))
        ->assertSessionHas('status', 'verification-link-sent');

    Notification::assertSentToTimes($user, VerifyEmail::class, 1);
    Notification::assertNotSentTo($other, VerifyEmail::class);
    expect($user->fresh()?->hasVerifiedEmail())->toBeFalse();

    $this->actingAs($user)
        ->from(route('verification.notice'))
        ->post(route('verification.send'))
        ->assertRedirect(route('verification.notice'))
        ->assertSessionHas('status', 'verification-link-sent');

    Notification::assertSentToTimes($user, VerifyEmail::class, 2);
    Notification::assertNotSentTo($other, VerifyEmail::class);
});

test('throttles repeated verification resend requests', function () {
    Notification::fake();
    $user = User::factory()->unverified()->create();

    foreach (range(1, 6) as $attempt) {
        $this->actingAs($user)
            ->from(route('verification.notice'))
            ->post(route('verification.send'))
            ->assertRedirect(route('verification.notice'));
    }

    $this->actingAs($user)
        ->post(route('verification.send'))
        ->assertTooManyRequests();

    Notification::assertSentToTimes($user, VerifyEmail::class, 6);
});

test('applies the verified-account policy to protected account pages', function () {
    $unverified = User::factory()->unverified()->create();
    $verified = User::factory()->create();

    $this->get(route('dashboard.start'))->assertRedirect(route('login'));
    $this->get(route('dashboard.profiles'))->assertRedirect(route('login'));
    $this->get(route('provider.dashboard.business-profile'))->assertRedirect(route('login'));

    $this->actingAs($unverified)
        ->get(route('dashboard.start'))
        ->assertRedirect(route('verification.notice'));
    $this->actingAs($unverified)
        ->get(route('dashboard.profiles'))
        ->assertRedirect(route('verification.notice'));
    $this->actingAs($unverified)
        ->get(route('provider.dashboard.business-profile'))
        ->assertRedirect(route('verification.notice'));

    $this->actingAs($verified)->get(route('dashboard.start'))->assertOk();
    $this->actingAs($verified)->get(route('dashboard.profiles'))->assertOk();
    $this->actingAs($verified)->get(route('provider.dashboard.business-profile'))->assertOk();
});

test('sends the verification email through the configured resend transport', function () {
    $client = new AuthFakeResendClient;
    configureResendAuthTransport($client);

    $this->post(route('register.store'), [
        'name' => 'Resend Recipient',
        'email' => 'recipient@example.com',
        'password' => 'correct-horse-battery-staple',
        'password_confirmation' => 'correct-horse-battery-staple',
    ])->assertRedirect(route('verification.notice'));

    $user = User::query()->sole();

    expect($client->sent)->toHaveCount(1);
    $payload = $client->sent[0];

    expect($payload['to'])->toBe(['recipient@example.com']);
    expect($payload['subject'])->toBe('Verify your email address');
    expect($payload['from'])->toContain('no-reply@quotveir.test');
    expect($payload['text'])
        ->toContain("/email/verify/{$user->id}/")
        ->toContain('signature=');
    expect($payload['html'])
        ->toContain("/email/verify/{$user->id}/")
        ->toContain('signature=');
});

test('keeps the account usable when verification email delivery fails without leaking details', function () {
    $client = new AuthFakeResendClient;
    $client->failure = new RuntimeException('Provider rejected test-resend-secret for recipient@example.com.');
    configureResendAuthTransport($client);

    $response = $this->post(route('register.store'), [
        'name' => 'Resend Recipient',
        'email' => 'recipient@example.com',
        'password' => 'correct-horse-battery-staple',
        'password_confirmation' => 'correct-horse-battery-staple',
    ]);

    $response->assertRedirect(route('verification.notice'))
        ->assertSessionHas('status', 'verification-email-failed');
    expect($response->getContent())
        ->not->toContain('test-resend-secret')
        ->not->toContain('recipient@example.com');

    $user = User::query()->sole();
    $this->assertAuthenticatedAs($user);

    $this->actingAs($user)
        ->from(route('verification.notice'))
        ->post(route('verification.send'))
        ->assertRedirect(route('verification.notice'))
        ->assertSessionHas('status', 'verification-email-failed');

    expect($user->fresh()?->hasVerifiedEmail())->toBeFalse();
});

function configureResendAuthTransport(AuthFakeResendClient $client): void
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

final class AuthFakeResendClient implements ResendClient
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
            public function __construct(private readonly AuthFakeResendClient $client) {}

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
