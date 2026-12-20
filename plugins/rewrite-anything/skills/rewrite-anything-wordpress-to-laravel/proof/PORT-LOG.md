# Port log: wordpress-to-laravel

Written while you port, not after. Each time the original surprised you, the pack was silent or wrong, or a proof run
found a difference, add one entry. Then turn the entries that will happen again into rules (card
`harness/contrib/pack/3-port.md`). `rwa pack done wordpress-to-laravel` checks this file.

## What I read

- `packs/wordpress-to-nextjs`: PREREG.md, PORT-LOG.md, mappings, snippets, the Next.js port and the API rig.
- `stacks/laravel/ARRIVING.md`, `packs/symfony-to-laravel/mappings/http.md` and `twig-to-blade.md`, `packs/codeigniter-to-laravel/mappings/runtime.md`.
- `docs/web-proofs.md`, `docs/api-proofs.md`, `docs/trust/comparator-api-headers.md`.
- The original only through what it answers: the exchanges of API run 50352047504 (statuses and headers of all 1,272 addresses).

## Log

Times are UTC+5:30, 19 December 2026.

- 1. (06:57) Laravel 13's stock `public/.htaccess` redirects an address with a trailing slash to the one without it, with a 308
  (laravel/laravel 13.x). WordPress does the opposite with a 301. The rule is left out; only WordPress's front-controller rule stays.
- 2. (07:00) Laravel's router drops the trailing slash and decodes the path before it matches a route, so `/about/` and `/about`
  reach the same action and `%CE%B5` is gone. The port has one catch-all route; `App\Wp\Resolver` reads `REQUEST_URI` as sent,
  following the address rules of wordpress-to-nextjs (its `lib/route.ts` logic, ported to PHP). `/index.php` reaches Laravel with
  the path `/`: resolved from the raw target too.
- 3. (07:02) The `web` middleware group (session cookie, `XSRF-TOKEN`) and the default global middleware (`TrimStrings`,
  `ConvertEmptyStringsToNull`, which would turn `?s=` into no search) are not used: routes loaded with `withRouting(using:)`, one
  global middleware (`WordPressHeaders`) set with `$middleware->use()`.
- 4. (07:05) The Next.js port writes no whitespace between tags, and its pages match the original to the pixel; a Blade view
  indented for reading would add whitespace between inline elements. A `Blade::precompiler` trims every line and joins the lines.
  A directive after a word (`@endif` then `@if`) then fails to compile as Blade reads one word: a newline goes between them,
  which PHP drops after the closing tag.
- 5. (07:08) A `//` comment in PHP that mentions the closing tag ends at it: `php -l` failed on the service provider until the
  comment was reworded. Found by `php -l`, nothing ran.
- 6. (07:10) Names (a post's categories and tags, the Categories widget) are sorted like the Next.js port's `localeCompare(…,
  {sensitivity: 'base'})`; PHP needs ICU for that (`Collator`, PRIMARY strength), and `php:8.3-apache` has no `intl`: added to the
  image.
- 7. (07:15) `redirect()` returns a `RedirectResponse`, which is not an `Illuminate\Http\Response`; with that return type the
  planted defect redirect-302 would be a 500 instead of a 302. The action returns Symfony's `Response` type.
- 8. (07:16) Laravel's default session driver is `database`: with the `web` group put back (planted defect session-cookies) every
  request would fail on the missing database instead of setting cookies. `SESSION_DRIVER=array` in the image, unused by the port.
- 9. (19 Dec 07:20) **First complete hosted runs, kept as they are.** API, branch run
  [50426675641](https://github.com/farisbasha/rewrite-anything/actions/runs/50426675641): 1,059 of 1,272 addresses, 213 findings,
  all in HTML bodies, no header finding (Apache gave the original's `Vary` and `Accept-Ranges`; the middleware the original's
  `Cache-Control` and `Expires`). Web, branch run [50426678801](https://github.com/farisbasha/rewrite-anything/actions/runs/50426678801)
  (second attempt: in the first the original's database container did not start, an infrastructure failure before any capture):
  38 of 54 results; 8 states fail at both viewports (home, home-page-2, home-last-page, category-page-2, tag, author, date-month,
  menu-open).
- 10. (20 Dec 22:50) Cause of all of them, from a mirror of both sides (a branch-only `build-port.sh` that runs `mirror.mjs`, run
  50428969692): the line-joining precompiler of entry 4. Blade stores an `@php ... @endphp` block as a placeholder ending in `@`;
  joined with the next line `{!! ...` it became `@{!!`, Blade's escape for a literal echo, so the pagination was printed as text.
  And a directive followed by text on the joined line (`</span>` `@else` `Year:`) was read as the directive `@elseYear`. Every
  directive line now gets a newline after it too (PHP drops it after the closing tag). Checked locally with PHP 8.3 against the
  mirror of the original: every HTML page, feed and sitemap now gives the same facts and the same body (media and Apache's own
  headers are not served by `php -S`).

## Turned into rules

- Entry 1: `http.06`. Entry 2: `routes.01`, `routes.02`. Entry 3: `http.03`. Entry 4: `blade.01`, `blade.02`. Entry 10: `blade.02`. Entry 6: `runtime.01`.
  Entry 7: `http.07`.

## Not turned into rules

- Entry 5: a PHP language fact, caught by `php -l` before anything ran.
- Entry 8: only matters for a planted defect; the port uses no session.
