<?php

namespace App\Http\Middleware;

use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $account = $user instanceof User ? $user : null;

        if ($account !== null) {
            $account->loadMissing(['clientProfile', 'providerProfile']);
        }

        $clientProfile = $account?->clientProfile;
        $providerProfile = $account?->providerProfile;

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $account?->only(['id', 'name', 'email']),
                'activeRole' => $account?->active_role,
                'clientProfile' => $clientProfile === null ? null : [
                    'id' => $clientProfile->id,
                    'name' => $clientProfile->name,
                ],
                'providerProfile' => $providerProfile === null ? null : [
                    'id' => $providerProfile->id,
                    'businessName' => $providerProfile->business_name,
                ],
            ],
            'status' => fn (): ?string => $request->session()->get('status'),
        ];
    }
}
