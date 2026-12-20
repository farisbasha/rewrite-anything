"""The controllers of the original (api/*.java) and the services they call, one route per controller method.

No Pydantic model reads a body or a query: Spring reads them with Jackson and its own conversions (`app/spring.py`),
and FastAPI's validation would answer 422 `{"detail": [...]}` first. A handler returns the answer or raises a
SpringFail; anything else is Spring Boot's 500 page (SpringRoute).
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request, Response

from . import store as db
from .auth import User, hash_password, password_matches, to_token, token_of
from .java import blank, is_email, is_empty, to_slug
from .spring import (
    STRING,
    STRING_LIST,
    Call,
    FieldErrors,
    SpringFail,
    SpringRoute,
    call_of,
    forbidden,
    int_param,
    json_response,
    not_found,
    query_value,
    raw_body,
    read_bean,
)

router = APIRouter(route_class=SpringRoute)


def store(request: Request) -> db.Store:
    return request.app.state.store


def me(call: Call) -> User:
    """The principal of a route the URL rules protect."""
    return call.user


def user_json(c, user_id: str, token: str | None) -> dict:
    u = db.user_by(c, "id", user_id)
    return {"user": {"email": u.email, "username": u.username, "bio": u.bio, "image": u.image, "token": token}}


# ---- UsersApi ----


@router.post("/users")
def register(request: Request, raw: bytes = Depends(raw_body), s: db.Store = Depends(store)):
    call = call_of(request)
    p = read_bean(call, raw, "user", {"email": STRING, "username": STRING, "password": STRING})
    email, username, password = p.get("email"), p.get("username"), p.get("password")
    with s.tx() as c:
        errs = FieldErrors()
        if blank(email):
            errs.add("email", "can't be empty")
        if not is_email(email):
            errs.add("email", "should be an email")
        if not is_empty(email) and db.user_by(c, "email", email) is not None:
            errs.add("email", "duplicated email")
        if blank(username):
            errs.add("username", "can't be empty")
        if not is_empty(username) and db.user_by(c, "username", username) is not None:
            errs.add("username", "duplicated username")
        if blank(password):
            errs.add("password", "can't be empty")
        if errs:
            raise errs.fail()
        u = db.new_user(email, username, hash_password(password))
        db.insert_user(c, u)
        return json_response(201, user_json(c, u.id, to_token(u)))


@router.post("/users/login")
def login(request: Request, raw: bytes = Depends(raw_body), s: db.Store = Depends(store)):
    call = call_of(request)
    p = read_bean(call, raw, "user", {"email": STRING, "password": STRING})
    email, password = p.get("email"), p.get("password")
    errs = FieldErrors()
    if blank(email):
        errs.add("email", "can't be empty")
    if not is_email(email):
        errs.add("email", "should be an email")
    if blank(password):
        errs.add("password", "can't be empty")
    if errs:
        raise errs.fail()
    with s.tx() as c:
        u = db.user_by(c, "email", email)
        if u is not None and password_matches(password, u.password):
            return json_response(200, user_json(c, u.id, to_token(u)))
    raise SpringFail(422, {"message": "invalid email or password"})


# ---- CurrentUserApi: the token in the answer is the one the client sent ----


@router.get("/user")
def current_user(request: Request, s: db.Store = Depends(store)):
    call = call_of(request)
    with s.tx() as c:
        return json_response(200, user_json(c, me(call).id, token_of(call.authorization)))


@router.put("/user")
def update_current_user(request: Request, raw: bytes = Depends(raw_body), s: db.Store = Depends(store)):
    """CurrentUserApi.updateProfile. UpdateUserParam's fields default to "" ("leave unchanged"); null stays null.
    The password is stored as sent: the original never encodes it on this path."""
    call = call_of(request)
    p = read_bean(call, raw, "user", {"email": STRING, "password": STRING, "username": STRING, "bio": STRING, "image": STRING})
    val = {k: p.get(k, "") for k in ("email", "password", "username", "bio", "image")}
    errs = FieldErrors()
    if not is_email(val["email"]):
        errs.add("email", "should be an email")
        raise errs.fail()
    user = me(call)
    with s.tx() as c:
        by_email = db.user_by(c, "email", val["email"])
        by_username = db.user_by(c, "username", val["username"])
        if by_email is not None and by_email.id != user.id:
            errs.add("email", "email already exist")
        if by_username is not None and by_username.id != user.id:
            errs.add("username", "username already exist")
        if errs:
            raise errs.fail()
        for k in ("email", "username", "password", "bio", "image"):  # User.update: empty or null is ignored
            if not is_empty(val[k]):
                setattr(user, k, val[k])
        db.update_user(c, user)
        return json_response(200, user_json(c, user.id, token_of(call.authorization)))


# ---- ArticlesApi ----


@router.post("/articles")
def create_article(request: Request, raw: bytes = Depends(raw_body), s: db.Store = Depends(store)):
    """ArticlesApi.createArticle answers 200, not 201."""
    call = call_of(request)
    p = read_bean(call, raw, "article", {"title": STRING, "description": STRING, "body": STRING, "tagList": STRING_LIST})
    title, description, body = p.get("title"), p.get("description"), p.get("body")
    # DuplicatedArticleValidator calls Article.toSlug(title), which throws on null: a 500, even if other fields are bad
    if title is None:
        raise TypeError("NullPointerException: title")
    with s.tx() as c:
        errs = FieldErrors()
        if blank(title):
            errs.add("title", "can't be empty")
        if db.article_by_slug(c, to_slug(title)) is not None:
            errs.add("title", "article name exists")
        if blank(description):
            errs.add("description", "can't be empty")
        if blank(body):
            errs.add("body", "can't be empty")
        if errs:
            raise errs.fail()
        tag_list = p.get("tagList")
        if tag_list is None:
            raise TypeError("NullPointerException: new HashSet<>(null)")
        article_id = db.create_article(c, title, description, body, tag_list, me(call).id)
    with s.tx() as c:
        return json_response(200, {"article": db.find_article_by_id(c, article_id, me(call)).json()})


def articles_json(list_, count) -> dict:
    return {"articles": [a.json() for a in list_], "articlesCount": count}


@router.get("/articles/feed")
def feed(request: Request, s: db.Store = Depends(store)):
    call = call_of(request)
    page = db.page_of(int_param(call, "offset", 0), int_param(call, "limit", 20))
    with s.tx() as c:
        return json_response(200, articles_json(*db.find_user_feed(c, me(call), page)))


@router.get("/articles")
def list_articles(request: Request, s: db.Store = Depends(store)):
    call = call_of(request)
    page = db.page_of(int_param(call, "offset", 0), int_param(call, "limit", 20))
    tag, author, favorited = query_value(call, "tag"), query_value(call, "author"), query_value(call, "favorited")
    with s.tx() as c:
        return json_response(200, articles_json(*db.find_recent_articles(c, tag, author, favorited, page, call.user)))


# ---- ArticleApi ----


@router.get("/articles/{slug}")
def get_article(slug: str, request: Request, s: db.Store = Depends(store)):
    call = call_of(request)
    with s.tx() as c:
        a = db.find_article_by_slug(c, slug, call.user)
    if a is None:
        raise not_found()
    return json_response(200, {"article": a.json()})


@router.put("/articles/{slug}")
def update_article(slug: str, request: Request, raw: bytes = Depends(raw_body), s: db.Store = Depends(store)):
    """ArticleApi.updateArticle: the body is read before the 404 and the 403; UpdateArticleParam defaults to ""."""
    call = call_of(request)
    p = read_bean(call, raw, "article", {"title": STRING, "body": STRING, "description": STRING})
    with s.tx() as c:
        a = db.article_by_slug(c, slug)
        if a is None:
            raise not_found()
        if a.user_id is None or me(call).id != a.user_id:
            raise forbidden()
        db.update_article(c, a, p.get("title", ""), p.get("description", ""), p.get("body", ""))
    with s.tx() as c:
        return json_response(200, {"article": db.find_article_by_slug(c, a.slug, me(call)).json()})


@router.delete("/articles/{slug}")
def delete_article(slug: str, request: Request, s: db.Store = Depends(store)):
    call = call_of(request)
    with s.tx() as c:
        a = db.article_by_slug(c, slug)
        if a is None:
            raise not_found()
        if a.user_id is None or me(call).id != a.user_id:
            raise forbidden()
        db.delete_article(c, a.id)
    return Response(status_code=204)


# ---- ArticleFavoriteApi ----


def _favorite(slug: str, call: Call, s: db.Store, add: bool):
    with s.tx() as c:
        a = db.article_by_slug(c, slug)
        if a is None:
            raise not_found()
        if add:
            db.save_favorite(c, a.id, me(call).id)
        else:
            db.delete_favorite(c, a.id, me(call).id)
    with s.tx() as c:
        return json_response(200, {"article": db.find_article_by_slug(c, slug, me(call)).json()})


@router.post("/articles/{slug}/favorite")
def favorite(slug: str, request: Request, s: db.Store = Depends(store)):
    return _favorite(slug, call_of(request), s, add=True)


@router.delete("/articles/{slug}/favorite")
def unfavorite(slug: str, request: Request, s: db.Store = Depends(store)):
    return _favorite(slug, call_of(request), s, add=False)


# ---- CommentsApi ----


@router.post("/articles/{slug}/comments")
def create_comment(slug: str, request: Request, raw: bytes = Depends(raw_body), s: db.Store = Depends(store)):
    """CommentsApi.createComment (201): the body is validated before the article lookup."""
    call = call_of(request)
    body = read_bean(call, raw, "comment", {"body": STRING}).get("body")
    if blank(body):
        errs = FieldErrors()
        errs.add("body", "can't be empty")
        raise errs.fail()
    with s.tx() as c:
        a = db.article_by_slug(c, slug)
        if a is None:
            raise not_found()
        comment_id = db.create_comment(c, body, me(call).id, a.id)
    with s.tx() as c:
        return json_response(201, {"comment": db.find_comment_by_id(c, comment_id, me(call)).json()})


@router.get("/articles/{slug}/comments")
def list_comments(slug: str, request: Request, s: db.Store = Depends(store)):
    call = call_of(request)
    with s.tx() as c:
        a = db.article_by_slug(c, slug)
        if a is None:
            raise not_found()
        return json_response(200, {"comments": [x.json() for x in db.find_comments_by_article(c, a.id, call.user)]})


@router.delete("/articles/{slug}/comments/{id}")
def delete_comment(slug: str, id: str, request: Request, s: db.Store = Depends(store)):
    """The article's author or the comment's author may delete it."""
    call = call_of(request)
    with s.tx() as c:
        a = db.article_by_slug(c, slug)
        if a is None:
            raise not_found()
        found = db.find_comment(c, a.id, id)
        if found is None:
            raise not_found()
        uid = me(call).id
        if not (a.user_id is not None and uid == a.user_id) and not (found.user_id is not None and uid == found.user_id):
            raise forbidden()
        db.delete_comment(c, found.id)
    return Response(status_code=204)


# ---- ProfileApi ----


@router.get("/profiles/{username}")
def get_profile(username: str, request: Request, s: db.Store = Depends(store)):
    call = call_of(request)
    with s.tx() as c:
        p = db.find_profile(c, username, call.user)
    if p is None:
        raise not_found()
    return json_response(200, {"profile": p.json()})


@router.post("/profiles/{username}/follow")
def follow(username: str, request: Request, s: db.Store = Depends(store)):
    call = call_of(request)
    with s.tx() as c:
        target = db.user_by(c, "username", username)
        if target is None:
            raise not_found()
        db.save_relation(c, me(call).id, target.id)
    with s.tx() as c:
        return json_response(200, {"profile": db.find_profile(c, username, me(call)).json()})


@router.delete("/profiles/{username}/follow")
def unfollow(username: str, request: Request, s: db.Store = Depends(store)):
    """Answers 404 when there is no relation to remove."""
    call = call_of(request)
    with s.tx() as c:
        target = db.user_by(c, "username", username)
        if target is None:
            raise not_found()
        if not db.find_relation(c, me(call).id, target.id):
            raise not_found()
        db.delete_relation(c, me(call).id, target.id)
    with s.tx() as c:
        return json_response(200, {"profile": db.find_profile(c, username, me(call)).json()})


# ---- TagsApi ----


@router.get("/tags")
def tags(s: db.Store = Depends(store)):
    with s.tx() as c:
        return json_response(200, {"tags": db.all_tags(c)})
