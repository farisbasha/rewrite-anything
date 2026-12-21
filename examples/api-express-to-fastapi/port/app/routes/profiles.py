"""controllers/profiles.js and appendFollowers."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import delete, insert

from .. import db
from ..db import Follower, exists
from ..deps import Ctx, ExpressRoute, connection, res_json, verify_token
from ..js import not_found, unauthorized

router = APIRouter(route_class=ExpressRoute)


def profile_json(conn, p: dict, viewer: dict | None) -> dict:
    """A user after appendFollowers: username, bio, image, following, followersCount."""
    following = viewer is not None and exists(conn, Follower, userId=p["id"], followerId=viewer["id"])
    n = db.count(
        conn,
        'SELECT COUNT("User"."id") AS "count" FROM "Users" AS "User" INNER JOIN "Followers" AS "Followers" ON '
        f'"User"."id" = "Followers"."followerId" AND "Followers"."userId" = {int(p["id"])};',
    )
    return {"username": p["username"], "bio": p["bio"], "image": p["image"], "following": following, "followersCount": n}


@router.get("/api/profiles/{username}")
def get_profile(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    p = db.find_user(conn, "username", ctx.params["username"], with_email=False)
    if p is None:
        raise not_found("User profile")
    return res_json(200, {"profile": profile_json(conn, p, ctx.user)})


def follow_toggler(ctx: Ctx, conn):
    if ctx.user is None:
        raise unauthorized()
    p = db.find_user(conn, "username", ctx.params["username"], with_email=False)
    if p is None:
        raise not_found("User profile")
    key = {"userId": p["id"], "followerId": ctx.user["id"]}
    if ctx.method == "POST":
        if not exists(conn, Follower, **key):  # profile.addFollower looks first
            conn.execute(insert(Follower).values(key))
    else:
        conn.execute(delete(Follower).where(Follower.userId == key["userId"], Follower.followerId == key["followerId"]))
    return res_json(200, {"profile": profile_json(conn, p, ctx.user)})


@router.post("/api/profiles/{username}/follow")
def follow(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    return follow_toggler(ctx, conn)


@router.delete("/api/profiles/{username}/follow")
def unfollow(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    return follow_toggler(ctx, conn)
