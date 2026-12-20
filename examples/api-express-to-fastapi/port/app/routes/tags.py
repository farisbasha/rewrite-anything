"""routes/tags.js and the status answer of index.js."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from .. import db
from ..deps import ExpressRoute, connection, res_json

router = APIRouter(route_class=ExpressRoute)


@router.get("/")
def api_root():
    return res_json(200, {"status": "API is running on /api"})


@router.get("/api/tags")
def all_tags(conn=Depends(connection)):
    return res_json(200, {"tags": db.all_tags(conn)})
