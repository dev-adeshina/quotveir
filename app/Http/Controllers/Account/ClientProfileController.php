<?php

namespace App\Http\Controllers\Account;

use App\Domain\Accounts\ManageProfiles;
use App\Http\Controllers\Controller;
use App\Http\Requests\Account\StoreClientProfileRequest;
use App\Http\Requests\Account\UpdateClientProfileRequest;
use App\Models\ClientProfile;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;

class ClientProfileController extends Controller
{
    public function store(StoreClientProfileRequest $request, ManageProfiles $manageProfiles): RedirectResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        $validated = $request->validated();

        try {
            $manageProfiles->createClientProfile($user, (string) $validated['name']);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'name' => 'A client profile already exists for this account.',
            ]);
        }

        return redirect()->route('dashboard.profiles')
            ->with('status', 'client-profile-saved');
    }

    public function update(
        UpdateClientProfileRequest $request,
        ClientProfile $clientProfile,
        ManageProfiles $manageProfiles,
    ): RedirectResponse {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        $validated = $request->validated();

        $manageProfiles->updateClientProfile(
            $user,
            $clientProfile,
            (string) $validated['name'],
        );

        return redirect()->route('dashboard.profiles')
            ->with('status', 'client-profile-saved');
    }
}
