"""FastAPI dependencies and the route class: the request as the original's handlers see it, the token middleware,
`res.json`, and the error handler.

No Pydantic body or query models: the original reads JavaScript values (a number where a string is expected is a valid
request to it, answered by Sequelize or Postgres), and FastAPI's validation would answer 422 `{"detail": [...]}` first.
"""

from __future__ import annotations

import logging
from collections.abc import Iterator
from dataclasses import dataclass, field

from fastapi import Depends, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.routing import APIRoute
from sqlalchemy import exc

from . import db, jsonwebtoken
from .js import UNDEFINED, AppError, JSError, get, not_found, stringify, truthy

log = logging.getLogger("port")


@dataclass
class Ctx:
    """`req` after Express's middleware: parsed body, query, decoded route parameters, method (HEAD stays HEAD)."""

    body: object
    query: dict
    params: dict
    method: str
    user: dict | None = None  # req.loggedUser (found without its email)
    token: str | None = None
    email: object = field(default=UNDEFINED)  # req.headers.email, set by the token middleware

    def q(self, name: str):
        return self.query.get(name, UNDEFINED)


def express_request(request: Request) -> Ctx:
    e = request.state.express
    return Ctx(body=e["body"], query=e["query"], params=e["params"], method=e["method"])


def connection() -> Iterator:
    with db.engine.connect() as conn:
        yield conn


def verify_token(request: Request, ctx: Ctx = Depends(express_request), conn=Depends(connection)) -> Ctx:
    """middleware/authentication.js: no header is anonymous; the token is the second word whatever the scheme."""
    header = request.headers.get("authorization")
    if not header:
        return ctx
    parts = header.split(" ")
    if len(parts) < 2 or parts[1] == "":
        raise JSError("Token missing or malformed")
    payload = jsonwebtoken.verify(parts[1])
    if not truthy(payload):
        raise JSError("Invalid Token")
    email = get(payload, "email")
    user = db.find_user(conn, "email", email, with_email=False)
    if user is None:
        raise not_found("User")
    ctx.user, ctx.token, ctx.email = user, parts[1], email
    return ctx


def res_json(status: int, body) -> Response:
    """Express's res.json: JSON.stringify and `application/json; charset=utf-8`."""
    return Response(stringify(body).encode("utf-8", "surrogatepass"), status, media_type="application/json; charset=utf-8")


def error_response(e: Exception) -> Response:
    """middleware/errorHandler.js: the app's own errors with their status, everything else a 500 with its message."""
    if isinstance(e, AppError):
        return res_json(e.status, {"errors": {"body": [e.message]}})
    if isinstance(e, JSError):
        msg = e.message
    elif isinstance(e, exc.DBAPIError):
        msg = db.error_message(e)
    else:
        log.exception("unexpected error")
        msg = str(e)
    return res_json(500, {"errors": {"body": [msg]}})


class ExpressRoute(APIRoute):
    """Every error a handler or a dependency raises goes to the original's error handler, inside the route, so the
    Express layer's headers apply to it (FastAPI's handler for Exception answers from outside the middleware)."""

    def get_route_handler(self):
        handler = super().get_route_handler()

        async def run(request: Request) -> Response:
            try:
                return await handler(request)
            except (HTTPException, RequestValidationError):
                raise  # FastAPI's own answers; the port never raises them, a port that does shows in the proof
            except Exception as e:  # noqa: BLE001: every error is an answer in the original
                return error_response(e)

        return run
