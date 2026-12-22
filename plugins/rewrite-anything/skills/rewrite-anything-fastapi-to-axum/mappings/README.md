# Mappings and their evidence

Every mapping in this pack must point at evidence: a proof run, a sample port, or an upstream doc.
A mapping without evidence is a guess and does not belong here.

| Mapping | What it covers | Evidence |
|---|---|---|
| [original.md](original.md) | what the original and its framework do around the endpoints that a port must keep, and Axum's different default | [the original at its pin](https://github.com/nsidnev/fastapi-realworld-example-app/tree/029eb7781c60d5f563ee8990a0cbfb79b244538c), [PREREG.md](../proof/PREREG.md) (A/A runs 50967661438, 50968510234) |
| [routing.md](routing.md) | Starlette's router, slash redirect, CORS and 500 page in one Axum fallback | [port](../../../examples/api-fastapi-to-axum/port/src/main.rs), [http](../../../examples/api-fastapi-to-axum/port/src/http.rs), [PORT-LOG](../proof/PORT-LOG.md) entries 1 and 2 |
| [validation.md](validation.md) | FastAPI body handling, dependency order and pydantic 1 rules | [port](../../../examples/api-fastapi-to-axum/port/src/pyd.rs), [handlers](../../../examples/api-fastapi-to-axum/port/src/handlers.rs), [json](../../../examples/api-fastapi-to-axum/port/src/pyjson.rs), [PORT-LOG](../proof/PORT-LOG.md) entries 3 to 5 |
| [auth.md](auth.md) | the `Token` header, PyJWT tokens and salted bcrypt | [port](../../../examples/api-fastapi-to-axum/port/src/auth.rs), [PORT-LOG](../proof/PORT-LOG.md) entry 6 |
| [data.md](data.md) | the aiosql and PyPika statements, bind types, schema and read order | [port](../../../examples/api-fastapi-to-axum/port/src/db.rs), [PORT-LOG](../proof/PORT-LOG.md) entries 7, 8 and 11 |
