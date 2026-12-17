<?php

namespace Database\Factories\Domain\Access;

use App\Domain\Access\GuestAccessGrant;
use App\Domain\Access\GuestAccessService;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GuestAccessGrant>
 */
class GuestAccessGrantFactory extends Factory
{
    protected $model = GuestAccessGrant::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $sentAt = now()->startOfSecond();

        return [
            'recipient_email' => fake()->safeEmail(),
            'token_hash' => hash('sha256', bin2hex(random_bytes(GuestAccessService::TOKEN_BYTES))),
            'scope_type' => 'sample-document',
            'scope_id' => fake()->numberBetween(1, 100000),
            'sent_at' => $sentAt,
            'expires_at' => $sentAt->copy()->addDays(GuestAccessService::EXPIRY_CALENDAR_DAYS),
            'email_verified_at' => null,
            'revoked_at' => null,
        ];
    }

    public function verified(): static
    {
        return $this->state(fn (): array => [
            'email_verified_at' => now()->startOfSecond(),
        ]);
    }

    public function revoked(): static
    {
        return $this->state(fn (): array => [
            'revoked_at' => now()->startOfSecond(),
        ]);
    }
}
