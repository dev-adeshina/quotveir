<?php

namespace App\Http\Controllers\Account;

use App\Domain\Accounts\ManageProfiles;
use App\Http\Controllers\Controller;
use App\Http\Requests\Account\StoreProviderProfileRequest;
use App\Http\Requests\Account\UpdateProviderProfileRequest;
use App\Models\ProviderProfile;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;

class ProviderProfileController extends Controller
{
    public function store(StoreProviderProfileRequest $request, ManageProfiles $manageProfiles): RedirectResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        $validated = $request->validated();

        try {
            $manageProfiles->createProviderProfile(
                $user,
                (string) $validated['business_name'],
            );
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'business_name' => 'A provider business profile already exists for this account.',
            ]);
        }

        return redirect()->route('provider.dashboard.business-profile')
            ->with('status', 'provider-profile-saved');
    }

    public function update(
        UpdateProviderProfileRequest $request,
        ProviderProfile $providerProfile,
        ManageProfiles $manageProfiles,
    ): RedirectResponse {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        $validated = $request->validated();

        $manageProfiles->updateProviderProfile(
            $user,
            $providerProfile,
            (string) $validated['business_name'],
        );

        return redirect()->route('provider.dashboard.business-profile')
            ->with('status', 'provider-profile-saved');
    }
}
