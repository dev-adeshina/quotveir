<?php

namespace App\Domain\Access;

use App\Models\User;
use App\Policies\GuestAccessGrantPolicy;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Contracts\Auth\Access\Gate;
use Illuminate\Contracts\Auth\Factory as AuthFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Exception\InvalidArgumentException as SymfonyInvalidArgumentException;
use Symfony\Component\Mime\Exception\RfcComplianceException;

class GuestAccessService
{
    public const EXPIRY_CALENDAR_DAYS = 3;

    public const TOKEN_BYTES = 32;

    public const TOKEN_LENGTH = 64;

    public const MAX_EMAIL_LENGTH = 254;

    public const MAX_SCOPE_TYPE_LENGTH = 100;

    public function __construct(
        private readonly Gate $gate,
        private readonly AuthFactory $auth,
    ) {}

    /**
     * @throws InvalidArgumentException
     */
    public function issue(string $recipientEmail, string $scopeType, int $scopeId): IssuedGuestAccess
    {
        $recipientEmail = $this->normalizeRecipientEmail($recipientEmail);
        $scopeType = $this->normalizeScopeType($scopeType);
        $this->assertValidScopeId($scopeId);

        $token = bin2hex(random_bytes(self::TOKEN_BYTES));
        $sentAt = $this->currentTime();

        $grant = GuestAccessGrant::query()->create([
            'recipient_email' => $recipientEmail,
            'token_hash' => $this->hashToken($token),
            'scope_type' => $scopeType,
            'scope_id' => $scopeId,
            'sent_at' => $sentAt,
            'expires_at' => $this->calculateExpiresAt($sentAt),
        ]);

        return new IssuedGuestAccess($grant, $token);
    }

    /**
     * @throws InvalidArgumentException
     * @throws AuthorizationException
     */
    public function verifyRecipientEmail(
        #[\SensitiveParameter] string $token,
        string $recipientEmail,
    ): GuestAccessGrant {
        $this->assertValidToken($token);
        $recipientEmail = $this->normalizeRecipientEmail($recipientEmail);

        return DB::transaction(function () use ($token, $recipientEmail): GuestAccessGrant {
            $grant = $this->findByTokenHash($token, lock: true);
            $now = $this->currentTime();

            if (! $grant instanceof GuestAccessGrant
                || ! hash_equals($grant->recipient_email, $recipientEmail)
                || ! $grant->isActiveAt($now)) {
                throw new AuthorizationException('Guest access is not authorized.');
            }

            if (! $grant->hasVerifiedEmail()) {
                $grant->forceFill(['email_verified_at' => $now])->save();
            }

            return $grant->refresh();
        });
    }

    /**
     * @throws InvalidArgumentException
     */
    public function revoke(GuestAccessGrant $grant): GuestAccessGrant
    {
        if (! $grant->exists || (int) $grant->getKey() < 1) {
            throw new InvalidArgumentException('The guest access grant must be persisted.');
        }

        return DB::transaction(function () use ($grant): GuestAccessGrant {
            $lockedGrant = GuestAccessGrant::query()
                ->lockForUpdate()
                ->find($grant->getKey());

            if (! $lockedGrant instanceof GuestAccessGrant) {
                throw new InvalidArgumentException('The guest access grant must be persisted.');
            }

            if (! $lockedGrant->isRevoked()) {
                $lockedGrant->forceFill(['revoked_at' => $this->currentTime()])->save();
            }

            return $lockedGrant->refresh();
        });
    }

    /**
     * @throws InvalidArgumentException
     * @throws AuthorizationException
     */
    public function authorizeRead(
        #[\SensitiveParameter] string $token,
        string $scopeType,
        int $scopeId,
    ): GuestAccessGrant {
        $this->assertValidToken($token);
        $scopeType = $this->normalizeScopeType($scopeType);
        $this->assertValidScopeId($scopeId);

        return DB::transaction(function () use ($token, $scopeType, $scopeId): GuestAccessGrant {
            $grant = $this->findByTokenHash($token, lock: true);

            if (! $grant instanceof GuestAccessGrant) {
                throw new AuthorizationException('Guest access is not authorized.');
            }

            $authenticatedUser = $this->auth->guard()->user();
            $actor = $authenticatedUser instanceof User ? $authenticatedUser : null;

            $this->gate
                ->forUser($actor)
                ->authorize(GuestAccessGrantPolicy::READ_ABILITY, [
                    $grant,
                    $scopeType,
                    $scopeId,
                    $token,
                ]);

            return $grant;
        });
    }

    public static function isValidTokenFormat(string $token): bool
    {
        return strlen($token) === self::TOKEN_LENGTH
            && preg_match('/\A[0-9a-f]{64}\z/', $token) === 1;
    }

    private function calculateExpiresAt(CarbonInterface $sentAt): CarbonImmutable
    {
        return CarbonImmutable::instance($sentAt)
            ->addDays(self::EXPIRY_CALENDAR_DAYS);
    }

    private function currentTime(): CarbonImmutable
    {
        $timezone = config('app.timezone');

        if (! is_string($timezone) || $timezone === '') {
            $timezone = 'UTC';
        }

        return CarbonImmutable::instance(now())
            ->setTimezone($timezone)
            ->startOfSecond();
    }

    private function findByTokenHash(
        #[\SensitiveParameter] string $token,
        bool $lock = false,
    ): ?GuestAccessGrant {
        $query = GuestAccessGrant::query()
            ->where('token_hash', $this->hashToken($token));

        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->first();
    }

    private function hashToken(#[\SensitiveParameter] string $token): string
    {
        return hash('sha256', $token);
    }

    /**
     * @throws InvalidArgumentException
     */
    private function assertValidToken(#[\SensitiveParameter] string $token): void
    {
        if (! self::isValidTokenFormat($token)) {
            throw new InvalidArgumentException('The guest access token is invalid.');
        }
    }

    /**
     * @throws InvalidArgumentException
     */
    private function normalizeRecipientEmail(string $recipientEmail): string
    {
        $recipientEmail = trim($recipientEmail);

        if ($recipientEmail === ''
            || strlen($recipientEmail) > self::MAX_EMAIL_LENGTH
            || preg_match('/[\x00-\x1F\x7F]/', $recipientEmail) === 1
            || filter_var($recipientEmail, FILTER_VALIDATE_EMAIL) === false) {
            throw new InvalidArgumentException('The recipient email address must be a valid email address.');
        }

        try {
            new Address($recipientEmail);
        } catch (RfcComplianceException|SymfonyInvalidArgumentException) {
            throw new InvalidArgumentException('The recipient email address must be a valid email address.');
        }

        return Str::lower($recipientEmail);
    }

    /**
     * @throws InvalidArgumentException
     */
    private function normalizeScopeType(string $scopeType): string
    {
        $scopeType = trim($scopeType);

        if ($scopeType === ''
            || strlen($scopeType) > self::MAX_SCOPE_TYPE_LENGTH
            || preg_match('/\A[A-Za-z0-9][A-Za-z0-9._-]*\z/', $scopeType) !== 1) {
            throw new InvalidArgumentException('The guest access scope is invalid.');
        }

        return $scopeType;
    }

    /**
     * @throws InvalidArgumentException
     */
    private function assertValidScopeId(int $scopeId): void
    {
        if ($scopeId < 1) {
            throw new InvalidArgumentException('The guest access scope is invalid.');
        }
    }
}
