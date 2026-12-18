<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureActiveRole
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string $role): Response
    {
        $user = $request->user();

        if (! $user instanceof User
            || ! in_array($role, User::ROLES, true)
            || ! $user->hasActiveRole($role)
            || ! $user->hasProfileForRole($role)) {
            abort(403, 'This workspace is not available for the active account role.');
        }

        return $next($request);
    }
}
