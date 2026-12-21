"""controllers/users.js (register, login) and controllers/user.js (current user, update)."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import insert, update

from .. import jsonwebtoken, passwords
from ..db import User, find_user, now_millis, pg_text, string_violation
from ..deps import Ctx, ExpressRoute, connection, express_request, res_json, verify_token
from ..js import (
    UNDEFINED,
    AppError,
    JSObject,
    already_taken,
    destructure,
    field_required,
    get,
    not_found,
    ordered_keys,
    read,
    same_value,
    truthy,
    unauthorized,
)

router = APIRouter(route_class=ExpressRoute)


def user_json(u: dict, *keys: str) -> dict:
    return {k: u[k] for k in keys}


@router.post("/api/users")
def sign_up(ctx: Ctx = Depends(express_request), conn=Depends(connection)):
    u = read(ctx.body, "user")
    destructure(u, "username", "req.body.user")
    username, email, bio, image, password = (get(u, k) for k in ("username", "email", "bio", "image", "password"))
    if not truthy(username):
        raise field_required("A username")
    if not truthy(email):
        raise field_required("An email")
    if not truthy(password):
        raise field_required("A password")
    if find_user(conn, "email", email, with_email=True) is not None:
        raise already_taken("Email", "try logging in")
    hashed = passwords.hash_password(password)
    vals = {"email": email, "username": username, "bio": bio, "image": image, "password": hashed}
    string_violation(["email", "username", "bio", "image", "password"], vals)
    now = now_millis()
    # Sequelize leaves undefined attributes out of the INSERT, so bio and image are then NULL
    row = {"email": pg_text(email), "username": pg_text(username), "password": hashed, "createdAt": now, "updatedAt": now}
    if bio is not UNDEFINED:
        row["bio"] = pg_text(bio)
    if image is not UNDEFINED:
        row["image"] = pg_text(image)
    created = conn.execute(insert(User).values(row).returning(User.email, User.username, User.bio, User.image)).one()
    token = jsonwebtoken.sign(created.username, created.email)
    return res_json(201, {"user": {"email": created.email, "username": created.username, "bio": created.bio, "image": created.image, "token": token}})


@router.post("/api/users/login")
def sign_in(ctx: Ctx = Depends(express_request), conn=Depends(connection)):
    destructure(ctx.body, "user", "req.body")
    u = get(ctx.body, "user")
    email = read(u, "email")
    existent = find_user(conn, "email", email, with_email=True)
    if existent is None:
        raise not_found("Email", "sign in first")
    if not passwords.check_password(get(u, "password"), existent["password"]):
        raise AppError(422, "Wrong email/password combination")
    # jwtSign(user): the request's user, so a login token usually has no username
    token = jsonwebtoken.sign(get(u, "username"), get(u, "email"))
    return res_json(200, {"user": {**user_json(existent, "email", "username", "bio", "image"), "token": token}})


@router.get("/api/user")
def current_user(ctx: Ctx = Depends(verify_token)):
    if ctx.user is None:
        raise unauthorized()
    u = ctx.user
    return res_json(200, {"user": {**user_json(u, "username", "bio", "image"), "token": ctx.token, "email": ctx.email}})


@router.put("/api/user")
def update_user(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    if ctx.user is None:
        raise unauthorized()
    destructure(ctx.body, "user", "req.body")
    user = get(ctx.body, "user")
    password = read(user, "password")
    u = dict(ctx.user)  # found without its email: email is a key only once the request sets it
    changed: list[str] = []
    if isinstance(user, JSObject):
        for k in ordered_keys(user):
            if k in ("email", "username", "bio", "image"):
                cur = u.get(k, UNDEFINED)
                if not same_value(cur, user[k]) and k not in changed:
                    changed.append(k)
                u[k] = user[k]
    # `password !== undefined || password !== ""` is always true: the original always hashes
    hashed = passwords.hash_password(password)
    string_violation(changed, u)
    values = {k: pg_text(u[k]) for k in ("email", "username", "bio", "image") if k in changed}
    values.update(password=hashed, updatedAt=now_millis())
    conn.execute(update(User).where(User.id == u["id"]).values(values))
    out = {**user_json(u, "username", "bio", "image"), "token": ctx.token}
    if "email" in u:
        out["email"] = u["email"]
    return res_json(200, {"user": out})
