<?php

namespace App\Auth;

use App\Django\Pages;
use App\Models\Session;
use App\Models\User;
use Illuminate\Http\Request;
use RuntimeException;

/**
 * The original's `TokenAuth` (helpers/jwt_utils.py), as a call at the start of each view, in the order ninja runs it
 * (authentication before the body and the query) (auth.03):
 * - `Token <t>` or `Bearer <t>`, case-sensitive; no usable header on a required route is the 401 JSON;
 * - a bad, expired or session-less token on a required route is jwt-ninja's APIError, which nothing handles: Django's
 *   HTML 500 page, never a 401;
 * - on a `pass_even` route any failure is an anonymous request.
 * Not Laravel's `auth` middleware or guards: their 401 and their redirect are not the original's.
 */
final class TokenAuth
{
    public static function required(Request $request): User
    {
        $token = self::token($request);
        if ($token === null) {
            Pages::unauthorized();
        }
        $user = self::authenticate($token);
        if ($user === null) {
            throw new RuntimeException('jwt-ninja APIError: invalid token');
        }

        return $user;
    }

    public static function optional(Request $request): ?User
    {
        $token = self::token($request);

        return $token === null ? null : self::authenticate($token);
    }

    private static function token(Request $request): ?string
    {
        $h = (string) $request->headers->get('Authorization', '');
        if (str_starts_with($h, 'Token ')) {
            return substr($h, 6);
        }
        if (str_starts_with($h, 'Bearer ')) {
            return substr($h, 7);
        }

        return null;
    }

    /** `TokenAuth.authenticate`: the token, then its session (present, not expired), then an active user. */
    private static function authenticate(string $token): ?User
    {
        $claims = Tokens::decode($token);
        if ($claims === null) {
            return null;
        }
        [$uid, $sid] = $claims;
        $session = Session::find($sid);
        if ($session === null || ($session->expired_at !== null && $session->expired_at->isPast())) {
            return null;
        }

        return User::where('id', $uid)->where('is_active', true)->first();
    }
}
