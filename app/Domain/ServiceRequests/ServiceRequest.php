<?php

namespace App\Domain\ServiceRequests;

use App\Models\ClientProfile;
use Carbon\CarbonImmutable;
use Database\Factories\Domain\ServiceRequests\ServiceRequestFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $client_profile_id
 * @property string $provider_email
 * @property string $requested_document
 * @property string $title
 * @property string $description
 * @property CarbonImmutable $invited_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read ClientProfile|null $clientProfile
 */
#[Fillable([
    'client_profile_id',
    'provider_email',
    'requested_document',
    'title',
    'description',
    'invited_at',
])]
class ServiceRequest extends Model
{
    public const DOCUMENT_QUOTATION = 'quotation';

    public const DOCUMENT_INVOICE = 'invoice';

    public const DOCUMENTS = [self::DOCUMENT_QUOTATION, self::DOCUMENT_INVOICE];

    public const MAX_TITLE_LENGTH = 255;

    public const MAX_DESCRIPTION_LENGTH = 5000;

    public const MAX_PROVIDER_EMAIL_LENGTH = 254;

    /** @use HasFactory<ServiceRequestFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'client_profile_id' => 'integer',
            'invited_at' => 'immutable_datetime',
        ];
    }

    /**
     * @return BelongsTo<ClientProfile, $this>
     */
    public function clientProfile(): BelongsTo
    {
        return $this->belongsTo(ClientProfile::class);
    }

    public function isQuotationRequest(): bool
    {
        return $this->requested_document === self::DOCUMENT_QUOTATION;
    }
}
