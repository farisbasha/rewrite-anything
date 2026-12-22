<?php

namespace App\Ninja;

use App\Django\Pages;
use App\Support\Text;
use Illuminate\Http\Request;
use JsonException;

/**
 * django-ninja's request body and query, and the pydantic v2 rules of the original's input schemas with pydantic's
 * messages. pydantic does not run in PHP, so each decision is written out in the order the schemas make it (ninja.*).
 *
 * JSON objects stay `stdClass` (never associative arrays): `{}` and `[]` are different inputs for pydantic.
 */
final class Input
{
    public const REQUIRED = 'Field required';
    public const NOT_STR = 'Input should be a valid string';
    public const NOT_LIST = 'Input should be a valid list';
    public const NOT_INT = 'Input should be a valid integer, unable to parse string as an integer';
    public const BLANK = "can't be blank";
    public const INVALID = 'is invalid';

    /** A value that is not there (pydantic's missing). */
    public const MISSING = "\0missing";

    /**
     * `Body.model_validate({"data": json.loads(request.body)})`: the value of the schema's root field (`user`, `article`,
     * `comment`). The body is read whatever the Content-Type says (ninja.01): no body is a 422 on `data`, a body that is
     * not JSON a 400.
     */
    public static function root(Request $request, string $name): mixed
    {
        $raw = $request->getContent();
        if ($raw === '') {
            Pages::abort(Pages::fieldError(422, 'data', self::REQUIRED));
        }
        try {
            $data = json_decode($raw, false, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            Pages::abort(Pages::json(400, ['detail' => 'Cannot parse request body']));
        }
        $v = self::get($data, $name);
        if ($v === self::MISSING) {
            Pages::abort(Pages::fieldError(422, $name, self::REQUIRED));
        }

        return $v;
    }

    /**
     * ninja's DjangoGetter: a key of an object; a string answers only the one attribute the schemas ask for that `str` has
     * (`title`, Python's `str.title()`, called because it is callable). Anything else is missing (ninja.02).
     */
    public static function get(mixed $obj, string $key): mixed
    {
        if ($obj instanceof \stdClass) {
            return property_exists($obj, $key) ? $obj->{$key} : self::MISSING;
        }
        if (is_string($obj) && $key === 'title') {
            return Text::pyTitle($obj);
        }

        return self::MISSING;
    }

    /** `len(str)` in Python: code points, not bytes (ninja.06). */
    public static function pyLen(string $s): int
    {
        return mb_strlen($s, 'UTF-8');
    }

    /**
     * A required `str` field: missing; `can't be blank` first when the schema's validator runs before the type check
     * (`mode="before"`); not a string; longer than $max characters (0: no limit). Null when an error was added.
     */
    public static function reqStr(Errors $e, mixed $obj, string $field, bool $blankBefore, int $max): ?string
    {
        $v = self::get($obj, $field);
        if ($v === self::MISSING) {
            $e->add($field, self::REQUIRED);

            return null;
        }
        if ($blankBefore && $v === '') {
            $e->add($field, self::BLANK);

            return null;
        }
        if (! is_string($v)) {
            $e->add($field, self::NOT_STR);

            return null;
        }
        if ($max > 0 && self::pyLen($v) > $max) {
            $e->add($field, "String should have at most {$max} characters");

            return null;
        }

        return $v;
    }

    /**
     * A `list[str]` field that may be absent (`EMPTY`): [given, list]. An item that is not a string is reported under its
     * index, as pydantic's loc ends with it.
     *
     * @return array{0: bool, 1: list<string>}
     */
    public static function optStrList(Errors $e, mixed $obj, string $field): array
    {
        $v = self::get($obj, $field);
        if ($v === self::MISSING) {
            return [false, []];
        }
        if (! is_array($v)) {
            $e->add($field, self::NOT_LIST);

            return [true, []];
        }
        $list = [];
        foreach ($v as $i => $item) {
            if (! is_string($item)) {
                $e->add((string) $i, self::NOT_STR);

                continue;
            }
            $list[] = $item;
        }

        return [true, $list];
    }

    /**
     * A `str | None = None` field (the article update): [given, value]; null stays null; `""` is `can't be blank`.
     *
     * @return array{0: bool, 1: ?string}
     */
    public static function optNullableStr(Errors $e, mixed $obj, string $field): array
    {
        $v = self::get($obj, $field);
        if ($v === self::MISSING) {
            return [false, null];
        }
        if ($v === null) {
            return [true, null];
        }
        if (is_string($v)) {
            if ($v === '') {
                $e->add($field, self::BLANK);
            }

            return [true, $v];
        }
        $e->add($field, self::NOT_STR);

        return [true, null];
    }

    /** pydantic's lax `int` from a string: surrounding whitespace, one optional sign, digits. */
    public static function pyInt(string $s): ?int
    {
        $t = trim($s, " \t\n\r\x0B\f");
        if (! preg_match('/^[+-]?[0-9]+$/', $t)) {
            return null;
        }
        $n = filter_var(ltrim($t, '+'), FILTER_VALIDATE_INT);

        return $n === false ? null : $n;
    }

    /**
     * The last value of a query parameter as Django's QueryDict decodes it from the raw query string (`+` is a space,
     * `&` separates). PHP's own `$_GET` parsing renames keys with `.` or spaces and turns `a[]` into arrays.
     */
    public static function query(Request $request, string $name): ?string
    {
        $found = null;
        foreach (explode('&', (string) $request->server->get('QUERY_STRING', '')) as $part) {
            if ($part === '') {
                continue;
            }
            [$k, $v] = array_pad(explode('=', $part, 2), 2, '');
            if (urldecode($k) !== $name) {
                continue;
            }
            $found = mb_scrub(urldecode($v), 'UTF-8');
        }

        return $found;
    }

    /**
     * ninja's `limit: int = 20, offset: int = 0` from the query, both checked before the view runs.
     *
     * @return array{0: int, 1: int}
     */
    public static function page(Request $request): array
    {
        $e = new Errors;
        $read = function (string $name, int $default) use ($request, $e): int {
            $v = self::query($request, $name);
            if ($v === null) {
                return $default;
            }
            $n = self::pyInt($v);
            if ($n === null) {
                $e->add($name, self::NOT_INT);

                return $default;
            }

            return $n;
        };
        $limit = $read('limit', 20);
        $offset = $read('offset', 0);
        $e->check();

        return [$limit, $offset];
    }

    /**
     * `queryset[offset:offset + limit]`: a negative bound is an unhandled error (500); an empty or inverted window runs
     * no query. Never hand a negative value to the query builder: it clamps `offset` to 0 and ignores a negative
     * `limit` (data.05). True when the page query runs.
     */
    public static function window(int $offset, int $limit): bool
    {
        if ($offset < 0 || $offset + $limit < 0) {
            throw new \RuntimeException('Negative indexing is not supported.');
        }

        return $offset + $limit > $offset;
    }
}
