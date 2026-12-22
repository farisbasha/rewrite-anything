# Planted defects

24 realistic Django-to-Laravel porting mistakes, written and predicted in [PREREG.md](PREREG.md) before the port,
planted one at a time with the shared runner: **18 of 24 caught**, every result as predicted. The unmodified port, run
first, had no finding.

| Id | Defect | Where | Expected finding | Result | Why missed | Run |
|---|---|---|---|---|---|---|
| `laravel-404-json` | an unknown path rendered by Laravel's own exception handler, which answers {"message": "Not Found"} to a request that accepts JSON, instead of Django's HTML 404 page | `port/app/Django/Errors.php` | a finding; seen: 1 findings: GET /rwa-unknown-route (route that does not exist): content type is "application/json" on laravel, "text/html" | caught |  | 50990932714 |
| `method-first-routes` | routes registered per method (Route::match with the view's methods, as Route::get, Route::put and Route::delete do), so DELETE /api/articles/feed reaches the {slug} route instead of Django's 405 | `port/app/Django/Urls.php` | a finding; seen: 3 findings: DELETE /api/articles/feed (DELETE on a GET route): content type is "application/json" on laravel, "text/html" | caught |  | 50990932714 |
| `allow-with-head` | the 405 page lists the methods Laravel's MethodNotAllowedHttpException names, HEAD included with every GET | `port/app/Django/Urls.php` | a finding; seen: 5 findings: DELETE /api/articles (DELETE on a POST route): header allow is "GET, HEAD, POST" on laravel, "GET, POST" on dj | caught |  | 50990932714 |
| `laravel-middleware-defaults` | Laravel's default TrimStrings and ConvertEmptyStringsToNull run on the request and the body is read through $request->json(), so "" arrives as null | `port/app/Ninja/Input.php` | a finding; seen: 18 findings: POST /api/users (body is not valid JSON) returns 422 on laravel; django returns 400 | caught |  | 50990932714 |
| `input-json-content-type` | the body read with $request->input(), which reads JSON only when the content type says JSON | `port/app/Ninja/Input.php` | a finding; seen: 87 findings: POST /api/articles (sent without Content-Type) returns 422 on laravel; django returns 201 | caught |  | 50990932714 |
| `cache-control-default` | Symfony's Cache-Control: no-cache, private left on every response | `port/app/Django/DjangoMiddleware.php` | a finding; seen: 417 findings: POST /api/users: header cache-control is "no-cache, private" on laravel, "(absent)" on django | caught |  | 50990932714 |
| `no-content-type-204` | the 204 of a delete sent as Symfony prepares it, without Content-Type | `port/app/Django/DjangoMiddleware.php` | a finding; seen: 15 findings: DELETE /api/articles/{{slug}}: content type is "none" on laravel, "text/html" on django | caught |  | 50990932714 |
| `bcrypt-hasher` | passwords hashed with Laravel's Hash::make (bcrypt) instead of pbkdf2_sha256 | `port/app/Auth/Passwords.php` | a finding; seen: 6 findings: POST /api/users/login returns 401 on laravel; django returns 200 | caught |  | 50990932714 |
| `eloquent-second-dates` | the Article model keeps Laravel's default $dateFormat (Y-m-d H:i:s), so created and updated are written in whole seconds | `port/app/Models/Article.php` | a finding; seen: 43 findings: POST /api/articles: value of `article.createdAt`, `article.updatedAt` differs | caught |  | 50990932714 |
| `carbon-json-dates` | times written by Carbon's default JSON form (six fraction digits) instead of Django's milliseconds | `port/app/Support/Time.php` | a finding; seen: 68 findings: POST /api/articles: value of `article.createdAt`, `article.updatedAt` differs | caught |  | 50990932714 |
| `query-builder-window` | limit and offset passed to the query builder as they are: it clamps a negative offset to 0 and ignores a negative limit, where Django's slice raises (500) | `port/app/Ninja/Input.php` | a finding; seen: 4 findings: GET /api/articles (limit=-1) returns 200 on laravel; django returns 500 | caught |  | 50990932714 |
| `jwt-error-required-401` | a bad token on a required route answers the 401 JSON instead of Django's HTML 500 page | `port/app/Auth/TokenAuth.php` | a finding; seen: 54 findings: POST /api/articles (Authorization is a malformed token) returns 401 on laravel; django returns 500 | caught |  | 50990932714 |
| `jwt-error-optional-401` | a bad token on a pass_even route answers 401 instead of reading the request as anonymous | `port/app/Auth/TokenAuth.php` | a finding; seen: 1 findings: GET /api/articles/{{slug}}/comments (Authorization is a malformed token) returns 401 on laravel; django return | caught |  | 50990932714 |
| `follow-direction-reversed` | the follow row is written with the follower in from_user_id (the pivot keys of followers() swapped) | `port/app/Models/User.php` | a finding; seen: 22 findings: follows: 3 row(s) stored by laravel that django does not store | caught |  | 50990932714 |
| `session-not-stored` | a token is issued without its jwt_ninja_session row | `port/app/Auth/Tokens.php` | a finding; seen: 411 findings: articles: 2 row(s) stored by django are not stored by laravel after the same requests | caught |  | 50990932714 |
| `comment-hard-delete` | a deleted comment is removed from the table instead of stamped | `port/app/Http/Controllers/Comments.php` | a finding; seen: 1 findings: comments: django keeps 1 soft-deleted row(s); laravel keeps 0 | caught |  | 50990932714 |
| `vary-cookie-dropped` | the article list answers without Vary: Cookie | `port/app/Http/Controllers/Articles.php` | a finding; seen: 14 findings: GET /api/articles: header vary is "origin" on laravel, "cookie, origin" on django | caught |  | 51011622823 |
| `mail-to-own-comment` | the article author is mailed about their own comment | `port/app/Support/Effects.php` | a finding; seen: 5 findings: POST /api/articles/{{slug}}/comments: laravel sends 1 email to cmt_r1@test.com that django does not | caught |  | 51011622823 |
| `str-slug` | slugs made with Laravel's Str::slug instead of Django's slugify | `port/app/Support/Text.php` | none (predicted miss) | missed | Every title of the corpus is ASCII letters, digits and spaces (Test Article r1), where both give the same slug. | 51011622823 |
| `trailing-slash-matches` | no guard for a trailing slash, so Laravel's matcher answers /api/tags/ like /api/tags | `port/app/Django/DjangoMiddleware.php` | none (predicted miss) | missed | No request of the corpus or the probes ends in a slash. | 51011622823 |
| `webhook-no-throw` | the webhook's answer is not checked (Http::post without throw()), so a failing hook no longer fails the request | `port/app/Support/Effects.php` | none (predicted miss) | missed | The HTTP sink always answers 200. | 51011622823 |
| `byte-length-username` | max_length of the username counted with strlen() (bytes) instead of mb_strlen() | `port/app/Ninja/Input.php` | none (predicted miss) | missed | No request sends a username of 31 to 60 characters with non-ASCII letters, so bytes and characters agree (the too-long probe sends 300 ASCII characters). | 51011622823 |
| `iso-always-millis` | a time is always written with three fraction digits, also when its microsecond is 0 (Django then writes none) | `port/app/Support/Time.php` | none (predicted miss) | missed | About one timestamp in a million falls on a whole second, so a run almost never writes one. | 51011622823 |
| `cors-origin-not-echoed` | Access-Control-Allow-Origin: * is not sent for a request with an Origin | `port/app/Django/DjangoMiddleware.php` | none (predicted miss) | missed | No request of the corpus sends an Origin header, so neither side sends Access-Control-Allow-Origin. | 51011622823 |

How it ran: `scripts/api-proof/mutants.mjs examples/api-django-to-laravel --rwa-args "--noise-runs 0"` (probes on),
through the workflow "API seeded defects (hosted)" on GitHub-hosted ubuntu runners, port commit 4973f4e1 (the port of
run 50990652842 plus the defect table, before the rebase on `main`). Each defect is a Docker rebuild of the port plus a
full run, about 16 minutes.

- Run [50990932714](https://github.com/farisbasha/rewrite-anything/actions/runs/50990932714), all 24 defects: the
  baseline and the first 20 defects finished. The job then reached the workflow's 340-minute limit during
  `webhook-no-throw` and was cancelled, so the runner never wrote its JSON. Its log, as the workflow uploaded it,
  is `examples/api-django-to-laravel/results/mutants-50990932714-log.txt`; the lines are cut at the runner's width.
- Run [51011622823](https://github.com/farisbasha/rewrite-anything/actions/runs/51011622823), started while the first
  run was going because of the time limit: the baseline and the last 8 defects (`--only`). It finished. Its result is
  `examples/api-django-to-laravel/results/mutants.json`, as the runner wrote it.

The 4 defects in both runs (`vary-cookie-dropped`, `mail-to-own-comment`, `str-slug`, `trailing-slash-matches`) had
the same result in both. The Run column names the run whose result the row shows. Both baselines had no finding.

`laravel-middleware-defaults` was predicted caught by the `field-empty-string` probes, where `""` arrives as `null`.
It was caught by 18 findings. Nine are the empty-string requests of the corpus (`errors-auth/01-register-empty-username`
and others), where `can't be blank` becomes another message. The other nine, reported first, come from another
part of the same patch: the body is read through `$request->json()`, so a body that is not JSON is a 422 instead of
the 400.
