<?php

namespace Database\Factories\Domain\ServiceRequests;

use App\Domain\ServiceRequests\ServiceRequest;
use App\Models\ClientProfile;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ServiceRequest>
 */
class ServiceRequestFactory extends Factory
{
    protected $model = ServiceRequest::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'client_profile_id' => ClientProfile::factory(),
            'provider_email' => fake()->unique()->safeEmail(),
            'requested_document' => ServiceRequest::DOCUMENT_QUOTATION,
            'title' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'invited_at' => now(),
        ];
    }

    public function forProviderEmail(string $providerEmail): static
    {
        return $this->state(fn (array $attributes): array => [
            'provider_email' => Str::lower($providerEmail),
        ]);
    }

    public function requestingInvoice(): static
    {
        return $this->state(fn (array $attributes): array => [
            'requested_document' => ServiceRequest::DOCUMENT_INVOICE,
        ]);
    }
}
