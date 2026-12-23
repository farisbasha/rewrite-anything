# Port log: fastapi-to-axum

Written while porting. Nothing of the original ran on a maintainer's machine: the original ran only in the rig's
image on GitHub-hosted runners (the A/A runs of [PREREG.md](PREREG.md)), and the port was built and judged there too.
Every rule below was read in the original at its pin or in the pinned library sources (wheels and sdists at the
versions of the original's `poetry.lock`), not taken from recorded answers.

## What I read

- The original at `029eb77`: `app/main.py`, `app/api/routes/**`, `app/api/dependencies/*`, `app/api/errors/*`,
  `app/models/**`, `app/services/*`, `app/db/repositories/*`, `app/db/queries/sql/*.sql`,
  `app/db/migrations/versions/fdf8821871d7_main_tables.py`, `app/core/config.py`, `poetry.lock`.
- FastAPI 0.79.1 `routing.py`, `dependencies/utils.py`, `security/api_key.py`; Starlette 0.19.1 `routing.py`,
  `middleware/cors.py`, `middleware/errors.py`, `datastructures.py`, `responses.py`; uvicorn 0.18.2
  `protocols/http/h11_impl.py`, `middleware/proxy_headers.py`.
- pydantic 1.9.2 `fields.py`, `main.py`, `validators.py`, `networks.py`, `errors.py`; email-validator 1.1.3;
  PyJWT 2.4.0 `api_jwt.py`, `api_jws.py`; passlib 1.7.4 bcrypt handler; python-slugify 6.1.2 `slugify.py`;
  aiosql 6.2 `adapters/asyncpg.py`; PyPika 0.48.9 (the filter text generated with the sdist); CPython 3.9.10
  `Modules/_json.c` and `Lib/json/decoder.py`, `html/entities.py`.
- `examples/api-laravel-to-axum/port` and `examples/api-flask-to-axum/port` (server shape, sqlx use, Python helpers).

## Log

1. **Axum's router cannot be the router.** Starlette tries routes in order, answers the first path-only match with
   405 through the app's error handler (no `Allow`), redirects the other slash form with 307 when any route matches,
   matches the percent-decoded path and lets `$` match before a final newline. One fallback handler with Starlette's
   regexes does all of it. Rules `routing.01` to `routing.05`.
2. **CORS sits outside the endpoints but inside the 500 page.** `CORSMiddleware` answers every preflight before
   routing; `ServerErrorMiddleware` is outside it, so a 500 has no CORS headers. Rules `routing.06` to `routing.08`.
3. **Python's JSON decoder, not serde_json.** FastAPI hands the `JSONDecodeError` to the 422 with its message,
   position in characters and the whole document; NaN and duplicate keys are accepted; bad UTF-8 and deep nesting are
   a 400. A scanner after `_json.c`. Rule `valid.02`.
4. **The body before the dependencies, the dependencies in order.** `solve_dependencies` parses the body first, then
   runs route-level and parameter dependencies with sub-dependencies first; a failed dependency is not cached, so
   `DELETE .../comments/abc` reports `comment_id` twice. Rules `valid.01`, `valid.03`.
5. **pydantic 1 coerces.** `str` fields take numbers and booleans as `str(v)`, `orm_mode` models use `getattr` on a
   non-dict, `EmailStr` lower-cases only the domain, `HttpUrl` errors carry `ctx` sets that turn into a 500 in the
   original's handler. Rules `valid.04` to `valid.09`.
6. **The token and the salt.** Exactly `Token <jwt>`; a bad token is 403 on public routes too; PyJWT's JSON text with
   `ensure_ascii`; bcrypt over the 29-character stored salt plus the password. Rules `auth.01` to `auth.04`.
7. **The SQL text decides the order.** No list but the feed has `ORDER BY`; the port sends aiosql's statements with
   its `$n` numbering and PyPika's filter text, binds `integer` ids and `bigint` limits like asyncpg, and keeps one
   connection as asyncpg's LIFO pool does. Rules `data.01`, `data.02`, `data.06`.
8. **What the article build reads.** `_get_article_from_db_record` reads profile, tags, count and favorited in that
   order; the migration's trigger moves `updated_at`. Rules `data.03` to `data.05`.
9. **python-slugify tries `text_unidecode` first.** Its table (Artistic licence or GPL) is not copied: the port
   transliterates with the `deunicode` crate (BSD-3-Clause) and keeps slugify's entity and quote steps. Slugs of
   non-Latin titles can differ; listed under "Not covered".
10. **First hosted runs.** Run 50974726494 (no probes, no noise run): 473 of 473. Run 50975769264 (probes, noise run):
    1025 of 1025, noise floor 0 of 988, the one pre-registered waiver.
11. **Planted defects need both sides fresh.** The first planted-defect run (50976002569) reported a tag order in 20
    runs whose defect did not touch it: between runs the rig restarted only the patched port, while the original kept
    its process and its tables' statistics, and PostgreSQL then chose another plan for the unordered tag query.
    `rig.sh restart` now restarts both sides; the rerun (50978791179) caught 22 of 23 with a clean control run. Rule
    `data.07`.
12. **Statistics survive a reset.** With the 21-article list corpus (`examples/corpora/realworld-lists.api.json`)
    the original's noise run differed from its first run on 27 of 1054 requests, all in `tagList` order (issue 937).
    The rig's reset truncates the tables, and `TRUNCATE` keeps the statistics autoanalyze wrote during the run before;
    with them PostgreSQL read an article's tags through the `articles_to_tags` primary key (byte order) instead of the
    fresh-database plan (insertion order), from the first request on. Probe runs 51203053093 (a new schema and process
    per reset) and 51203058296 (`autovacuum=off`) both gave 0 of 1054 over three runs of the original, with the
    fresh-database order everywhere. The rig now runs PostgreSQL with `autovacuum=off`. Rule `data.07`.

## Turned into rules

- `routing.01`, `routing.02`, `routing.03`, `routing.04`, `routing.05`: from entry 1
- `routing.06`, `routing.07`, `routing.08`: from entry 2
- `valid.02`: from entry 3
- `valid.01`, `valid.03`: from entry 4
- `valid.04`, `valid.05`, `valid.06`, `valid.07`, `valid.08`, `valid.09`: from entry 5
- `auth.01`, `auth.02`, `auth.03`, `auth.04`: from entry 6
- `data.01`, `data.02`, `data.06`: from entry 7
- `data.03`, `data.04`, `data.05`: from entry 8
- `data.07`: from entries 11 and 12

## Not turned into rules

- Entry 9: a licence choice of this port; the difference is listed under "Not covered".
- Entry 10: results, not rules.
