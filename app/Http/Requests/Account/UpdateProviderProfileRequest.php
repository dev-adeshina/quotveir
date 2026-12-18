<?php

namespace App\Http\Requests\Account;

use App\Models\ProviderProfile;
use Illuminate\Foundation\Http\FormRequest;

class UpdateProviderProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        $providerProfile = $this->route('providerProfile');

        return $providerProfile instanceof ProviderProfile
            && $this->user()?->can('update', $providerProfile) === true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'business_name' => ['required', 'string', 'max:255'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $businessName = $this->input('business_name');

        if (is_string($businessName)) {
            $this->merge(['business_name' => trim($businessName)]);
        }
    }
}
