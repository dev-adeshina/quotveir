<?php

namespace App\Policies;

use App\Models\ProviderProfile;
use App\Models\User;

class ProviderProfilePolicy
{
    public function view(User $user, ProviderProfile $providerProfile): bool
    {
        return $this->ownsProfile($user, $providerProfile);
    }

    public function update(User $user, ProviderProfile $providerProfile): bool
    {
        return $this->ownsProfile($user, $providerProfile);
    }

    private function ownsProfile(User $user, ProviderProfile $providerProfile): bool
    {
        return (int) $providerProfile->user_id === (int) $user->getKey();
    }
}
