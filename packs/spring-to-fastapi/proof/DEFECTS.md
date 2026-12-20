# Planted defects

Twenty realistic Spring-to-FastAPI porting mistakes, written and predicted in [PREREG.md](PREREG.md) before any
defect run, planted one at a time with the shared runner on the final port and the 652-item corpus: **17 of
20 caught**, every result as predicted; the 3 misses were predicted before any run and the reason is given. The
unmodified port, run first, had no finding.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| `starlette-cors-middleware` | Starlette's CORSMiddleware (any origin, the six methods, the three headers) instead of the Spring-shaped CORS of the layer | `port/app/spring.py` | a finding; seen: 573 findings: OPTIONS /user returns 400 on fastapi; spring returns 200 | caught |  |
| `security-headers-everywhere` | the security headers also on the firewall's 401 and Tomcat's 400 | `port/app/spring.py` | a finding; seen: 350 findings: GET /articles//comments: header x-content-type-options is "nosniff" on fastapi, "(absent)" on spring | caught |  |
| `bearer-scheme-only` | only the Bearer scheme is read from Authorization (FastAPI's HTTPBearer), not any scheme as split(" ")[1] | `port/app/auth.py` | a finding; seen: 382 findings: articles: 3 row(s) stored by spring are not stored by fastapi after the same requests | caught |  |
| `bad-token-401` | a bad or expired token answers 401, as a get_current_user dependency that raises does, instead of reading the request as anonymous | `port/app/spring.py` | a finding; seen: 6 findings: GET /articles/{{slug}}/comments (Authorization is a malformed token) returns 401 on fastapi; spring returns 200 | caught |  |
| `pydantic-register-body` | a Pydantic model with str fields reads the registration body | `port/app/handlers.py` | a finding; seen: 21 findings: users: 3 row(s) stored by spring are not stored by fastapi after the same requests | caught |  |
| `starlette-405` | a known path with another method goes to Starlette's router, which answers 405 with a JSON body | `port/app/spring.py` | a finding; seen: 2 findings: PATCH /tags: content type is "application/json" on fastapi, "none" on spring | caught |  |
| `http-exception-detail` | a missing record answers FastAPI's HTTPException body ({"detail": "Not Found"}) instead of Spring Boot's error JSON | `port/app/spring.py` | a finding; seen: 117 findings: GET /articles/{{slug}}: error body shape differs (status 404) | caught |  |
| `slash-stripped-before-gate` | the URL rules see the path without its trailing slash, so GET /tags/ is public | `port/app/spring.py` | a finding; seen: 14 findings: GET /tags/ anonymously: spring denied (401), fastapi allowed (200) - NEW OPENED A DOOR | caught |  |
| `empty-in-list-false` | SQLAlchemy's empty expanding IN is kept, so the feed with no article in the page answers 200 | `port/app/store.py` | a finding; seen: 4 findings: GET /articles/feed returns 200 on fastapi; spring returns 500 | caught |  |
| `tags-in-request-order` | tags stored in request order instead of java.util.HashSet order | `port/app/store.py` | a finding; seen: 23 findings: GET /tags: value of `tags[3]`, `tags[4]`, `tags[5]`, `tags[6]`, `tags[7]`, `tags[9]` (+1) differs | caught |  |
| `password-hashed-on-update` | PUT /user hashes the new password (the original stores it as sent) | `port/app/handlers.py` | a finding; seen: 2 findings: POST /users/login returns 200 on fastapi; spring returns 422 | caught |  |
| `anonymous-favorites-count` | an anonymous reader gets the real favoritesCount of one article (the original answers 0) | `port/app/store.py` | a finding; seen: 1 findings: GET /articles/{{slug}}: value of `article.favoritesCount` differs | caught |  |
| `comment-delete-any-user` | any signed-in user can delete any comment | `port/app/handlers.py` | a finding; seen: 4 findings: DELETE /articles/{{slug}}/comments/{{cid}} returns 204 on fastapi; spring returns 403 | caught |  |
| `415-without-accept` | the 415 answer leaves out Accept: application/json, application/*+json | `port/app/spring.py` | a finding; seen: 23 findings: POST /users: header accept is "(absent)" on fastapi, "application/*+json, application/json" on spring | caught |  |
| `python-strip-for-trim` | @NotBlank with Python's str.strip() instead of Java's String.trim() | `port/app/java.py` | a finding; seen: 2 findings: users: 1 row(s) stored by spring are not stored by fastapi after the same requests | caught |  |
| `python-int-for-param` | @RequestParam int read with Python's int() instead of Spring's conversion | `port/app/spring.py` | a finding; seen: 8 findings: GET /articles returns 400 on fastapi; spring returns 200 | caught |  |
| `isoformat-dates` | timestamps written with datetime.isoformat() (+00:00, six digits) instead of Jackson's .SSSZ | `port/app/java.py` | a finding; seen: 59 findings: POST /articles: value of `article.createdAt`, `article.cursor.data`, `article.updatedAt` differs | caught |  |
| `unicode-whitespace-slug` | the slug pattern's \s left to Python's Unicode-aware re (Java's \s is ASCII only) | `port/app/java.py` | none (predicted miss) | missed | No title in the corpus has a whitespace character outside ASCII, where Python's \s and Java's \s differ. |
| `updated-at-written` | PUT /articles/{slug} also writes updated_at (the original's mapper never does) | `port/app/store.py` | none (predicted miss) | missed | The judge masks timestamp values (it keeps their shape, which this patch does not change), and updated_at is not a column of the logical tables. |
| `pagination-limit-cap` | a limit above 100 is not capped | `port/app/store.py` | none (predicted miss) | missed | Too few rows: no request of the corpus lists more than 100 articles, so a cap of 100 and no cap give the same answer. |

How it ran: `scripts/api-proof/mutants.mjs examples/api-spring-to-fastapi --rwa-args "--noise-runs 0"` (probes on)
through the workflow "API seeded defects (hosted)" on a GitHub-hosted ubuntu runner (Docker), run
[50685142275](https://github.com/farisbasha/rewrite-anything/actions/runs/50685142275), 20 Dec 2026, branch commit
f5a1d5d4, before the squash. Result: `examples/api-spring-to-fastapi/results/mutants.json`.

History of the table: the first run ([50684065854](https://github.com/farisbasha/rewrite-anything/actions/runs/50684065854),
port commit dfdf08aa) also caught 17 of 20, every result as predicted, but the patch of `security-headers-everywhere`
wrapped `send` a second time, so it doubled the headers on every answer instead of adding them to the firewall's and
Tomcat's answers only (PORT-LOG entry 6). The patch now does what the table says; the run above is the whole table
again.
