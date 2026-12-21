# The FastAPI port

A FastAPI port of the `backend/` of TonyMckes/conduit-realworld-example-app (Express 5, Sequelize 6, Postgres), for the
proof in this folder. Python 3.12, FastAPI on uvicorn, SQLAlchemy 2 with psycopg 3, bcrypt.

| File | What it is |
|---|---|
| `app/express.py` | Express's routing, `cors()`, `express.json()`, HEAD, ETag and the HTML 404, as one ASGI layer in front of FastAPI |
| `app/deps.py` | the request as the handlers see it, the token middleware (a dependency), `res.json`, the error handler (a route class) |
| `app/routes/*.py` | the controllers, one FastAPI router per original controller file |
| `app/db.py` | SQLAlchemy models of the schema `sequelize.sync()` creates, Sequelize's literals, the statements the answers depend on |
| `app/js.py`, `app/v8json.py`, `app/jsonwebtoken.py`, `app/passwords.py` | JavaScript values and V8's JSON.parse, jsonwebtoken and node bcrypt, with their error texts |
| `tests/` | unit tests against tables printed by Node and the original (`make_*_cases.mjs`) |

Run the tests: `pip install -r requirements.txt pytest && python -m pytest tests`. Start: `uvicorn app.main:app --port
3001` with the original's environment (`DEV_DB_HOSTNAME`, `DEV_DB_USERNAME`, `DEV_DB_PASSWORD`, `DEV_DB_NAME`,
`JWT_KEY`). MIT (`LICENSE`); the original's notice is `LICENSE-original`.
