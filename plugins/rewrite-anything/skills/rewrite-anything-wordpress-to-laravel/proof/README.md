# Proof

One application, the Theme Unit Test site of `wordpress-to-nextjs`: WordPress 7.2.0 (PHP 8.3, Apache, MariaDB 11.8), Twenty
Twenty-One 2.9 and the Theme Unit Test content at `b47acf9`, moved to a Laravel 13 application with Blade views
([examples/theme-unit-test/port](../examples/theme-unit-test/port), GPL-2.0-or-later like the theme), served by Apache with
mod_php. Pre-registered in [PREREG.md](PREREG.md).

- Web proof: [examples/theme-unit-test](../examples/theme-unit-test): 27 states at two viewports, structure and pixels, budget = the
  noise of the original against itself.
- API proof: [examples/api-wordpress-to-laravel](../../../examples/api-wordpress-to-laravel): all 1,272 addresses the original
  answers; status, every behaviour header (`Cache-Control`, `Expires`, `Vary`, `Accept-Ranges`, cookies, ...) and the body.

Status: the ledger decides (`rwa ledger show wordpress-to-laravel`). Verified needs both proofs on `main`.

## Result

The proofs on `main` (ledger entries, port tree `423a73a`):

| Proof | Run | Result |
|---|---|---|
| Web | [50665280416](https://github.com/farisbasha/rewrite-anything/actions/runs/50665280416) | 54 of 54, both comparators, noise floor measured (Chrome 159.0.8154.58) |
| API | [50664048757](https://github.com/farisbasha/rewrite-anything/actions/runs/50664048757) | 1,272 of 1,272, no finding, noise floor 0 |

The committed report in [results](results/proof-report.v0.json) is the web run's report; the API run's is in
[examples/api-wordpress-to-laravel/results](../../../examples/api-wordpress-to-laravel/results/proof-report.v0.json).

Branch runs before them (not ledger entries):

| Proof | Run | Result |
|---|---|---|
| API, first complete run | [50426675641](https://github.com/farisbasha/rewrite-anything/actions/runs/50426675641) | 1,059 of 1,272 |
| Web, first complete run | [50426678801](https://github.com/farisbasha/rewrite-anything/actions/runs/50426678801) | 38 of 54 |
| API, after PORT-LOG entry 10 | [50656426516](https://github.com/farisbasha/rewrite-anything/actions/runs/50656426516) | 1,272 of 1,272, no finding, noise floor 0 |
| Web, after PORT-LOG entry 10 | [50656441178](https://github.com/farisbasha/rewrite-anything/actions/runs/50656441178) | 54 of 54, both comparators |

Planted defects: [DEFECTS.md](DEFECTS.md).

## Not covered

- Everything under "Not compared" in [PREREG.md](PREREG.md): WordPress's own application addresses, anything after the first
  paint, the submit of the password form, other browsers, performance, conditional requests and `HEAD`.
- One site and one classic theme; no plugins; comments are read-only; content is exported once (no editor after the move).
- The port runs on Apache with mod_php like the original; on another server (nginx, `php artisan serve`, Octane) the server's own
  headers (`Vary`, `Accept-Ranges`) must be checked again.
