"""A FastAPI port of TonyMckes/conduit-realworld-example-app (backend: Express 5, Sequelize 6, Postgres).

Start: `uvicorn app.main:app --port $PORT`. Reads the original's environment (DEV_DB_*, JWT_KEY, PORT).
"""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI

from . import db
from .express import ROUTES, ExpressLayer
from .routes import articles, profiles, tags, users


@asynccontextmanager
async def lifespan(_app):
    db.create_schema()  # sequelize.sync() at start
    yield


api = FastAPI(
    lifespan=lifespan,
    redirect_slashes=False,  # Express matches `/api/tags/`; the Express layer already did
    docs_url=None,
    redoc_url=None,
    openapi_url=None,  # not part of the original; FastAPI's pages would answer where Express answers 404
)
ROUTERS = (tags.router, users.router, articles.router, profiles.router)
for r in ROUTERS:
    api.include_router(r)

# Every route of the Express layer's table has its FastAPI route, and nothing else.
_declared = {(m, r.path) for router in ROUTERS for r in router.routes for m in r.methods}
assert _declared == {(r.method, r.fastapi_path) for r in ROUTES}, _declared ^ {(r.method, r.fastapi_path) for r in ROUTES}

app = ExpressLayer(api)
