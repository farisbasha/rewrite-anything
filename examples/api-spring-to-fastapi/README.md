# Example: RealWorld (Conduit), Spring Boot 2.6 to FastAPI 0.168 (Python)

A Python port (FastAPI on uvicorn, SQLAlchemy 2 Core over sqlite3, PyJWT, bcrypt) of the Spring Boot RealWorld
backend, proven by `rwa prove api` **in this repository's CI on a GitHub-hosted ubuntu runner**, against the original
built from its pinned commit on Java 11.

| old | new | items passing | findings (high / medium / low) | noise floor |
|---|---|---|---|---|
| Spring Boot 2.6.3 + Spring Security + MyBatis + SQLite (Java 11) | FastAPI 0.168.2 + Starlette 1.10.0 + SQLAlchemy 2.1.10 + sqlite3 (Python 3.12), same schema | 652 of 652 (verdict `pass`) | 0 / 0 / 0 (one waiver, below) | 0 of 623 requests differ between two runs of the original |

Ledger run [50688311286](https://github.com/farisbasha/rewrite-anything/actions/runs/50688311286) from `main` (commit
39566c7d, entry `spring-to-fastapi/2026-12-20-50688311286` on the `proofs` branch, attested): 267 requests and 356 generated probes per side (623), 6 database tables and 23
access-matrix rows; 18 items carry the waiver. The first judged run on the branch
([50682906283](https://github.com/farisbasha/rewrite-anything/actions/runs/50682906283)) and the branch run before the
merge ([50685168707](https://github.com/farisbasha/rewrite-anything/actions/runs/50685168707)) gave the same numbers. The report is [results/proof-report.v0.json](results/proof-report.v0.json),
the board [results/report.html](results/report.html), the agent file `results/findings.json`, the planted defects
`results/mutants.json`. Pre-registration, port log and defect table: [packs/spring-to-fastapi/proof](../../packs/spring-to-fastapi/proof).

## What is compared

The corpus of `examples/api-spring-to-axum`, all imported, none copied: the RealWorld conformance collection (its
`/api` prefix removed at fetch time, because the original serves at `/`), the `flow/` requests of
`examples/api-spring-to-nestjs` and the `edge/` and `cors/` requests of `examples/api-spring-to-go`, read with
`examples/adapters/config-requests`; the generated probes; six logical tables read from each side's SQLite file; an
access matrix by three roles. Every header a client acts on is compared (the judge's default list since #502), plus
the names the config lists. **GraphQL is outside the proof boundary** (the original also serves `/graphql` through
Netflix DGS; no request touches it).

## How the port was made

FastAPI runs the controllers; everything Spring answers before a controller is one raw ASGI layer in front of it
([packs/spring-to-fastapi/mappings](../../packs/spring-to-fastapi/mappings)):

- Tomcat's 400 page and StrictHttpFirewall's 401 on the raw path, first, with nothing else
  (`port/app/spring.py`, `SpringLayer`).
- Spring Security's six default headers as a `send` wrapper after those checks, and Spring's CorsFilter as a small
  ASGI class of the port (`SpringCors`): Starlette's `CORSMiddleware` answers a preflight and a refusal differently;
  the planted defect `starlette-cors-middleware` shows by how much.
- `JwtTokenFilter` and Spring Security's URL rules in the layer, before any routing: a token with any scheme, a bad
  token read as anonymous, no `HTTPBearer`.
- A table of the original's mappings for 404, 405 with `Allow`, OPTIONS, HEAD and one trailing slash; FastAPI
  (`redirect_slashes=False`, no docs pages) sees only a request a controller takes.
- No Pydantic request models and no `HTTPException`: the body is read from the bytes with Jackson's rules
  (`port/app/jackson.py`: a number keeps its text, trailing text is ignored, one root key), and every stop is one
  exception type caught in an `APIRoute` subclass.
- Java's behaviour in `port/app/java.py` (HashSet order, `trim`, Spring's int conversion, `toSlug`, `@Email`), tested
  with the Go port's tables (`port/tests`).
- The data layer is SQLAlchemy 2 Core on the original's own DDL: writes with `insert`, `update` and `delete`, reads
  with the mapper's SQL as `text()`, and the places MyBatis renders differently kept by hand (an empty `<foreach>`
  fails where SQLAlchemy returns no rows, an empty `<set>` fails, the feed's `limit` counts joined rows).

The first judged run matched (PORT-LOG entry 5). One waiver, `corpus-cascade-both-sides`, and one normalisation
(`articles[].tagList` sorted), both from the shared Spring config for the same causes as in api-spring-to-nestjs.

## Planted defects

Hosted run [50685142275](https://github.com/farisbasha/rewrite-anything/actions/runs/50685142275) (workflow "API seeded defects (hosted)", `rwa prove api --noise-runs 0` per defect, probes on): the unmodified port first (no finding), then one planted defect at a time from [rig/mutants.json](rig/mutants.json). **17 of 20 caught**, every result as the pre-registration predicted. Table with the first finding of each and the reasons for the three misses: [packs/spring-to-fastapi/proof/DEFECTS.md](../../packs/spring-to-fastapi/proof/DEFECTS.md).

## Reproduce it

In CI: Actions, "API proof (hosted)", `pair` = `api-spring-to-fastapi`; planted defects: "API seeded defects
(hosted)", `pair` = `api-spring-to-fastapi`, `rwa_args` = `--noise-runs 0`. Locally, with Docker, Node 20 or newer,
git, curl and bash 4 (see [docs/api-proofs.md](../../docs/api-proofs.md)):

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-spring-to-fastapi out     # report, findings, board, logs in ./out
node scripts/api-proof/mutants.mjs examples/api-spring-to-fastapi --rwa-args "--noise-runs 0"
```

Containers and images are named `rwa-sf-*`; the host ports are 18351 (original) and 18352 (port). The port image is
`python:3.12-slim-bookworm` with the pinned `requirements.txt` (`rig/Dockerfile.new`); the dependency layer depends on
that file only. Unit tests of the port: `cd examples/api-spring-to-fastapi/port && python -m pytest tests`.

## Limits and licences

REST and JSON only, no GraphQL; one database engine (SQLite) on both sides; no side effects (the original sends no
mail); the access matrix ran `GET` endpoints only; no load, latency or concurrency. Three planted defects are invisible
to this corpus by design (a non-ASCII whitespace in a title, masked timestamps, no list longer than 100). Nothing here
says FastAPI is better or worse than Spring Boot. The port is MIT licensed like the original (`port/LICENSE-original`,
copyright Aisensiy); the schema is the original's, the code is new.
