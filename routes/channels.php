<?php

use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('test.{userId}', function (User $user, string $userId): bool {
    if (preg_match('/\A[1-9][0-9]*\z/', $userId) !== 1) {
        return false;
    }

    return (int) $user->getKey() === (int) $userId;
});
