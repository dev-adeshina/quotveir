<?php

namespace App\Http\Controllers\Account;

use App\Domain\Accounts\SwitchActiveRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Account\SwitchActiveRoleRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;

class ActiveRoleController extends Controller
{
    public function store(SwitchActiveRoleRequest $request, SwitchActiveRole $switchActiveRole): RedirectResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        $validated = $request->validated();
        $role = (string) $validated['role'];

        $switchActiveRole->switchTo($user, $role);

        return redirect()->route(
            $role === User::ROLE_CLIENT ? 'client.dashboard' : 'provider.dashboard',
        );
    }
}
