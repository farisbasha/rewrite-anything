# Planted defects

Twenty Express-to-FastAPI porting mistakes, one at a time, with the shared runner, on the final port: 19 of 20 caught,
each as the table expects. The first nine translate the express-to-go and express-to-axum tables into this port; the
others are mistakes a FastAPI port makes (Pydantic validation, `HTTPException`, Starlette's 405, slash redirect,
case-sensitive routes and `CORSMiddleware`, Python's `\W` and `isoformat`, bcrypt 5's 72-byte limit). They were planned
with their predictions in [PREREG.md](PREREG.md) before the port; one prediction was wrong (`json-charset-dropped`,
amendment 1). The unmodified port had no finding.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| `article-delete-any-author` | any logged-in user can delete any article | `port/app/routes/articles.py` | a finding; seen: 2 findings: DELETE /api/articles/{{slug}} returns 200 on fastapi; express returns 403 | caught |  |
| `comment-delete-any-author` | any logged-in user can delete someone else's comment | `port/app/routes/articles.py` | a finding; seen: 2 findings: DELETE /api/articles/{{slug}}/comments/{{cid}} returns 200 on fastapi; express returns 403 | caught |  |
| `password-stored-plain` | the password is stored without hashing at registration | `port/app/routes/users.py` | a finding; seen: 3 findings: POST /api/users/login returns 422 on fastapi; express returns 200 | caught |  |
| `unauthorized-403` | a missing login answers 403 instead of 401 | `port/app/js.py` | a finding; seen: 13 findings: POST /api/articles returns 403 on fastapi; express returns 401 | caught |  |
| `count-distinct` | articlesCount counts distinct articles instead of the original's article-tag rows | `port/app/routes/articles.py` | a finding; seen: 8 findings: GET /api/articles: value of `articlesCount` differs | caught |  |
| `tag-list-missing-is-empty` | an article sent without tagList is created with no tags (the original answers 500 and leaves an author-less article) | `port/app/routes/articles.py` | a finding; seen: 49 findings: POST /api/articles returns 201 on fastapi; express returns 500 | caught |  |
| `favorite-without-lookup` | favoriting inserts without looking for the pair first, so a second favorite hits the primary key | `port/app/routes/articles.py` | a finding; seen: 1 findings: POST /api/articles/h-llo-w-rld-{{uid}}/favorite returns 500 on fastapi; express returns 200 | caught |  |
| `pagination-default-limit` | the list default limit is 20, not 3 | `port/app/routes/articles.py` | a finding; seen: 2 findings: GET /api/articles: fastapi adds field(s) `articles[3]` that express does not return | caught |  |
| `password-guard-fixed` | PUT /api/user without a password keeps the old hash (the original always hashes and fails with 500) | `port/app/routes/users.py` | a finding; seen: 28 findings: users.email: 2 row(s) with values that do not match /@/ in fastapi, 1 in express | caught |  |
| `pydantic-register-body` | registration reads a Pydantic body model (username, email, password as str), so FastAPI validates the body first | `port/app/routes/users.py` | a finding; seen: 15 findings: users: 1 row(s) stored by express are not stored by fastapi after the same requests | caught |  |
| `http-exception-detail` | "Article not found" raised as FastAPI's HTTPException, answered as {"detail": ...} | `port/app/routes/articles.py` | a finding; seen: 12 findings: GET /api/articles/{{slug}}: error body shape differs (status 404) | caught |  |
| `starlette-405` | a known path with another method is handed to FastAPI, whose router answers 405 with Allow | `port/app/express.py` | a finding; seen: 5 findings: PATCH /api/tags: content type is "application/json" on fastapi, "text/html" on express | caught |  |
| `redirect-slashes` | a path with a trailing slash answered with a 307 redirect to the path without it, as Starlette's redirect_slashes does | `port/app/express.py` | a finding; seen: 8 findings: GET /api/tags/ returns 307 on fastapi; express returns 200 | caught |  |
| `case-sensitive-routes` | routes become case-sensitive, as Starlette's router is | `port/app/express.py` | a finding; seen: 12 findings: GET /API/TAGS returns 404 on fastapi; express returns 200 | caught |  |
| `starlette-cors-middleware` | Access-Control-Allow-Origin only on requests with an Origin header, as Starlette's CORSMiddleware sends it | `port/app/express.py` | a finding; seen: 264 findings: POST /api/users: header access-control-allow-origin is "(absent)" on fastapi, "*" on express | caught |  |
| `python-slugify` | slugify with Python's str.strip, str.lower and a Unicode-aware \W | `port/app/js.py` | a finding; seen: 4 findings: favorites: 1 row(s) stored by express are not stored by fastapi after the same requests | caught |  |
| `dates-isoformat` | createdAt and updatedAt written with datetime.isoformat() (+00:00, six fraction digits) | `port/app/js.py` | a finding; seen: 48 findings: POST /api/articles: value of `article.createdAt`, `article.updatedAt` differs | caught |  |
| `html-404-as-json` | an unknown route with another method answers the JSON 404 | `port/app/express.py` | a finding; seen: 6 findings: POST /api/users/no-such-route: content type is "application/json" on fastapi, "text/html" on express | caught |  |
| `json-charset-dropped` | JSON answered as application/json without charset=utf-8 | `port/app/deps.py` | a finding; seen: 257 findings: POST /api/users: content type parameters are "(none)" on fastapi, "charset=utf-8" on express | caught |  |
| `bcrypt-long-password-error` | a password over 72 bytes is passed to the bcrypt package as it is (bcrypt 5 raises ValueError where node's bcrypt cuts at 72 bytes) | `port/app/passwords.py` | no finding (predicted miss) | missed | No request of the corpus or of the probes sends a password longer than 72 bytes; tests/test_libs.py test_bcrypt_cuts_at_72_bytes covers it. |

How it ran: `scripts/api-proof/mutants.mjs examples/api-express-to-fastapi --rwa-args "--no-probes --noise-runs 0"`
through the workflow "API seeded defects (hosted)" on a GitHub-hosted ubuntu runner (Docker), run 50663625555, 20 Dec
2026, on the port commit of the pull request. Without probes: 278 requests per side plus the isolated write trials per
defect. Result: `examples/api-express-to-fastapi/results/mutants.json`. A local preflight on a native Mac rig gave the
same 20 results (port log entry 11).
