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

## Old addresses the crawl cannot find

The address list of the API proof is made by [crawl.mjs](../../wordpress-to-nextjs/examples/theme-unit-test/crawl.mjs) from the running original: links in pages, media, sitemaps,
redirect targets, and the old-address variants WordPress redirects (`?p=`, `?cat=` and so on). So it holds only the addresses
the site still knows. An address that was changed or deleted long ago, and that no page, sitemap or redirect mentions, is not in
the list, and the proof does not check it.

You can already add such addresses. `crawl.mjs` takes `--variants <file.json>`, a JSON array of paths:

```
node crawl.mjs <origin> urls.json --variants extra.json    # extra.json: ["/old-post-name/", "/2019/03/gone/", "/?p=123"]
```

Each path gets one `GET` (redirects not followed), is kept in the list with its status and `Location` even when the site
answers 404, and a redirect target it finds is listed as an address of its own. Write the list into the proof config with
`api-config.mjs`. Good sources for the file, which you export and turn into paths yourself (the crawler does not read them):

- a Search Console export (the pages that got impressions or clicks, including those that now answer 404);
- backlink data from an SEO tool: the addresses other sites link to;
- old sitemaps, from the web archive or from a backup.

There is no importer for these formats yet, and an optional extra-addresses file read by the tool is not built: it would change
the proof corpus, so it is tracked as its own change: [issue 1063](https://github.com/farisbasha/rewrite-anything/issues/1063).

## Redirects

The proof sends one `GET` per address and does not follow redirects: each address is compared by itself ([PREREG](PREREG.md)).
An old redirect chain (A to B to C) is therefore kept exactly as it is, hop by hop, and the port must answer each hop the same
way. Shortening chains is a separate step after the move, with its own check.

## Not covered

- Everything under "Not compared" in [PREREG.md](PREREG.md): WordPress's own application addresses, anything after the first
  paint, the submit of the password form, other browsers, performance, conditional requests and `HEAD`.
- One site and one classic theme; no plugins; comments are read-only; content is exported once (no editor after the move).
- The port runs on Apache with mod_php like the original; on another server (nginx, `php artisan serve`, Octane) the server's own
  headers (`Vary`, `Accept-Ranges`) must be checked again.
