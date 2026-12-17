<?php

namespace App\Domain\Access;

final readonly class IssuedGuestAccess
{
    public function __construct(
        public GuestAccessGrant $grant,
        #[\SensitiveParameter] public string $token,
    ) {}
}
