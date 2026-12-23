# Planted defects

Twenty-three realistic FastAPI-to-Axum porting mistakes, written and predicted in [PREREG.md](PREREG.md) before the
port, planted one at a time with the shared runner on the final port: **22 of 23 caught**. 21 were predicted caught
and were; of the two predicted misses, `feed-unordered` was missed for the predicted reason and `salt-not-prefixed`
was caught (the prediction was wrong, see the row). The unmodified port, run first, had no finding.

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| `detail-key` | validation errors under `detail` instead of `errors` | `port/src/http.rs` | a finding; seen: 53 findings: PUT /api/user: error body shape differs (status 422) | caught |  |
| `pydantic2-texts` | pydantic 2's missing-field text and type | `port/src/pyd.rs` | a finding; seen: 18 findings: POST /api/users: error body wording differs (status 422) | caught |  |
| `strict-str` | a JSON number refused for a str field | `port/src/pyd.rs` | a finding; seen: 44 findings: articles: 5 row(s) stored by fastapi are not stored by axum after the same requests | caught |  |
| `bool-lower-case` | true read into a str field as "true" | `port/src/pyd.rs` | a finding; seen: 8 findings: tags: 1 row(s) stored by axum that fastapi does not store | caught |  |
| `serde-json-errors` | serde_json's error message for a body that is not JSON | `port/src/pyjson.rs` | a finding; seen: 9 findings: POST /api/users/login: error body wording differs (status 422) | caught |  |
| `json-any-content-type` | the body read as JSON whatever its content type | `port/src/handlers.rs` | a finding; seen: 5 findings: users: 1 row(s) stored by axum that fastapi does not store | caught |  |
| `auth-before-body` | the Authorization header checked before the body is parsed | `port/src/main.rs` | a finding; seen: 2 findings: PUT /api/articles/some-slug returns 403 on axum; fastapi returns 404 | caught |  |
| `axum-405` | Axum's 405 (empty body, Allow) for a known path with another method | `port/src/main.rs` | a finding; seen: 18 findings: PATCH /api/tags: content type is "none" on axum, "application/json" on fastapi | caught |  |
| `no-slash-redirect` | a trailing slash answered 404 instead of the 307 redirect | `port/src/main.rs` | a finding; seen: 27 findings: GET /api/tags/ returns 404 on axum; fastapi returns 307 | caught |  |
| `head-on-get` | HEAD answered on GET routes | `port/src/main.rs` | a finding; seen: 3 findings: HEAD /api/tags returns 200 on axum; fastapi returns 405 | caught |  |
| `bearer-accepted` | Bearer read as well as Token | `port/src/handlers.rs` | a finding; seen: 2 findings: GET /api/user returns 200 on axum; fastapi returns 403 | caught |  |
| `bad-token-anonymous` | a bad token on a public route read as anonymous | `port/src/handlers.rs` | a finding; seen: 1 findings: GET /api/articles returns 200 on axum; fastapi returns 403 | caught |  |
| `dependency-error-once` | a failed dependency's validation error reported once | `port/src/handlers.rs` | a finding; seen: 3 findings: DELETE /api/articles/edge-article-{{uid}}/comments/1.5: error body wording differs (status 422) | caught |  |
| `count-total` | articlesCount of the feed as the number of matching articles instead of the page length | `port/src/handlers.rs` | a finding; seen: 3 findings: GET /api/articles/feed: value of `articlesCount` differs | caught |  |
| `email-lower-case` | the whole e-mail lower-cased instead of the domain only | `port/src/validators.rs` | a finding; seen: 10 findings: users: 1 row(s) stored by fastapi are not stored by axum after the same requests | caught |  |
| `tags-sorted` | an article's tags read with ORDER BY tag | `port/src/db.rs` | a finding; seen: 25 findings: POST /api/articles: value of `article.tagList[0]`, `article.tagList[1]` differs | caught |  |
| `slug-ascii-only` | non-ASCII letters dropped from the slug instead of transliterated | `port/src/slug.rs` | a finding; seen: 6 findings: articles: 2 row(s) stored by axum that fastapi does not store | caught |  |
| `cors-star-with-cookie` | Access-Control-Allow-Origin * also for a request with a cookie | `port/src/http.rs` | a finding; seen: 2 findings: GET /api/tags: header access-control-allow-origin is "*" on axum, "https://app.fapi.test" on fastapi | caught |  |
| `url-scheme-422` | an image with a scheme other than http(s) answered 422 instead of the original's 500 | `port/src/http.rs` | a finding; seen: 2 findings: PUT /api/user returns 422 on axum; fastapi returns 500 | caught |  |
| `huge-limit-422` | a limit beyond 64 bits answered 422 instead of 500 | `port/src/handlers.rs` | a finding; seen: 2 findings: GET /api/articles returns 422 on axum; fastapi returns 500 | caught |  |
| `no-updated-trigger` | the articles table created without the updated_at trigger | `port/src/db.rs` | a finding; seen: 1 findings: articles.updated: stored value differs for 2 row(s), e.g. {slug=edge-article-r1}: "1" vs "0" | caught |  |
| `salt-not-prefixed` | the password hashed and checked without the stored salt in front | `port/src/auth.rs` | none predicted; seen: 1 findings: POST /api/users/login returns 400 on axum; fastapi returns 200 | caught | predicted missed (each side checks its own hashes, and the tables show only the hash's prefix and the salt's length), but caught by `fapi/21-login-long-password-cut`: bcrypt reads 72 bytes, so with the 29-character salt in front only the password's first 43 bytes count, without it the first 72 |
| `feed-unordered` | the feed read without ORDER BY a.created_at | `port/src/db.rs` | none predicted | missed | rows come back in insertion order, which is the creation order in every request of the corpus |

How it ran: `scripts/api-proof/mutants.mjs examples/api-fastapi-to-axum --rwa-args "--no-probes --noise-runs 0"`
through the workflow "API seeded defects (hosted)" on a GitHub-hosted ubuntu runner (Docker), run
[50978791179](https://github.com/farisbasha/rewrite-anything/actions/runs/50978791179), 22 Dec 2026. Result:
`examples/api-fastapi-to-axum/results/mutants.json`. The workflow is red only because one result differs from its
prediction (`salt-not-prefixed`).

History of the table: the first run ([50976002569](https://github.com/farisbasha/rewrite-anything/actions/runs/50976002569))
reported 23 of 23, but 20 of its runs also reported an article's tag order that their defect did not touch: the rig
restarted only the patched port between runs, and the original, kept running, got another plan for its unordered
tag query once its tables had statistics. The rig now restarts both sides (PREREG.md, Amendments); the table and
the patches did not change.

With the 21-article list corpus and the rig's PostgreSQL at `autovacuum=off` (issue 937), the same runner and patches
([51205496734](https://github.com/farisbasha/rewrite-anything/actions/runs/51205496734), 23 Dec 2026) again caught 22
of 23 with a clean control run (same results; some finding counts grew with the corpus, for example `strict-str` 50,
`axum-405` 22). `tags-sorted` was also run alone with a noise run (`--no-probes --noise-runs 1`, the condition that
missed it before the rig change, issue 937): caught, 26 findings, noise floor 0 of 479
([51204360426](https://github.com/farisbasha/rewrite-anything/actions/runs/51204360426)). It is caught against the
original's fresh-database order; the original's SQL defines no tag order (PREREG.md, Amendments).
