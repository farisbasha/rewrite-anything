<?php

namespace App\Support;

use IntlChar;
use Normalizer;

/**
 * Text rules of the original: Django's `slugify`, the random slug suffix of `Article.save()`, pydantic's
 * `validate_email` (email-validator 2.1, no deliverability check) and Python's `str.title()`.
 */
final class Text
{
    /**
     * `django.utils.text.slugify` without allow_unicode: NFKD, drop what is not ASCII, lower case, drop what is not a word
     * character, whitespace or hyphen, runs of hyphens and whitespace become one hyphen, strip `-` and `_` at both ends.
     * Not `Str::slug`: it turns `_` into `-`, `@` into `at`, and transliterates letters Django drops (data.03).
     */
    public static function slugify(string $value): string
    {
        $ascii = preg_replace('/[^\x00-\x7F]/', '', Normalizer::normalize($value, Normalizer::FORM_KD));
        $value = strtolower($ascii);
        $value = preg_replace('/[^\w\s-]/', '', $value);
        $value = preg_replace('/[-\s]+/', '-', $value);

        return trim($value, '-_');
    }

    /** `uuid.uuid4().hex[:8]`: eight random hex digits. */
    public static function slugSuffix(): string
    {
        return bin2hex(random_bytes(4));
    }

    /** Python's `str.title()`: the first cased character of each run upper (title) case, the rest lower case. */
    public static function pyTitle(string $s): string
    {
        $out = '';
        $prevCased = false;
        foreach (mb_str_split($s, 1, 'UTF-8') as $c) {
            $cp = mb_ord($c, 'UTF-8');
            $cased = IntlChar::isULowercase($cp) || IntlChar::isUUppercase($cp) || IntlChar::istitle($cp);
            if ($cased && $prevCased) {
                $out .= mb_strtolower($c, 'UTF-8');
            } elseif ($cased) {
                $out .= IntlChar::chr(IntlChar::totitle($cp));
            } else {
                $out .= $c;
            }
            $prevCased = $cased;
        }

        return $out;
    }

    private const ATEXT = "!#$%&'*+-/=?^_`{|}~";

    private const SPECIAL_USE = ['arpa', 'invalid', 'local', 'localhost', 'onion', 'test'];

    private static function localOk(string $local): bool
    {
        if ($local === '' || mb_strlen($local, 'UTF-8') > 64 || str_starts_with($local, '.') || str_ends_with($local, '.')
            || str_contains($local, '..')) {
            return false;
        }
        foreach (mb_str_split($local, 1, 'UTF-8') as $c) {
            $cp = mb_ord($c, 'UTF-8');
            if ($cp < 0x80) {
                if (ctype_alnum($c) || $c === '.' || str_contains(self::ATEXT, $c)) {
                    continue;
                }

                return false;
            }
            if (IntlChar::iscntrl($cp) || IntlChar::isUWhiteSpace($cp)) {
                return false;
            }
        }

        return true;
    }

    private static function domainOk(string $domain): bool
    {
        if ($domain === '' || strlen($domain) > 253 || str_starts_with($domain, '.') || str_ends_with($domain, '.')) {
            return false;
        }
        $labels = explode('.', $domain);
        if (count($labels) < 2) {
            return false; // "It should have a period."
        }
        foreach ($labels as $l) {
            if ($l === '' || strlen($l) > 63 || str_starts_with($l, '-') || str_ends_with($l, '-')) {
                return false;
            }
            foreach (mb_str_split($l, 1, 'UTF-8') as $c) {
                $cp = mb_ord($c, 'UTF-8');
                if ($cp < 0x80) {
                    if (! (ctype_lower($c) || ctype_digit($c) || $c === '-')) {
                        return false;
                    }
                } elseif (! IntlChar::isalpha($cp) && ! IntlChar::isdigit($cp)) {
                    return false;
                }
            }
        }
        if (ctype_digit(end($labels))) {
            return false;
        }
        foreach (self::SPECIAL_USE as $s) {
            if ($domain === $s || str_ends_with($domain, '.'.$s)) {
                return false;
            }
        }

        return true;
    }

    /**
     * `validate_email(v)[1]` of the schemas' `valid_email`: the normalised address (local part NFC, domain lower case),
     * or null for `is invalid`. pydantic accepts the "pretty" form `Name <address>` and validates only the address.
     */
    public static function validEmail(string $v): ?string
    {
        if (preg_match('/^\s*(?:[^<>"]*|"[^"]*")\s*<(.+)>\s*$/su', $v, $m)) {
            $v = $m[1];
        }
        $v = preg_replace('/^\s+|\s+$/u', '', $v);
        $at = strrpos($v, '@');
        if ($at === false) {
            return null;
        }
        $local = substr($v, 0, $at);
        $domain = mb_strtolower(substr($v, $at + 1), 'UTF-8');
        if (str_contains($local, '@')) {
            return null;
        }
        $local = Normalizer::normalize($local, Normalizer::FORM_C);
        if ($local === false || ! self::localOk($local) || ! self::domainOk($domain) || strlen($local) + 1 + strlen($domain) > 254) {
            return null;
        }

        return $local.'@'.$domain;
    }
}
