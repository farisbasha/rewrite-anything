<?php

namespace App\Auth;

/**
 * Django's PBKDF2PasswordHasher (Django 5.2 `django/contrib/auth/hashers.py`): `pbkdf2_sha256$<iterations>$<salt>$<base64>`,
 * 1,000,000 iterations and a 22-character salt from `[a-zA-Z0-9]`. Not Laravel's `Hash` (bcrypt), whose rows and checks
 * differ (auth.01).
 */
final class Passwords
{
    private const SALT_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

    public static function make(string $password): string
    {
        $iterations = (int) (getenv('PBKDF2_ITERATIONS') ?: 1000000);
        $salt = '';
        for ($i = 0; $i < 22; $i++) {
            $salt .= self::SALT_CHARS[random_int(0, 61)];
        }
        $hash = base64_encode(hash_pbkdf2('sha256', $password, $salt, $iterations, 32, true));

        return "pbkdf2_sha256\${$iterations}\${$salt}\${$hash}";
    }

    /** `check_password`: the iteration count comes from the stored hash; anything else never matches. */
    public static function check(string $password, string $encoded): bool
    {
        $parts = explode('$', $encoded);
        if (count($parts) !== 4 || $parts[0] !== 'pbkdf2_sha256' || ! ctype_digit($parts[1]) || (int) $parts[1] <= 0) {
            return false;
        }
        $want = base64_decode($parts[3], true);
        if ($want === false || $want === '') {
            return false;
        }
        $got = hash_pbkdf2('sha256', $password, $parts[2], (int) $parts[1], strlen($want), true);

        return hash_equals($want, $got);
    }
}
