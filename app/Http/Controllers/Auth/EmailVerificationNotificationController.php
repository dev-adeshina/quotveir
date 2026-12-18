<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Throwable;

class EmailVerificationNotificationController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return redirect()->route('login');
        }

        if ($user->hasVerifiedEmail()) {
            return redirect()->route('home');
        }

        try {
            $user->sendEmailVerificationNotification();
        } catch (Throwable) {
            Log::error('Account verification email could not be sent.');

            return back()->with('status', 'verification-email-failed');
        }

        return back()->with('status', 'verification-link-sent');
    }
}
