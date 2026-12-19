<?php

namespace App\Http\Requests\ServiceRequests;

use App\Domain\ServiceRequests\ServiceRequest;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreServiceRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user instanceof User && $user->can('create', ServiceRequest::class);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'provider_email' => [
                'required',
                'string',
                'email',
                'max:'.ServiceRequest::MAX_PROVIDER_EMAIL_LENGTH,
                'not_regex:/[\x00-\x1F\x7F]/',
            ],
            'title' => [
                'required',
                'string',
                'max:'.ServiceRequest::MAX_TITLE_LENGTH,
                'not_regex:/[\x00-\x1F\x7F]/',
            ],
            'requested_document' => [
                'required',
                'string',
                Rule::in(ServiceRequest::DOCUMENTS),
            ],
            'description' => [
                'required',
                'string',
                'max:'.ServiceRequest::MAX_DESCRIPTION_LENGTH,
                'not_regex:/[\x00-\x1F\x7F]/',
            ],
        ];
    }

    protected function prepareForValidation(): void
    {
        foreach (['provider_email', 'title', 'requested_document', 'description'] as $field) {
            $value = $this->input($field);

            if (is_string($value)) {
                $this->merge([$field => trim($value)]);
            }
        }
    }
}
