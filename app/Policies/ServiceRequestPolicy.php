<?php

namespace App\Policies;

use App\Domain\ServiceRequests\ServiceRequest;
use App\Models\User;
use Illuminate\Support\Str;

class ServiceRequestPolicy
{
    public const VIEW_AS_CLIENT_ABILITY = 'viewAsClient';

    public const VIEW_AS_PROVIDER_ABILITY = 'viewAsProvider';

    public function viewAny(User $user): bool
    {
        return $user->clientProfile()->exists() || $user->providerProfile()->exists();
    }

    public function view(User $user, ServiceRequest $serviceRequest): bool
    {
        return $this->viewAsClient($user, $serviceRequest)
            || $this->viewAsProvider($user, $serviceRequest);
    }

    public function viewAsClient(User $user, ServiceRequest $serviceRequest): bool
    {
        $clientProfile = $serviceRequest->clientProfile;

        return $clientProfile !== null
            && (int) $clientProfile->user_id === (int) $user->getKey()
            && $user->clientProfile()->exists();
    }

    public function viewAsProvider(User $user, ServiceRequest $serviceRequest): bool
    {
        return hash_equals(
            Str::lower(trim($serviceRequest->provider_email)),
            Str::lower(trim($user->email)),
        ) && $user->providerProfile()->exists();
    }

    public function create(User $user): bool
    {
        return $user->clientProfile()->exists();
    }

    public function update(User $user, ServiceRequest $serviceRequest): bool
    {
        return false;
    }

    public function delete(User $user, ServiceRequest $serviceRequest): bool
    {
        return false;
    }

    public function restore(User $user, ServiceRequest $serviceRequest): bool
    {
        return false;
    }

    public function forceDelete(User $user, ServiceRequest $serviceRequest): bool
    {
        return false;
    }
}
