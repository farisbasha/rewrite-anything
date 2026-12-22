<?php

namespace App\Auth;

use App\Models\Session;
use App\Models\User;

/**
 * jwt-ninja 1.1.0 (`cryptography.py`, `models.py`, `types.py`, read in its sdist): `create_jwt_token` stores a
 * `jwt_ninja_session` row, then signs a PyJWT HS256 token with `user_id`, `type`, `exp` and `session_id` with Django's
 * SECRET_KEY (JWT_SECRET here); `decode_jwt` requires `exp` and HS256, then validates the payload (auth.02).
 * Written with `hash_hmac`: no JWT package is needed for one algorithm.
 */
final class Tokens
{
    private static function secret(): string
    {
        return (string) getenv('JWT_SECRET');
    }

    private static function b64(string $raw): string
    {
        return rtrim(strtr(base64_encode($raw), '+/', '-_'), '=');
    }

    /** PyJWT's `base64url_decode`: pad, then decode the URL-safe alphabet. */
    private static function unb64(string $s): ?string
    {
        $s .= str_repeat('=', (4 - strlen($s) % 4) % 4);
        $raw = base64_decode(strtr($s, '-_', '+/'), true);

        return $raw === false ? null : $raw;
    }

    private static function envInt(string $name, int $default): int
    {
        $v = getenv($name);

        return $v !== false && preg_match('/^-?\d+$/', $v) ? (int) $v : $default;
    }

    /** `create_jwt_token(user)`: `Session.create_session(user, ip_address="127.0.0.1")`, then the access token. */
    public static function create(User $user): string
    {
        $now = now();
        $session = Session::create([
            'id' => self::b64(random_bytes(32)),
            'created_at' => $now,
            'updated_at' => $now,
            'expired_at' => $now->copy()->addSeconds(self::envInt('JWT_SESSION_EXPIRE_SECONDS', 365 * 3600)),
            'ip_address' => '127.0.0.1',
            'user_agent' => '',
            'location' => null,
            'data' => '{}',
            'user_id' => $user->id,
        ]);
        $payload = [
            'type' => 'access',
            'exp' => time() + self::envInt('JWT_ACCESS_TOKEN_EXPIRE_SECONDS', 300),
            'user_id' => $user->id,
            'session_id' => $session->id,
        ];
        $input = self::b64(json_encode(['alg' => 'HS256', 'typ' => 'JWT'])).'.'.self::b64(json_encode($payload));

        return $input.'.'.self::b64(hash_hmac('sha256', $input, self::secret(), true));
    }

    /** `decode_jwt(token, JWTPayload)`: [user_id, session_id], or null for jwt-ninja's APIError. */
    public static function decode(string $token): ?array
    {
        $dot = strrpos($token, '.');
        if ($dot === false) {
            return null;
        }
        $input = substr($token, 0, $dot);
        $parts = explode('.', $input, 2);
        if (count($parts) !== 2) {
            return null;
        }
        $header = self::unb64($parts[0]);
        $payload = self::unb64($parts[1]);
        $sig = self::unb64(substr($token, $dot + 1));
        if ($header === null || $payload === null || $sig === null) {
            return null;
        }
        $h = json_decode($header, true);
        if (! is_array($h) || ($h['alg'] ?? null) !== 'HS256') {
            return null;
        }
        if (! hash_equals(hash_hmac('sha256', $input, self::secret(), true), $sig)) {
            return null;
        }
        $p = json_decode($payload, true);
        if (! is_array($p) || ! array_key_exists('exp', $p) || ! is_int($p['exp'])) {
            return null;
        }
        if ($p['exp'] <= time()) {
            return null;
        }
        $type = $p['type'] ?? null;
        $uid = $p['user_id'] ?? null;
        $sid = $p['session_id'] ?? null;
        if (! in_array($type, ['access', 'refresh'], true) || ! is_int($uid) || ! is_string($sid)) {
            return null;
        }

        return [$uid, $sid];
    }
}
