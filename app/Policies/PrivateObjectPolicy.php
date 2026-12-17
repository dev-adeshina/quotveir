<?php

namespace App\Policies;

use App\Models\User;
use App\Storage\PrivateObjectStorage;

class PrivateObjectPolicy
{
    public const ACCESS_ABILITY = 'access-private-object';

    public function access(User $user, string $storageKey): bool
    {
        if (! PrivateObjectStorage::isValidStorageKey($storageKey)) {
            return false;
        }

        if (preg_match('#^owners/([1-9][0-9]*)/#', $storageKey, $matches) !== 1) {
            return false;
        }

        return (int) $matches[1] === (int) $user->getKey();
    }
}
