---
when: phase=scaffold|prove, mode=api, area=global|build
level: should
check: review
evidence: examples/api-django-to-laravel/rig/Dockerfile.new
---
# Building and running the Laravel service

| id | Django | Laravel | Why |
|---|---|---|---|
| build.01 | psycopg2, PyJWT, Django's hasher | `laravel/framework` only (Eloquent, Mail, Http); PBKDF2, HS256 and NFC from PHP's `hash` and `intl` | Each package is one more behaviour to match. |
| build.02 | `runserver` after `migrate` | a two-stage Dockerfile: `composer install` from the committed lock in `composer:2`, then `php:8.4-cli` with `pdo_pgsql` and `intl`; `php -l` on every file and `php artisan route:list` at build time; served by `php -S` with Laravel's `server.php` and `PHP_CLI_SERVER_WORKERS=4` | The seeded-defect runner rebuilds the port once per defect; the lint and the route list stop a broken patch before the run. |
| build.03 | `DATABASE_URL`, `SECRET_KEY`, `MAIL_*`, `WEBHOOK_URL`, `PORT` | read the same variables (`config/database.php` `url`, `config/mail.php`); `APP_KEY` is not needed (no cookies, no encryption); `timezone` UTC on the connection | Tokens of both sides are signed alike; times come back in UTC. |

Calibrated: Laravel 13.48, PHP 8.4, Composer 2.
