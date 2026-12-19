<?php

namespace App\Domain\ServiceRequests;

use App\Exceptions\TransactionalMailException;
use App\Mail\TransactionalMailer;
use App\Models\ClientProfile;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Exception\InvalidArgumentException as SymfonyInvalidArgumentException;
use Symfony\Component\Mime\Exception\RfcComplianceException;

class CreateServiceRequest
{
    public const IDEMPOTENCY_WINDOW_MINUTES = 60;

    public function __construct(private readonly TransactionalMailer $mailer) {}

    /**
     * @throws AuthorizationException
     * @throws InvalidArgumentException
     */
    public function handle(
        User $user,
        string $title,
        string $providerEmail,
        string $requestedDocument,
        string $description,
    ): ServiceRequest {
        $title = $this->normalizeText($title, 'title', ServiceRequest::MAX_TITLE_LENGTH);
        $description = $this->normalizeText($description, 'description', ServiceRequest::MAX_DESCRIPTION_LENGTH);
        $providerEmail = $this->normalizeProviderEmail($providerEmail);
        $requestedDocument = $this->normalizeRequestedDocument($requestedDocument);

        $serviceRequest = DB::transaction(function () use (
            $user,
            $title,
            $providerEmail,
            $requestedDocument,
            $description,
        ): ServiceRequest {
            $account = User::query()
                ->lockForUpdate()
                ->whereKey($user->getKey())
                ->firstOrFail();

            $clientProfile = ClientProfile::query()
                ->lockForUpdate()
                ->where('user_id', $account->getKey())
                ->first();

            if (! $clientProfile instanceof ClientProfile) {
                throw new AuthorizationException('A client profile is required to create a service request.');
            }

            $duplicate = ServiceRequest::query()
                ->lockForUpdate()
                ->where('client_profile_id', $clientProfile->getKey())
                ->where('provider_email', $providerEmail)
                ->where('requested_document', $requestedDocument)
                ->where('title', $title)
                ->where('description', $description)
                ->where(
                    'invited_at',
                    '>=',
                    now()->subMinutes(self::IDEMPOTENCY_WINDOW_MINUTES),
                )
                ->first();

            if ($duplicate instanceof ServiceRequest) {
                return $duplicate;
            }

            return ServiceRequest::query()->create([
                'client_profile_id' => $clientProfile->getKey(),
                'provider_email' => $providerEmail,
                'requested_document' => $requestedDocument,
                'title' => $title,
                'description' => $description,
                'invited_at' => now(),
            ]);
        });

        if ($serviceRequest->wasRecentlyCreated) {
            $this->sendInvitation($serviceRequest, $user);
        }

        return $serviceRequest;
    }

    /**
     * @throws InvalidArgumentException
     */
    private function normalizeText(string $value, string $label, int $maximumLength): string
    {
        $value = trim($value);

        if ($value === ''
            || mb_strlen($value) > $maximumLength
            || preg_match('/[\x00-\x1F\x7F]/', $value) === 1) {
            throw new InvalidArgumentException("The service request {$label} is invalid.");
        }

        return $value;
    }

    /**
     * @throws InvalidArgumentException
     */
    private function normalizeProviderEmail(string $providerEmail): string
    {
        $providerEmail = trim($providerEmail);

        if ($providerEmail === ''
            || strlen($providerEmail) > ServiceRequest::MAX_PROVIDER_EMAIL_LENGTH
            || preg_match('/[\x00-\x1F\x7F]/', $providerEmail) === 1
            || filter_var($providerEmail, FILTER_VALIDATE_EMAIL) === false) {
            throw new InvalidArgumentException('The provider email address is invalid.');
        }

        try {
            new Address($providerEmail);
        } catch (RfcComplianceException|SymfonyInvalidArgumentException) {
            throw new InvalidArgumentException('The provider email address is invalid.');
        }

        return Str::lower($providerEmail);
    }

    /**
     * @throws InvalidArgumentException
     */
    private function normalizeRequestedDocument(string $requestedDocument): string
    {
        $requestedDocument = trim($requestedDocument);

        if (! in_array($requestedDocument, ServiceRequest::DOCUMENTS, true)) {
            throw new InvalidArgumentException('The requested document is invalid.');
        }

        return $requestedDocument;
    }

    private function sendInvitation(ServiceRequest $serviceRequest, User $client): void
    {
        $documentLabel = $serviceRequest->isQuotationRequest() ? 'quotation' : 'invoice';
        $clientName = Str::limit($client->name, 80);
        $subject = "New {$documentLabel} request from {$clientName}";
        $requestUrl = route('provider.requests', ['request' => $serviceRequest->getKey()]);

        $body = implode("\n", [
            "{$clientName} invited you to provide a {$documentLabel} on Quotveir.",
            '',
            "Request: {$serviceRequest->title}",
            "Details: {$serviceRequest->description}",
            '',
            "Sign in with {$serviceRequest->provider_email} to view the request: {$requestUrl}",
            '',
            'This is a no-reply notification. Sign in to Quotveir to respond.',
        ]);

        try {
            $this->mailer->send($serviceRequest->provider_email, $subject, $body);
        } catch (TransactionalMailException|InvalidArgumentException) {
            Log::warning('The service request invitation email could not be sent.', [
                'service_request_id' => $serviceRequest->getKey(),
            ]);
        }
    }
}
