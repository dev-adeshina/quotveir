<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function view(User $user, User $account): bool
    {
        return $user->is($account);
    }
}
