<?php

namespace App\Http\Controllers\ServiceRequests;

use App\Domain\ServiceRequests\CreateServiceRequest;
use App\Domain\ServiceRequests\ServiceRequest;
use App\Http\Controllers\Controller;
use App\Http\Requests\ServiceRequests\StoreServiceRequestRequest;
use App\Models\ClientProfile;
use App\Models\User;
use App\Policies\ServiceRequestPolicy;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ServiceRequestController extends Controller
{
    public function clientDashboard(Request $request): Response
    {
        return $this->dashboard($request, User::ROLE_CLIENT);
    }

    public function providerDashboard(Request $request): Response
    {
        return $this->dashboard($request, User::ROLE_PROVIDER);
    }

    public function clientIndex(Request $request): Response
    {
        return $this->index($request, User::ROLE_CLIENT);
    }

    public function providerIndex(Request $request): Response
    {
        return $this->index($request, User::ROLE_PROVIDER);
    }

    public function store(
        StoreServiceRequestRequest $request,
        CreateServiceRequest $createServiceRequest,
    ): RedirectResponse {
        $user = $this->authenticatedUser($request);
        $validated = $request->validated();

        $serviceRequest = $createServiceRequest->handle(
            $user,
            (string) $validated['title'],
            (string) $validated['provider_email'],
            (string) $validated['requested_document'],
            (string) $validated['description'],
        );

        return redirect()->route('client.requests', ['request' => $serviceRequest->getKey()])
            ->with('status', 'service-request-created');
    }

    private function dashboard(Request $request, string $role): Response
    {
        $user = $this->authenticatedUser($request);

        return Inertia::render(
            $role === User::ROLE_CLIENT ? 'client/dashboard' : 'provider/dashboard',
            [
                'requests' => $this->serializeRequests(
                    $this->scopedRequests($user, $role),
                ),
            ],
        );
    }

    private function index(Request $request, string $role): Response
    {
        $user = $this->authenticatedUser($request);
        $isClient = $role === User::ROLE_CLIENT;
        $requests = $this->scopedRequests($user, $role);
        $serviceRequest = null;
        $requestId = $request->query('request');

        if (is_string($requestId) && $requestId !== '') {
            $selected = ServiceRequest::query()
                ->with('clientProfile')
                ->find((int) $requestId);

            if (! $selected instanceof ServiceRequest) {
                abort(404);
            }

            $ability = $isClient
                ? ServiceRequestPolicy::VIEW_AS_CLIENT_ABILITY
                : ServiceRequestPolicy::VIEW_AS_PROVIDER_ABILITY;

            if (! $user->can($ability, $selected)) {
                abort(403);
            }

            $serviceRequest = $this->serialize($selected);
        }

        $view = $request->query('view');
        $viewName = $serviceRequest !== null
            ? 'detail'
            : ($isClient && $view === 'create' ? 'create' : 'list');

        return Inertia::render('workspace', [
            'pageKey' => $isClient ? 'client-requests' : 'provider-requests',
            'view' => $viewName,
            'requests' => $this->serializeRequests($requests),
            'serviceRequest' => $serviceRequest,
        ]);
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(403);
        }

        return $user;
    }

    /**
     * @return Collection<int, ServiceRequest>
     */
    private function scopedRequests(User $user, string $role): Collection
    {
        $query = ServiceRequest::query()
            ->with('clientProfile')
            ->orderByDesc('invited_at')
            ->orderByDesc('id');

        if ($role === User::ROLE_CLIENT) {
            $query->where('client_profile_id', $user->clientProfile?->getKey() ?? 0);
        } else {
            $query->where(
                'provider_email',
                Str::lower(trim((string) $user->email)),
            );
        }

        /** @var Collection<int, ServiceRequest> $requests */
        $requests = $query->get();

        return $requests;
    }

    /**
     * @param  Collection<int, ServiceRequest>  $requests
     * @return array<int, array<string, mixed>>
     */
    private function serializeRequests(Collection $requests): array
    {
        return $requests
            ->map(fn (ServiceRequest $item): array => $this->serialize($item))
            ->all();
    }

    /**
     * @return array<string, mixed>
     */
    private function serialize(ServiceRequest $serviceRequest): array
    {
        $clientProfile = $serviceRequest->relationLoaded('clientProfile')
            ? $serviceRequest->getRelation('clientProfile')
            : $serviceRequest->clientProfile()->first();

        return [
            'id' => $serviceRequest->getKey(),
            'reference' => 'SR-'.$serviceRequest->getKey(),
            'title' => $serviceRequest->title,
            'description' => $serviceRequest->description,
            'requestedDocument' => $serviceRequest->isQuotationRequest() ? 'Quotation' : 'Invoice',
            'providerEmail' => $serviceRequest->provider_email,
            'client' => $clientProfile instanceof ClientProfile ? $clientProfile->name : '',
            'invitedAt' => $serviceRequest->invited_at->toIso8601String(),
        ];
    }
}
