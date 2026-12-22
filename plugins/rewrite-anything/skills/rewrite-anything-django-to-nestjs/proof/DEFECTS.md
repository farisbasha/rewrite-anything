# Planted defects

20 realistic Django-to-NestJS porting mistakes, written and predicted in [PREREG.md](PREREG.md) before any port file,
planted one at a time in the restructured port with the shared runner, plus one replanted after the first defect run:
**15 of the 20 registered defects caught**; 16 predicted, the wrong prediction is `count-as-string`, whose patch changed
nothing in this port. Its replanted form, `count-as-string-replanted`, was caught. The unmodified port, run first in
both runs, had no finding.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| `nest-404-json` | an unknown path answered with Nest's default NotFoundException JSON ({"message":"Cannot GET ...","error":"Not Found","statusCode":404}) instead of Django's HTML 404 page | `port/src/django/exception.filter.ts` | a finding; seen: 1 findings: GET /rwa-unknown-route (route that does not exist): content type is "application/json" on nestjs, "text/html" on django | caught |  |
| `nest-405-as-404` | a known path with another method falls through to the 404 page instead of Django's 405 page with Allow | `port/src/django/exception.filter.ts` | a finding; seen: 16 findings: DELETE /api/users (DELETE on a POST route) returns 404 on nestjs; django returns 405 | caught |  |
| `post-201-default` | the login route keeps Nest's default 201 for @Post instead of Django's 200 | `port/src/api/accounts.controller.ts` | a finding; seen: 1 findings: POST /api/users/login returns 201 on nestjs; django returns 200 | caught |  |
| `validation-pipe-400` | an invalid body answered with Nest's BadRequestException shape (400, {"message":[...],"error":"Bad Request"}) instead of Ninja's 422 {"errors":{...}} | `port/src/api/ninja.ts` | a finding; seen: 47 findings: PUT /api/articles/{{slug}} returns 400 on nestjs; django returns 422 | caught |  |
| `json-only-content-type` | the body is parsed only when Content-Type is application/json (Express's json() parser), so another content type reads as an empty body | `port/src/api/ninja.ts` | a finding; seen: 60 findings: POST /api/articles (sent without Content-Type) returns 422 on nestjs; django returns 201 | caught |  |
| `guard-401-on-bad-token` | a bad token on a required route answers 401 JSON (a guard's UnauthorizedException) instead of Django's HTML 500 page | `port/src/core/auth.ts` | a finding; seen: 54 findings: POST /api/articles (Authorization is a malformed token) returns 401 on nestjs; django returns 500 | caught |  |
| `guard-401-on-optional` | a bad token on a pass_even route answers 401 instead of reading the request as anonymous | `port/src/core/auth.ts` | a finding; seen: 1 findings: GET /api/articles/{{slug}}/comments (Authorization is a malformed token) returns 401 on nestjs; django returns 200 | caught |  |
| `count-as-string` | favoritesCount sent as node-postgres returns count(*), a string ("1"), instead of a number | `port/src/api/data.ts` | a finding (predicted caught) | missed | The planted patch changed nothing: the port parses PostgreSQL int8 into a number for every query (`types.setTypeParser(20, ...)` in `core/db.ts`), so `a.num_favorites` is already a number without `Number()`. A wrong prediction about the patch, not a gap of the judge: replanted as `count-as-string-replanted`. |
| `count-as-string-replanted` | favoritesCount sent as the string node-postgres gives for count(*) ("1"). Added after the first defect run: the port parses int8 into a number for every query in core/db.ts, so removing Number() in count-as-string changed nothing | `port/src/api/data.ts` | a finding; seen: 43 findings: POST /api/articles: type of `article.favoritesCount` differs | caught |  |
| `tag-list-undefined` | an article with no tags leaves tagList undefined, so the key is dropped from the JSON, instead of [] | `port/src/api/data.ts` | a finding; seen: 23 findings: PUT /api/articles/{{slug}}: nestjs omits field(s) `article.tagList` that django returns | caught |  |
| `follow-direction-reversed` | the follow row is written with the follower in from_user_id | `port/src/api/accounts.ts` | a finding; seen: 21 findings: follows: 3 row(s) stored by nestjs that django does not store | caught |  |
| `pbkdf2-600000` | passwords hashed with 600,000 iterations instead of 1,000,000 | `port/src/core/auth.ts` | a finding; seen: 1 findings: users.password: stored value differs for 19 row(s), e.g. {username=role_other_r1}: "pbkdf2_sha256$1000000" vs "pbkdf2_sha256$600000" | caught |  |
| `session-not-stored` | a token is issued without its jwt_ninja_session row | `port/src/core/auth.ts` | a finding; seen: 411 findings: articles: 2 row(s) stored by django are not stored by nestjs after the same requests | caught |  |
| `comment-hard-delete` | a deleted comment is removed from the table instead of stamped | `port/src/api/comments.ts` | a finding; seen: 1 findings: comments: django keeps 1 soft-deleted row(s); nestjs keeps 0 | caught |  |
| `vary-cookie-dropped` | the article list answers without Vary: Cookie (the view reads the user set by an auth class, not the lazy request.user) | `port/src/api/articles.ts` | a finding; seen: 14 findings: GET /api/articles: header vary is "origin" on nestjs, "cookie, origin" on django | caught |  |
| `headers-only-on-routes` | the answers of the exception filter (404, 405, 500 pages) are written without the middleware response phase, as headers set in an interceptor would be: no security headers, no Vary: origin | `port/src/django/exception.filter.ts` | a finding; seen: 195 findings: DELETE /api/users (DELETE on a POST route): header cross-origin-opener-policy is "(absent)" on nestjs, "same-origin" on django | caught |  |
| `mail-to-own-comment` | the article author is mailed about their own comment | `port/src/core/effects.ts` | a finding; seen: 5 findings: POST /api/articles/{{slug}}/comments: nestjs sends 1 email to cmt_r1@test.com that django does not | caught |  |
| `webhook-not-awaited` | the new-article webhook is sent without await (after the answer) | `port/src/api/articles.ts` | none (predicted miss) | missed | The HTTP sink waits settleMs (150 ms) after each request and a local POST arrives well inside it, so the same call is captured on both sides. |
| `iso-always-millis` | a time is always written with three fraction digits, also when its microsecond is 0 (Django then writes none) | `port/src/core/db.ts` | none (predicted miss) | missed | About one timestamp in a million falls on a whole second, so a run almost never writes one; the judge keeps a timestamp's shape but has nothing to compare. |
| `byte-length-username` | max_length counted in UTF-8 bytes (Buffer.byteLength) instead of characters | `port/src/core/validation.ts` | none (predicted miss) | missed | No request sends a username of 31 to 60 characters with non-ASCII letters, so bytes and characters agree (the too-long probe sends 300 ASCII characters). |
| `etag-on` | Express's default ETag left on | `port/src/main.ts` | none (predicted miss) | missed | ETag is not a compared header (src/modes/api/compare/headers.ts) and no request is conditional; the port also writes its answers with res.end, not res.send, so Express never computes one. |

How it ran: `scripts/api-proof/mutants.mjs examples/api-django-to-nestjs --rwa-args "--noise-runs 0"` (probes on)
through the workflow "API seeded defects (hosted)" on a GitHub-hosted ubuntu runner (Docker): run
[50988353228](https://github.com/farisbasha/rewrite-anything/actions/runs/50988353228), 22 Dec 2026, port commit
2912602b (the port of the proof run 50984834511; table commit 9bcd3b6d), result
`examples/api-django-to-nestjs/results/mutants.json`. The workflow ends red because one result differed from its
prediction (`caught 15 of 20; unexpected: count-as-string`). The replanted defect alone (`--only
count-as-string-replanted`): run [51032772992](https://github.com/farisbasha/rewrite-anything/actions/runs/51032772992),
the same day and port, result `examples/api-django-to-nestjs/results/mutants-replant.json`.

What the misses say: the four predicted misses are gaps of this corpus, not of the judge (no conditional request, no
whole-second timestamp, no long non-ASCII username, and a sink that waits 150 ms after each request). The wrong
prediction is about the patch: a port that sets a global int8 parser cannot make this mistake in that place.
