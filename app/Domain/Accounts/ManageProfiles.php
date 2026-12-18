<?php

namespace App\Domain\Accounts;

use App\Models\ClientProfile;
use App\Models\ProviderProfile;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

class ManageProfiles
{
    private const MAX_NAME_LENGTH = 255;

    public function createClientProfile(User $user, string $name): ClientProfile
    {
        $name = $this->normalizeName($name, 'client profile name');

        return DB::transaction(function () use ($user, $name): ClientProfile {
            $account = User::query()
                ->lockForUpdate()
                ->whereKey($user->getKey())
                ->firstOrFail();

            if ($account->clientProfile()->exists()) {
                throw ValidationException::withMessages([
                    'name' => 'A client profile already exists for this account.',
                ]);
            }

            $clientProfile = $account->clientProfile()->create([
                'name' => $name,
            ]);

            if ($account->active_role === null) {
                $account->forceFill(['active_role' => User::ROLE_CLIENT])->save();
            }

            return $clientProfile;
        });
    }

    public function updateClientProfile(
        User $user,
        ClientProfile $clientProfile,
        string $name,
    ): ClientProfile {
        $this->assertOwnedBy($user, $clientProfile);
        $name = $this->normalizeName($name, 'client profile name');

        return DB::transaction(function () use ($clientProfile, $name): ClientProfile {
            $lockedProfile = ClientProfile::query()
                ->lockForUpdate()
                ->whereKey($clientProfile->getKey())
                ->firstOrFail();

            $lockedProfile->forceFill(['name' => $name])->save();

            return $lockedProfile->refresh();
        });
    }

    public function createProviderProfile(User $user, string $businessName): ProviderProfile
    {
        $businessName = $this->normalizeName($businessName, 'business name');

        return DB::transaction(function () use ($user, $businessName): ProviderProfile {
            $account = User::query()
                ->lockForUpdate()
                ->whereKey($user->getKey())
                ->firstOrFail();

            if ($account->providerProfile()->exists()) {
                throw ValidationException::withMessages([
                    'business_name' => 'A provider business profile already exists for this account.',
                ]);
            }

            $providerProfile = $account->providerProfile()->create([
                'business_name' => $businessName,
            ]);

            if ($account->active_role === null) {
                $account->forceFill(['active_role' => User::ROLE_PROVIDER])->save();
            }

            return $providerProfile;
        });
    }

    public function updateProviderProfile(
        User $user,
        ProviderProfile $providerProfile,
        string $businessName,
    ): ProviderProfile {
        $this->assertOwnedBy($user, $providerProfile);
        $businessName = $this->normalizeName($businessName, 'business name');

        return DB::transaction(function () use ($providerProfile, $businessName): ProviderProfile {
            $lockedProfile = ProviderProfile::query()
                ->lockForUpdate()
                ->whereKey($providerProfile->getKey())
                ->firstOrFail();

            $lockedProfile->forceFill(['business_name' => $businessName])->save();

            return $lockedProfile->refresh();
        });
    }

    private function normalizeName(string $value, string $label): string
    {
        $value = trim($value);

        if ($value === '' || mb_strlen($value) > self::MAX_NAME_LENGTH) {
            throw new InvalidArgumentException("The {$label} is invalid.");
        }

        return $value;
    }

    private function assertOwnedBy(User $user, ClientProfile|ProviderProfile $profile): void
    {
        if ((int) $profile->user_id !== (int) $user->getKey()) {
            throw new AuthorizationException('This profile is not available for this account.');
        }
    }
}
