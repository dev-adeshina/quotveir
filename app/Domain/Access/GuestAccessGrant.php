<?php

namespace App\Domain\Access;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Database\Factories\Domain\Access\GuestAccessGrantFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $recipient_email
 * @property string $token_hash
 * @property string $scope_type
 * @property int $scope_id
 * @property CarbonImmutable $sent_at
 * @property CarbonImmutable $expires_at
 * @property CarbonImmutable|null $email_verified_at
 * @property CarbonImmutable|null $revoked_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable([
    'recipient_email',
    'token_hash',
    'scope_type',
    'scope_id',
    'sent_at',
    'expires_at',
    'email_verified_at',
    'revoked_at',
])]
#[Hidden(['token_hash'])]
class GuestAccessGrant extends Model
{
    /** @use HasFactory<GuestAccessGrantFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'scope_id' => 'integer',
            'sent_at' => 'immutable_datetime',
            'expires_at' => 'immutable_datetime',
            'email_verified_at' => 'immutable_datetime',
            'revoked_at' => 'immutable_datetime',
        ];
    }

    public function isExpiredAt(CarbonInterface $at): bool
    {
        return $at->greaterThanOrEqualTo($this->expires_at);
    }

    public function isRevoked(): bool
    {
        return $this->revoked_at !== null;
    }

    public function hasVerifiedEmail(): bool
    {
        return $this->email_verified_at !== null;
    }

    public function isActiveAt(CarbonInterface $at): bool
    {
        return ! $this->isRevoked() && ! $this->isExpiredAt($at);
    }

    public function allowsReadAt(CarbonInterface $at): bool
    {
        return $this->hasVerifiedEmail() && $this->isActiveAt($at);
    }
}
