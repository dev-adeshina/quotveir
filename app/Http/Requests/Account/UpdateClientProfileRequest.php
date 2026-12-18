<?php

namespace App\Http\Requests\Account;

use App\Models\ClientProfile;
use Illuminate\Foundation\Http\FormRequest;

class UpdateClientProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        $clientProfile = $this->route('clientProfile');

        return $clientProfile instanceof ClientProfile
            && $this->user()?->can('update', $clientProfile) === true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $name = $this->input('name');

        if (is_string($name)) {
            $this->merge(['name' => trim($name)]);
        }
    }
}
