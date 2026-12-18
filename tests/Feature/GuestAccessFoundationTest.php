<?php

use App\Domain\Access\GuestAccessGrant;
use App\Domain\Access\GuestAccessService;
use App\Models\User;
use App\Policies\GuestAccessGrantPolicy;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

test('issues a random token hashed at rest with three calendar day expiry', function () {
    $sentAt = CarbonImmutable::parse('2026-12-30 23:45:10', 'UTC');
    $this->travelTo($sentAt);

    $issued = app(GuestAccessService::class)->issue(
        '  Recipient@Example.COM  ',
        'sample-document',
        42,
    );

    expect($issued->token)
        ->toMatch('/\A[0-9a-f]{64}\z/')
        ->toHaveLength(GuestAccessService::TOKEN_LENGTH);
    expect(GuestAccessService::isValidTokenFormat($issued->token))->toBeTrue();

    $grant = $issued->grant;

    expect($grant->exists)->toBeTrue();
    expect($grant->recipient_email)->toBe('recipient@example.com');
    expect($grant->scope_type)->toBe('sample-document');
    expect($grant->scope_id)->toBe(42);
    expect($grant->sent_at->equalTo($sentAt))->toBeTrue();
    expect($grant->expires_at->equalTo($sentAt->addDays(3)))->toBeTrue();
    expect($grant->expires_at->format('Y-m-d H:i:s'))->toBe('2027-01-02 23:45:10');
    expect($grant->email_verified_at)->toBeNull();
    expect($grant->revoked_at)->toBeNull();

    $row = DB::table('guest_access_grants')->where('id', $grant->id)->first();

    expect($row)->not->toBeNull();
    expect($row->token_hash)->toBe(hash('sha256', $issued->token));
    expect($row->token_hash)->not->toBe($issued->token);
    expect((array) $row)->not->toContain($issued->token);
    expect($grant->toArray())->not->toHaveKey('token_hash');
    expect(Schema::hasColumn('guest_access_grants', 'token'))->toBeFalse();
    expect(Schema::hasColumn('guest_access_grants', 'token_hash'))->toBeTrue();
});

test('issues unique tokens for repeated issuance without overwriting earlier grants', function () {
    $this->travelTo(CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC'));

    $service = app(GuestAccessService::class);
    $first = $service->issue('recipient@example.com', 'sample-document', 42);
    $second = $service->issue('recipient@example.com', 'sample-document', 42);

    expect($first->token)->not->toBe($second->token);
    expect($first->grant->id)->not->toBe($second->grant->id);
    expect($first->grant->token_hash)->not->toBe($second->grant->token_hash);
    expect(GuestAccessGrant::query()->count())->toBe(2);

    $verified = $service->verifyRecipientEmail($first->token, 'recipient@example.com');

    expect($verified->id)->toBe($first->grant->id);
    expect($second->grant->fresh()?->email_verified_at)->toBeNull();
    expect(fn () => $service->authorizeRead($second->token, 'sample-document', 42))
        ->toThrow(AuthorizationException::class);

    $service->verifyRecipientEmail($second->token, 'recipient@example.com');

    expect($service->authorizeRead($second->token, 'sample-document', 42)->id)
        ->toBe($second->grant->id);
});

test('requires recipient email verification and matching recipient email before read access', function () {
    $this->travelTo(CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC'));

    $service = app(GuestAccessService::class);
    $issued = $service->issue('recipient@example.com', 'sample-document', 42);

    expect(fn () => $service->authorizeRead($issued->token, 'sample-document', 42))
        ->toThrow(AuthorizationException::class);
    expect($issued->grant->fresh()?->email_verified_at)->toBeNull();

    $wrongEmailException = null;

    try {
        $service->verifyRecipientEmail($issued->token, 'other@example.com');
    } catch (AuthorizationException $exception) {
        $wrongEmailException = $exception;
    }

    expect($wrongEmailException)->toBeInstanceOf(AuthorizationException::class);
    expect($wrongEmailException?->getMessage())
        ->toBe('Guest access is not authorized.')
        ->not->toContain('recipient@example.com')
        ->not->toContain('other@example.com')
        ->not->toContain($issued->token);
    expect($issued->grant->fresh()?->email_verified_at)->toBeNull();

    $verified = $service->verifyRecipientEmail(
        $issued->token,
        '  RECIPIENT@example.com  ',
    );

    expect($verified->email_verified_at?->equalTo($verified->sent_at))->toBeTrue();

    $authorized = $service->authorizeRead($issued->token, 'sample-document', 42);

    expect($authorized->id)->toBe($issued->grant->id);
    expect(GuestAccessGrant::query()->count())->toBe(1);
});

test('verifies recipient email idempotently without extending or replacing the grant', function () {
    $sentAt = CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC');
    $this->travelTo($sentAt);

    $service = app(GuestAccessService::class);
    $issued = $service->issue('recipient@example.com', 'sample-document', 42);

    $this->travelTo($sentAt->addMinute());
    $firstVerification = $service->verifyRecipientEmail($issued->token, 'recipient@example.com');

    expect($firstVerification->email_verified_at?->format('Y-m-d H:i:s'))
        ->toBe('2026-05-01 10:01:00');

    $this->travelTo($sentAt->addMinutes(2));
    $secondVerification = $service->verifyRecipientEmail($issued->token, 'recipient@example.com');

    expect($secondVerification->id)->toBe($firstVerification->id);
    expect($secondVerification->email_verified_at?->format('Y-m-d H:i:s'))
        ->toBe('2026-05-01 10:01:00');
    expect($secondVerification->expires_at->equalTo($sentAt->addDays(3)))->toBeTrue();
    expect(GuestAccessGrant::query()->count())->toBe(1);
});

test('enforces three calendar day expiry at the exact boundary for verification and reads', function () {
    $sentAt = CarbonImmutable::parse('2026-03-07 09:30:15', 'UTC');
    $expiresAt = $sentAt->addDays(3);
    $this->travelTo($sentAt);

    $service = app(GuestAccessService::class);
    $issued = $service->issue('recipient@example.com', 'sample-document', 42);

    expect($issued->grant->expires_at->equalTo($expiresAt))->toBeTrue();
    expect($issued->grant->expires_at->timestamp - $issued->grant->sent_at->timestamp)
        ->toBe(3 * 24 * 60 * 60);

    $this->travelTo($expiresAt->subSecond());
    $service->verifyRecipientEmail($issued->token, 'recipient@example.com');
    expect($service->authorizeRead($issued->token, 'sample-document', 42)->id)
        ->toBe($issued->grant->id);

    $this->travelTo($expiresAt);
    expect(fn () => $service->authorizeRead($issued->token, 'sample-document', 42))
        ->toThrow(AuthorizationException::class);
    expect(fn () => $service->verifyRecipientEmail($issued->token, 'recipient@example.com'))
        ->toThrow(AuthorizationException::class);

    $this->travelTo($expiresAt->addSecond());
    expect(fn () => $service->authorizeRead($issued->token, 'sample-document', 42))
        ->toThrow(AuthorizationException::class);
});

test('expires after three local calendar days across a daylight saving transition', function () {
    $previousTimezone = date_default_timezone_get();
    date_default_timezone_set('America/New_York');
    config(['app.timezone' => 'America/New_York']);

    try {
        $sentAt = CarbonImmutable::parse('2026-03-07 09:30:15', 'America/New_York');
        $this->travelTo($sentAt);

        $issued = app(GuestAccessService::class)->issue(
            'recipient@example.com',
            'sample-document',
            42,
        );

        expect($issued->grant->sent_at->format('Y-m-d H:i:s P'))
            ->toBe('2026-03-07 09:30:15 -05:00');
        expect($issued->grant->expires_at->format('Y-m-d H:i:s P'))
            ->toBe('2026-03-10 09:30:15 -04:00');
        expect($issued->grant->expires_at->timestamp - $issued->grant->sent_at->timestamp)
            ->toBe(71 * 60 * 60);
    } finally {
        date_default_timezone_set($previousTimezone);
    }
});

test('denies verification of an expired or revoked grant without marking it verified', function () {
    $sentAt = CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC');
    $this->travelTo($sentAt);

    $service = app(GuestAccessService::class);
    $expired = $service->issue('expired@example.com', 'sample-document', 42);

    $this->travelTo($sentAt->addDays(3));
    expect(fn () => $service->verifyRecipientEmail($expired->token, 'expired@example.com'))
        ->toThrow(AuthorizationException::class);
    expect($expired->grant->fresh()?->email_verified_at)->toBeNull();

    $this->travelTo($sentAt);
    $revoked = $service->issue('revoked@example.com', 'sample-document', 42);

    $service->revoke($revoked->grant);

    expect(fn () => $service->verifyRecipientEmail($revoked->token, 'revoked@example.com'))
        ->toThrow(AuthorizationException::class);
    expect($revoked->grant->fresh()?->email_verified_at)->toBeNull();
});

test('revokes access idempotently and denies verification and reads after revocation', function () {
    $this->travelTo(CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC'));

    $service = app(GuestAccessService::class);
    $issued = $service->issue('recipient@example.com', 'sample-document', 42);
    $verifiedGrant = $service->verifyRecipientEmail($issued->token, 'recipient@example.com');

    expect(Gate::forUser(null)->allows(
        GuestAccessGrantPolicy::READ_ABILITY,
        [$verifiedGrant, 'sample-document', 42, $issued->token],
    ))->toBeTrue();

    $this->travelTo(CarbonImmutable::parse('2026-05-01 10:05:00', 'UTC'));
    $revoked = $service->revoke($verifiedGrant);

    expect($revoked->revoked_at?->format('Y-m-d H:i:s'))->toBe('2026-05-01 10:05:00');
    expect(fn () => $service->authorizeRead($issued->token, 'sample-document', 42))
        ->toThrow(AuthorizationException::class);
    expect(fn () => $service->verifyRecipientEmail($issued->token, 'recipient@example.com'))
        ->toThrow(AuthorizationException::class);
    expect(Gate::forUser(null)->allows(
        GuestAccessGrantPolicy::READ_ABILITY,
        [$verifiedGrant, 'sample-document', 42, $issued->token],
    ))->toBeFalse();

    $this->travelTo(CarbonImmutable::parse('2026-05-01 11:00:00', 'UTC'));
    $revokedAgain = $service->revoke($revoked);

    expect($revokedAgain->revoked_at?->format('Y-m-d H:i:s'))->toBe('2026-05-01 10:05:00');
    expect(GuestAccessGrant::query()->count())->toBe(1);
    expect(GuestAccessGrant::query()->find($issued->grant->id))->not->toBeNull();
});

test('rejects invalid email scope token and persistence inputs', function (string $email) {
    $this->travelTo(CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC'));

    expect(fn () => app(GuestAccessService::class)->issue($email, 'sample-document', 42))
        ->toThrow(InvalidArgumentException::class, 'The recipient email address must be a valid email address.');

    expect(GuestAccessGrant::query()->count())->toBe(0);
})->with([
    'empty' => '',
    'whitespace' => " \n\t ",
    'missing domain' => 'not-an-email',
    'header injection' => "recipient@example.com\r\nBcc: other@example.com",
    'too long' => str_repeat('a', 64).'@'.str_repeat('b', 189).'.com',
]);

test('rejects invalid scope and token inputs without persisting grants', function () {
    $this->travelTo(CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC'));

    $service = app(GuestAccessService::class);

    foreach (['', '   ', '../other', 'scope with spaces', str_repeat('a', 101), "scope\nother"] as $scopeType) {
        expect(fn () => $service->issue('recipient@example.com', $scopeType, 42))
            ->toThrow(InvalidArgumentException::class, 'The guest access scope is invalid.');
    }

    foreach ([0, -1] as $scopeId) {
        expect(fn () => $service->issue('recipient@example.com', 'sample-document', $scopeId))
            ->toThrow(InvalidArgumentException::class, 'The guest access scope is invalid.');
    }

    expect(GuestAccessGrant::query()->count())->toBe(0);

    foreach (['', 'abc', str_repeat('a', 63), str_repeat('a', 65), strtoupper(str_repeat('a', 64))] as $token) {
        expect(GuestAccessService::isValidTokenFormat($token))->toBeFalse();
        expect(fn () => $service->verifyRecipientEmail($token, 'recipient@example.com'))
            ->toThrow(InvalidArgumentException::class, 'The guest access token is invalid.');
        expect(fn () => $service->authorizeRead($token, 'sample-document', 42))
            ->toThrow(InvalidArgumentException::class, 'The guest access token is invalid.');
    }

    $issued = $service->issue('recipient@example.com', 'sample-document', 42);

    expect(fn () => $service->verifyRecipientEmail($issued->token, 'not-an-email'))
        ->toThrow(InvalidArgumentException::class);
    expect(fn () => $service->authorizeRead($issued->token, 'bad scope', 42))
        ->toThrow(InvalidArgumentException::class);
    expect(fn () => $service->authorizeRead($issued->token, 'sample-document', 0))
        ->toThrow(InvalidArgumentException::class);
    expect(fn () => $service->revoke(new GuestAccessGrant))
        ->toThrow(InvalidArgumentException::class, 'The guest access grant must be persisted.');
});

test('accepts boundary scope and email inputs', function () {
    $this->travelTo(CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC'));

    $scopeType = 'a'.str_repeat('b', GuestAccessService::MAX_SCOPE_TYPE_LENGTH - 1);
    $email = str_repeat('a', 64).'@'.str_repeat('b', 63).'.com';

    expect(strlen($email))->toBeLessThanOrEqual(GuestAccessService::MAX_EMAIL_LENGTH);
    expect(strlen($scopeType))->toBe(GuestAccessService::MAX_SCOPE_TYPE_LENGTH);

    $issued = app(GuestAccessService::class)->issue($email, $scopeType, PHP_INT_MAX);

    expect($issued->grant->recipient_email)->toBe(Str::lower($email));
    expect($issued->grant->scope_type)->toBe($scopeType);
    expect($issued->grant->scope_id)->toBe(PHP_INT_MAX);
});

test('denies cross-scope and cross-account read attempts while allowing the verified invited account', function () {
    $this->travelTo(CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC'));

    $otherAccount = User::factory()->create(['email' => 'other@example.com']);
    $invitedAccount = User::factory()->create(['email' => 'recipient@example.com']);
    $service = app(GuestAccessService::class);
    $issued = $service->issue('recipient@example.com', 'sample-document', 42);
    $grant = $service->verifyRecipientEmail($issued->token, 'recipient@example.com');

    expect(fn () => $service->authorizeRead($issued->token, 'other-document', 42))
        ->toThrow(AuthorizationException::class);
    expect(fn () => $service->authorizeRead($issued->token, 'sample-document', 43))
        ->toThrow(AuthorizationException::class);

    $this->actingAs($otherAccount);
    expect(fn () => $service->authorizeRead($issued->token, 'sample-document', 42))
        ->toThrow(AuthorizationException::class);

    $this->actingAs($invitedAccount);
    expect($service->authorizeRead($issued->token, 'sample-document', 42)->id)
        ->toBe($grant->id);

    Auth::logout();

    expect(Gate::forUser(null)->allows(
        GuestAccessGrantPolicy::READ_ABILITY,
        [$grant, 'sample-document', 42],
    ))->toBeFalse();
    expect(Gate::forUser(null)->allows(
        GuestAccessGrantPolicy::READ_ABILITY,
        [$grant, 'sample-document', 42, $issued->token],
    ))->toBeTrue();
    expect(Gate::forUser(null)->allows(
        GuestAccessGrantPolicy::READ_ABILITY,
        [$grant, 'sample-document', 42, str_repeat('a', GuestAccessService::TOKEN_LENGTH)],
    ))->toBeFalse();
    expect(Gate::forUser($otherAccount)->allows(
        GuestAccessGrantPolicy::READ_ABILITY,
        [$grant, 'sample-document', 42, $issued->token],
    ))->toBeFalse();
    expect(Gate::forUser($invitedAccount)->allows(
        GuestAccessGrantPolicy::READ_ABILITY,
        [$grant, 'sample-document', 42, $issued->token],
    ))->toBeTrue();
    expect(Gate::forUser($invitedAccount)->allows(
        GuestAccessGrantPolicy::READ_ABILITY,
        [$grant, 'sample-document', 43, $issued->token],
    ))->toBeFalse();
});

test('guest access is strictly read only and never authorizes attachments or writes', function () {
    $this->travelTo(CarbonImmutable::parse('2026-05-01 10:00:00', 'UTC'));

    $service = app(GuestAccessService::class);
    $issued = $service->issue('recipient@example.com', 'sample-document', 42);
    $grant = $service->verifyRecipientEmail($issued->token, 'recipient@example.com');
    $invitedAccount = User::factory()->create(['email' => 'recipient@example.com']);

    foreach ([null, $invitedAccount] as $actor) {
        expect(Gate::forUser($actor)->allows(
            GuestAccessGrantPolicy::WRITE_ABILITY,
            $grant,
        ))->toBeFalse();
        expect(Gate::forUser($actor)->allows(
            GuestAccessGrantPolicy::ACCESS_ATTACHMENTS_ABILITY,
            $grant,
        ))->toBeFalse();
        expect(Gate::forUser($actor)->allows('update', $grant))->toBeFalse();
        expect(Gate::forUser($actor)->allows('delete', $grant))->toBeFalse();
    }

    foreach (['write', 'update', 'delete', 'attach', 'storeAttachment', 'serveAttachment'] as $method) {
        expect(method_exists(GuestAccessService::class, $method))->toBeFalse();
    }
});

test('handles unknown valid token formats as unauthorized without leaking input', function () {
    $service = app(GuestAccessService::class);
    $unknownToken = str_repeat('a', GuestAccessService::TOKEN_LENGTH);

    $verifyException = null;

    try {
        $service->verifyRecipientEmail($unknownToken, 'recipient@example.com');
    } catch (AuthorizationException $exception) {
        $verifyException = $exception;
    }

    expect($verifyException)->toBeInstanceOf(AuthorizationException::class);
    expect($verifyException?->getMessage())
        ->toBe('Guest access is not authorized.')
        ->not->toContain($unknownToken)
        ->not->toContain('recipient@example.com');

    $readException = null;

    try {
        $service->authorizeRead($unknownToken, 'sample-document', 42);
    } catch (AuthorizationException $exception) {
        $readException = $exception;
    }

    expect($readException)->toBeInstanceOf(AuthorizationException::class);
    expect($readException?->getMessage())
        ->not->toContain($unknownToken)
        ->not->toContain('recipient@example.com');
});

test('supports factory states for framework integration tests', function () {
    $verified = GuestAccessGrant::factory()->verified()->create();
    $revoked = GuestAccessGrant::factory()->revoked()->create();

    expect($verified->hasVerifiedEmail())->toBeTrue();
    expect($verified->isActiveAt(now()))->toBeTrue();
    expect($revoked->isRevoked())->toBeTrue();
    expect($revoked->isActiveAt(now()))->toBeFalse();
});

test('keeps guest access generic without quotation invoice attachment templates or routes', function () {
    Mail::fake();
    Queue::fake();

    $accessClasses = collect(File::files(app_path('Domain/Access')))
        ->map(fn ($file) => $file->getFilenameWithoutExtension())
        ->sort()
        ->values()
        ->all();

    expect($accessClasses)->toBe([
        'GuestAccessGrant',
        'GuestAccessService',
        'IssuedGuestAccess',
    ]);

    expect(is_dir(resource_path('views/guest')))->toBeFalse();
    expect(is_dir(resource_path('views/pdf')))->toBeFalse();
    expect(is_dir(app_path('Http/Controllers/Guest')))->toBeFalse();
    expect(Schema::hasTable('attachments'))->toBeFalse();
    expect(Schema::hasTable('quotations'))->toBeFalse();
    expect(Schema::hasTable('invoices'))->toBeFalse();
    expect(Schema::hasTable('projects'))->toBeFalse();
    expect(Schema::hasColumn('guest_access_grants', 'quotation_id'))->toBeFalse();
    expect(Schema::hasColumn('guest_access_grants', 'invoice_id'))->toBeFalse();
    expect(Schema::hasColumn('guest_access_grants', 'attachment_id'))->toBeFalse();

    $guestRoutes = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($route) => preg_match('/guest/i', $route->uri()) === 1
            || preg_match('/guest/i', (string) $route->getName()) === 1);

    expect($guestRoutes)->toBeEmpty();

    $service = app(GuestAccessService::class);
    $service->issue('recipient@example.com', 'sample-document', 42);

    Mail::assertNothingSent();
    Queue::assertNothingPushed();

    $this->get('/guest/access')->assertNotFound();
    $this->get('/guest/access/attachments')->assertNotFound();
    $this->get('/guest/quotations/1')->assertNotFound();
    $this->get('/guest/invoices/1')->assertNotFound();
    $this->get('/quotations/1/pdf')->assertNotFound();
    $this->get('/invoices/1/pdf')->assertNotFound();
});
