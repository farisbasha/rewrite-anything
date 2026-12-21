"""RealWorld (Conduit) backend: a Python and FastAPI port of gothinkster/spring-boot-realworld-example-app (Spring Boot
2.6, Spring Security, MyBatis, SQLite), written for rewrite-anything's API proof. Same tables, same SQL behaviour, same
answers, Spring's 401, 400, 415, 405 and error pages included. Rules: packs/spring-to-fastapi.

Start: `uvicorn app.main:app --port $PORT`; the SQLite file is $DB_PATH (default dev.db in the working directory).
"""

from __future__ import annotations

import logging
import os

from fastapi import FastAPI

from .handlers import router
from .spring import ROUTES, SpringLayer
from .store import Store

logging.basicConfig(level=logging.INFO)

store = Store(os.environ.get("DB_PATH", "dev.db"))

api = FastAPI(
    redirect_slashes=False,  # the layer already matched one trailing slash, as Spring MVC does
    docs_url=None,
    redoc_url=None,
    openapi_url=None,  # not part of the original: FastAPI's pages would answer where Spring answers 401
)
api.state.store = store
api.include_router(router)

# Every controller method of the layer's table has its FastAPI route, and nothing else.
_declared = {(m, r.path) for r in router.routes for m in r.methods}
assert _declared == set(ROUTES), _declared ^ set(ROUTES)

app = SpringLayer(api, store)
