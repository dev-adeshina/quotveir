<?php

namespace App\Http\Controllers\Auth;

use App\Domain\Accounts\RegisterAccount;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use Illuminate\Auth\Events\Registered;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

class RegisteredUserController extends Controller
{
    public function store(RegisterRequest $request, RegisterAccount $registerAccount): RedirectResponse
    {
        $validated = $request->validated();

        try {
            $user = $registerAccount->register(
                $validated['name'],
                $validated['email'],
                $validated['password'],
            );
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'email' => 'The email has already been taken.',
            ]);
        }

        Auth::login($user);
        $request->session()->regenerate();

        try {
            event(new Registered($user));
        } catch (Throwable) {
            Log::error('Account verification email could not be sent.');

            return redirect()->route('verification.notice')
                ->with('status', 'verification-email-failed');
        }

        return redirect()->route('verification.notice')
            ->with('status', 'verification-link-sent');
    }
}
