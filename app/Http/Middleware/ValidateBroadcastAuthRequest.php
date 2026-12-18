<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class ValidateBroadcastAuthRequest
{
    private const CHANNEL_NAME_PATTERN = '/\Aprivate-[-A-Za-z0-9_=@,.;]{1,199}\z/';

    private const SOCKET_ID_PATTERN = '/\A[0-9]{1,20}\.[0-9]{1,20}\z/';

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $channelName = $request->input('channel_name');
        $socketId = $request->input('socket_id');

        if (! is_string($channelName) || preg_match(self::CHANNEL_NAME_PATTERN, $channelName) !== 1) {
            throw new AccessDeniedHttpException;
        }

        if (! is_string($socketId) || preg_match(self::SOCKET_ID_PATTERN, $socketId) !== 1) {
            throw new AccessDeniedHttpException;
        }

        return $next($request);
    }
}
