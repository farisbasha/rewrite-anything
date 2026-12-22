<?php

namespace App\Support;

use DateTimeInterface;
use DateTimeZone;

/**
 * DjangoJSONEncoder (Django 5.2 `django/core/serializers/json.py`): `isoformat()`, the microseconds cut (not rounded) to
 * milliseconds only when there are any, `+00:00` as `Z`. Not Carbon's JSON form (six digits) (data.08).
 */
final class Time
{
    public static function django(DateTimeInterface $t): string
    {
        $t = \DateTimeImmutable::createFromInterface($t)->setTimezone(new DateTimeZone('UTC'));
        $micro = (int) $t->format('u');
        if ($micro === 0) {
            return $t->format('Y-m-d\TH:i:s\Z');
        }

        return $t->format('Y-m-d\TH:i:s').'.'.substr($t->format('u'), 0, 3).'Z';
    }
}
