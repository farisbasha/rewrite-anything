# Port log: spring-to-fastapi

Written while porting. Each entry: what happened, the evidence, what was done. Every image build and judged run below
is a hosted GitHub run named by its id; no server ran on a maintainer's machine. The unit tests of the port and an
in-process check of the ASGI layer (no server, no Docker) ran on the maintainer's Mac in a Python virtual environment.

## What I read

- The original at its pin: `WebSecurityConfig`, `JwtTokenFilter`, `DefaultJwtService`, `CustomizeExceptionHandler`,
  `JacksonCustomizations`, `DateTimeHandler`, the `api/*Api.java` controllers, the param classes and their
  validators, `Article.toSlug`, `Page`, the query services, the MyBatis mappers, `application.properties`.
- The proven ports of the same original: `examples/api-spring-to-go/port/src` (the map for the order of checks, the
  firewall, CORS, the body reader and the handlers; its `java_test.go` tables), `examples/api-spring-to-ktor` and its
  pack (`PREREG`, `PORT-LOG`, `DEFECTS`, the rule files).
- `packs/express-to-fastapi` and its port (why a raw ASGI layer in front of FastAPI, why no Pydantic request models,
  the Python image of its rig).
- FastAPI 0.168.2 `security/http.py`, Starlette 1.10.0 `middleware/cors.py` and `routing.py`, SQLAlchemy 2.1.10's
  rendering of an empty expanding `IN`, bcrypt 5.1.0 and PyJWT 2.15.1, all in the pinned versions.
- `docs/api-proofs.md`, the header comparison of #502 and the `Expires` rule of #645.

## Log

1. **FastAPI's own answers, read before the port.** In the pinned versions: `HTTPBearer` answers a missing or
   non-Bearer `Authorization` with 401 and `WWW-Authenticate: Bearer`; Starlette's `CORSMiddleware` passes a request
   without `Origin` untouched (no `Vary`) and refuses a preflight with 400 `Disallowed CORS headers` unless every
   requested header is allowed (`cors/03` asks for one allowed and one other header, which Spring accepts); its
   router answers a known path with another method with 405 `{"detail":"Method Not Allowed"}` and redirects a
   trailing slash with 307; SQLAlchemy 2.1 renders an empty expanding `IN` as
   `IN (SELECT 1 FROM (SELECT 1) WHERE 1!=1)` and returns no rows, where MyBatis renders `in ()` and the original
   fails. Two lines of the pre-registration said otherwise in their first draft and were corrected against these
   sources before it merged. So the whole of Spring's filter chain went into one raw ASGI layer in front of FastAPI,
   with its own CORS class, the token filter and the URL rules, and a table of the original's mappings for 404, 405
   and OPTIONS; the store checks each list before an `IN`. Rules `routing.01` to `routing.03`, `headers.01`,
   `headers.02`, `auth.01` to `auth.03`, `data.01`.
2. **The Java helpers, tested before the first build.** `port/tests/test_java.py` runs the tables of the Go port's
   `java_test.go` (HashSet order, `toSlug`, Spring's int conversion, `@Email`, Java's trim, the date format) against
   the Python helpers; all passed on the Mac. `port/tests/test_layer.py` calls the ASGI app in process (firewall 401
   with no header, Tomcat 400, anonymous 401 before routing, HEAD, one trailing slash, 405 with `Allow`, 415 with
   `Accept`, the 403 CORS refusal, `1E2`-style coercion, HashSet tag order). Rules `java.01` to `java.06`, `json.02`
   to `json.04`, `routing.04`.
3. **The layer split into stages.** The first draft of `SpringLayer` was one function. It became Tomcat and the
   firewall, then a `send` wrapper for the six headers, then `SpringCors`, then the token filter and the rules, the
   order of Spring's filters, so that each planted defect of the pre-registration is one text swap in one file (the
   CORS one replaces one line with Starlette's `CORSMiddleware`). The tests of entry 2 passed before and after.
   Not a rule: how this port is written.
4. **The schema runs through sqlite3, not SQLAlchemy.** The original's DDL is several statements; SQLAlchemy's
   `exec_driver_sql` hands the text to `sqlite3.Cursor.execute`, which refuses more than one (checked in the
   virtual environment: `ProgrammingError: You can only execute one statement at a time`). The store opens the file
   once with `sqlite3.connect(...).executescript(schema.sql)` before the engine. Rule `build.03`.
5. **First judged run: 652 of 652, noise floor 0 of 623** (run
   [50682906283](https://github.com/farisbasha/rewrite-anything/actions/runs/50682906283), judge = port = dfdf08aa, a branch commit before the rebase on `main`,
   stack probes FastAPI 0.168.2, Starlette 1.10.0, SQLAlchemy 2.1.10, Python 3.12.16). The image built the first
   time. Checked by hand in the exchanges that the comparison was not empty: `cors/03` answers
   `Access-Control-Allow-Headers: Content-Type` on both sides, `cors/09` 403 `Invalid CORS request` on both,
   `edge/26` a 401 with no header on both, `edge/18` stores the username `1E2` on both, `edge/19` accepts a
   no-break-space username on both, `flow/52` registers with a numeric password (201) on both. 18 items carry the shared waiver
   `corpus-cascade-both-sides`. What made the first run match: the order of checks and the handlers taken from the
   Go port, the Jackson rules written out in `jackson.py`, the mapper's read SQL kept as text. Rules `routing.05`,
   `routing.06`, `headers.03`, `headers.04`, `auth.04`, `auth.05`, `json.01`, `json.05` to `json.07`, `data.02`
   to `data.07`, `build.01`, `build.02`, `build.04`.

6. **A planted defect that did more than it said** (seeded-defect run
   [50684065854](https://github.com/farisbasha/rewrite-anything/actions/runs/50684065854), 17 of 20 caught, every
   result as predicted): `security-headers-everywhere` was meant to add the six headers to the firewall's 401 and
   Tomcat's 400 only, but its patch also wrapped `send` a second time, so every other answer carried each header
   twice (first finding: `x-content-type-options` is `nosniff, nosniff`). A caught defect, but not the one the table
   describes. The patch now wraps only the answers before the filter chain, and the whole table ran again (DEFECTS.md).
   The table was wrong, not the port. Not a rule.

## Turned into rules

- `routing.01` to `routing.03`, `headers.01`, `headers.02`, `auth.01` to `auth.03`, `data.01`: from entry 1
- `java.01` to `java.06`, `json.02` to `json.04`, `routing.04`: from entry 2
- `build.03`: from entry 4
- `routing.05`, `routing.06`, `headers.03`, `headers.04`, `auth.04`, `auth.05`, `json.01`, `json.05` to `json.07`,
  `data.02` to `data.07`, `build.01`, `build.02`, `build.04`: from entry 5 (each held on the first judged run; the
  requests and planted defects that show each one are named in its row)

## Not turned into rules

- Entry 3: how this port is written, not a rule of a FastAPI port.
- Entry 6: a mistake in the defect table, not in the port.
