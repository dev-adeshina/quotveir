<?php

namespace App\Policies;

use App\Models\ClientProfile;
use App\Models\User;

class ClientProfilePolicy
{
    public function view(User $user, ClientProfile $clientProfile): bool
    {
        return $this->ownsProfile($user, $clientProfile);
    }

    public function update(User $user, ClientProfile $clientProfile): bool
    {
        return $this->ownsProfile($user, $clientProfile);
    }

    private function ownsProfile(User $user, ClientProfile $clientProfile): bool
    {
        return (int) $clientProfile->user_id === (int) $user->getKey();
    }
}
