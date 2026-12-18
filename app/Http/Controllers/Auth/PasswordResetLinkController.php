<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\PasswordResetLinkRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Throwable;

class PasswordResetLinkController extends Controller
{
    public function store(PasswordResetLinkRequest $request): RedirectResponse
    {
        try {
            $status = Password::sendResetLink($request->only('email'));
        } catch (Throwable) {
            Log::error('Password reset email could not be sent.');

            return back()->withErrors([
                'email' => 'We could not send the password reset email. Please try again later.',
            ]);
        }

        if ($status === Password::RESET_THROTTLED) {
            return back()->withErrors([
                'email' => __($status),
            ]);
        }

        return back()->with('status', __('passwords.sent'));
    }
}
