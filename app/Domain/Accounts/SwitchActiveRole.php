<?php

namespace App\Domain\Accounts;

use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class SwitchActiveRole
{
    public function switchTo(User $user, string $role): User
    {
        if (! in_array($role, User::ROLES, true)) {
            throw new InvalidArgumentException('The requested role is invalid.');
        }

        return DB::transaction(function () use ($user, $role): User {
            $account = User::query()
                ->lockForUpdate()
                ->whereKey($user->getKey())
                ->firstOrFail();

            if (! $account->hasProfileForRole($role)) {
                throw new AuthorizationException('The requested role is not available for this account.');
            }

            if ($account->active_role !== $role) {
                $account->forceFill(['active_role' => $role])->save();
            }

            return $account->refresh();
        });
    }
}
