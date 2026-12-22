# Mappings and their evidence

Every mapping in this pack must point at evidence: a proof run, a sample port, or an upstream doc.
A mapping without evidence is a guess and does not belong here.

| Mapping | What it covers | Evidence |
|---|---|---|
| [original.md](original.md) | what the original and its framework do around the endpoints that a port must keep, and Axum's different default | [the original at its pin](https://github.com/nsidnev/fastapi-realworld-example-app/tree/029eb7781c60d5f563ee8990a0cbfb79b244538c), [PREREG.md](../proof/PREREG.md) (A/A runs 50967661438, 50968510234) |
| [routing.md](routing.md) | Starlette's router, slash redirect, CORS and 500 page in one Axum fallback | `examples/api-fastapi-to-axum/port/src/main.rs`, `http.rs`; the proof runs in [proof/README.md](../proof/README.md) |
| [validation.md](validation.md) | FastAPI body handling, dependency order and pydantic 1 rules | `port/src/handlers.rs`, `pyd.rs`, `pyjson.rs`, `validators.rs` |
| [auth.md](auth.md) | the `Token` header, PyJWT tokens and salted bcrypt | `port/src/auth.rs` |
| [data.md](data.md) | the aiosql and PyPika statements, bind types, schema and read order | `port/src/db.rs` |
