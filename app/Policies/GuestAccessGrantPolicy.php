<?php

namespace App\Policies;

use App\Domain\Access\GuestAccessGrant;
use App\Models\User;
use Illuminate\Support\Str;

class GuestAccessGrantPolicy
{
    public const READ_ABILITY = 'read';

    public const WRITE_ABILITY = 'write';

    public const ACCESS_ATTACHMENTS_ABILITY = 'accessAttachments';

    public function read(
        ?User $user,
        GuestAccessGrant $grant,
        string $scopeType,
        int $scopeId,
        #[\SensitiveParameter] string $token = '',
    ): bool {
        if (! $grant->exists || $grant->getKey() === null) {
            return false;
        }

        $persistedGrant = $grant->newQuery()
            ->lockForUpdate()
            ->find($grant->getKey());

        if (! $persistedGrant instanceof GuestAccessGrant) {
            return false;
        }

        $grant = $persistedGrant;

        if (! hash_equals($grant->token_hash, hash('sha256', $token))) {
            return false;
        }

        if ($user !== null && ! hash_equals($grant->recipient_email, Str::lower(trim($user->email)))) {
            return false;
        }

        return $grant->scope_type === $scopeType
            && $grant->scope_id === $scopeId
            && $grant->allowsReadAt(now());
    }

    public function write(?User $user, GuestAccessGrant $grant): bool
    {
        return false;
    }

    public function accessAttachments(?User $user, GuestAccessGrant $grant): bool
    {
        return false;
    }
}
