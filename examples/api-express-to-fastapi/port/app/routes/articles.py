"""controllers/articles.js, controllers/favorites.js and controllers/comments.js."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import delete, insert, select, update

from .. import db
from ..db import Article, Comment, Favorite, Tag, TagList, exists, literal, now_millis, pg_text, sql, string_violation
from ..deps import Ctx, ExpressRoute, connection, verify_token, res_json
from ..js import (
    UNDEFINED,
    JSError,
    already_taken,
    destructure,
    field_required,
    forbidden,
    get,
    iterate,
    not_found,
    number_string,
    parse_int,
    read,
    same_value,
    slugify,
    to_number,
    trim_of,
    truthy,
    unauthorized,
    utf16_len,
)
from .profiles import profile_json

router = APIRouter(route_class=ExpressRoute)


def favorites(conn, article_id: int, viewer: dict | None):
    """appendFavorites: `favorited` for the reader, and the count."""
    fav = viewer is not None and exists(conn, Favorite, articleId=article_id, userId=viewer["id"])
    n = db.count(
        conn,
        'SELECT COUNT("User"."id") AS "count" FROM "Users" AS "User" INNER JOIN "Favorites" AS "Favorites" ON '
        f'"User"."id" = "Favorites"."userId" AND "Favorites"."articleId" = {int(article_id)};',
    )
    return fav, n


def article_json(conn, art: dict, tags, viewer: dict | None) -> dict:
    """An article after appendTagList, appendFollowers and appendFavorites. Without an author, appendFollowers calls a
    method the article does not have."""
    if art["author"] is None:
        raise JSError("toAppend.hasFollower is not a function")
    fav, n = favorites(conn, art["id"], viewer)
    return {
        "slug": art["slug"],
        "title": art["title"],
        "description": art["description"],
        "body": art["body"],
        "createdAt": art["createdAt"],
        "updatedAt": art["updatedAt"],
        "tagList": tags,
        "author": profile_json(conn, art["author"], viewer),
        "favorited": fav,
        "favoritesCount": n,
    }


def articles_json(conn, rows: list[dict], viewer) -> list:
    return [article_json(conn, a, db.article_tags(conn, a["id"]), viewer) for a in rows]


def page(ctx: Ctx) -> tuple[float, float]:
    """`{ limit = 3, offset = 0 } = req.query`, then `parseInt(limit)` and `offset * limit`."""
    limit_v, offset_v = ctx.q("limit"), ctx.q("offset")
    if limit_v is UNDEFINED:
        limit_v = 3.0
    if offset_v is UNDEFINED:
        offset_v = 0.0
    return parse_int(limit_v), to_number(offset_v) * to_number(limit_v)


TAG_JOIN_INNER = (
    ' INNER JOIN ( "TagList" AS "tagList->TagList" INNER JOIN "Tags" AS "tagList" ON "tagList"."name" = '
    '"tagList->TagList"."tagName") ON "Article"."id" = "tagList->TagList"."articleId" AND '
)
TAG_JOIN_LEFT = (
    ' LEFT OUTER JOIN ( "TagList" AS "tagList->TagList" INNER JOIN "Tags" AS "tagList" ON "tagList"."name" = '
    '"tagList->TagList"."tagName") ON "Article"."id" = "tagList->TagList"."articleId"'
)


@router.get("/api/articles")
def all_articles(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    author, tag, favorited = ctx.q("author"), ctx.q("tag"), ctx.q("favorited")
    limit, offset = page(ctx)
    from_ = '"Articles" AS "Article"'
    outer_join = db.TAG_AND_AUTHOR_JOIN
    where = []
    if truthy(author):
        from_ += ' INNER JOIN "Users" AS "author" ON "Article"."userId" = "author"."id" AND ' + db.where_eq('"author"."username"', author)
    if truthy(tag):
        cond = db.where_eq('"Tag"."name"', tag)
        where.append(
            '( SELECT "TagList"."articleId" FROM "TagList" AS "TagList" INNER JOIN "Tags" AS "Tag" ON "TagList"."tagName" = '
            f'"Tag"."name" AND {cond} WHERE ("Article"."id" = "TagList"."articleId") LIMIT 1 ) IS NOT NULL'
        )
        outer_join = (
            TAG_JOIN_INNER
            + db.where_eq('"tagList"."name"', tag)
            + ' LEFT OUTER JOIN "Users" AS "author" ON "Article"."userId" = "author"."id"'
        )
    if truthy(favorited):
        fu = db.find_user(conn, "username", favorited, with_email=True)
        if fu is None:
            raise JSError("Cannot read properties of null (reading 'getFavorites')")
        inner = from_ + f' INNER JOIN "Favorites" AS "Favorites" ON "Article"."id" = "Favorites"."articleId" AND "Favorites"."userId" = {number_string(fu["id"])}'
        if where:
            inner += " WHERE " + " AND ".join(where)
        rows = db.list_query(conn, inner, outer_join, limit, offset)
        n = db.count(
            conn,
            'SELECT COUNT("Article"."id") AS "count" FROM "Articles" AS "Article" INNER JOIN "Favorites" AS "Favorites" '
            f'ON "Article"."id" = "Favorites"."articleId" AND "Favorites"."userId" = {int(fu["id"])};',
        )
    else:
        inner = from_ + (" WHERE " + " AND ".join(where) if where else "")
        rows = db.list_query(conn, inner, outer_join, limit, offset)
        # findAndCountAll counts the joined rows: an article with three tags counts three times
        count_sql = 'SELECT count("Article"."id") AS "count" FROM "Articles" AS "Article"'
        count_sql += TAG_JOIN_INNER + db.where_eq('"tagList"."name"', tag) if truthy(tag) else TAG_JOIN_LEFT
        if truthy(author):
            count_sql += ' INNER JOIN "Users" AS "author" ON "Article"."userId" = "author"."id" AND ' + db.where_eq('"author"."username"', author)
        else:
            count_sql += ' LEFT OUTER JOIN "Users" AS "author" ON "Article"."userId" = "author"."id"'
        n = db.count(conn, count_sql + ";")
    return res_json(200, {"articles": articles_json(conn, rows, ctx.user), "articlesCount": n})


@router.post("/api/articles")
def create_article(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    if ctx.user is None:
        raise unauthorized()
    art = read(ctx.body, "article")
    destructure(art, "title", "req.body.article")
    title, description, body, tag_list = (get(art, k) for k in ("title", "description", "body", "tagList"))
    if not truthy(title):
        raise field_required("A title")
    if not truthy(description):
        raise field_required("A description")
    if not truthy(body):
        raise field_required("An article body")
    slug = slugify(title)
    if db.plain_article_id(conn, slug) is not None:
        raise already_taken("Title")
    string_violation(["slug", "title", "description", "body"], {"slug": slug, "title": title, "description": description, "body": body})
    created = now_millis()
    # Article.create answers with the values Postgres returns: a number sent as a title comes back as text
    row = conn.execute(
        insert(Article)
        .values(slug=slug, title=pg_text(title), description=pg_text(description), body=pg_text(body), createdAt=created, updatedAt=created)
        .returning(Article.id, Article.slug, Article.title, Article.description, Article.body)
    ).one()
    # No transaction: the article stays when the tag loop below throws (keep.01)
    for tag in iterate(tag_list, "tagList"):
        name = trim_of(tag, "tag")
        if exists(conn, Tag, name=name):
            add_tag(conn, row.id, name)
        elif utf16_len(tag) > 2:
            conn.execute(insert(Tag).values(name=name))
            add_tag(conn, row.id, name)
    updated = now_millis()
    conn.execute(update(Article).where(Article.id == row.id).values(userId=ctx.user["id"], updatedAt=updated))
    fav, n = favorites(conn, row.id, ctx.user)
    article = {
        "slug": row.slug,
        "title": row.title,
        "description": row.description,
        "body": row.body,
        "updatedAt": updated,
        "createdAt": created,
        "tagList": tag_list,  # as sent, not as stored
        "author": profile_json(conn, ctx.user, ctx.user),
        "favorited": fav,
        "favoritesCount": n,
    }
    return res_json(201, {"article": article})


def add_tag(conn, article_id: int, name: str) -> None:
    """article.addTagList(tag): link once."""
    if not exists(conn, TagList, articleId=article_id, tagName=name):
        conn.execute(insert(TagList).values(articleId=article_id, tagName=name))


@router.get("/api/articles/feed")
def articles_feed(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    if ctx.user is None:
        raise unauthorized()
    limit, offset = page(ctx)
    ids = sql(
        conn,
        'SELECT "User"."id" FROM "Users" AS "User" INNER JOIN "Followers" AS "Followers" ON "User"."id" = '
        f'"Followers"."userId" AND "Followers"."followerId" = {int(ctx.user["id"])};',
    ).scalars()
    cond = ' WHERE "Article"."userId" IN (' + (", ".join(number_string(i) for i in ids) or "NULL") + ")"
    n = db.count(conn, 'SELECT count("Article"."id") AS "count" FROM "Articles" AS "Article"' + db.TAG_AND_AUTHOR_JOIN + cond + ";")
    rows = db.list_query(conn, '"Articles" AS "Article"' + cond, db.TAG_AND_AUTHOR_JOIN, limit, offset)
    return res_json(200, {"articles": articles_json(conn, rows, ctx.user), "articlesCount": n})


@router.get("/api/articles/{slug}")
def single_article(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    art = db.article_by_slug(conn, ctx.params["slug"])
    if art is None:
        raise not_found("Article")
    return res_json(200, {"article": article_json(conn, art, art["joinTags"], ctx.user)})


def own_article(ctx: Ctx, conn) -> dict:
    """The start of update and delete: 401, find with includes, 404, author check."""
    if ctx.user is None:
        raise unauthorized()
    art = db.article_by_slug(conn, ctx.params["slug"])
    if art is None:
        raise not_found("Article")
    if art["author"] is None:
        raise JSError("Cannot read properties of null (reading 'id')")
    if ctx.user["id"] != art["author"]["id"]:
        raise forbidden("article")
    return art


@router.put("/api/articles/{slug}")
def update_article(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    art = own_article(ctx, conn)
    data = read(ctx.body, "article")
    destructure(data, "title", "req.body.article")
    title, description, body = (get(data, k) for k in ("title", "description", "body"))
    changes: dict = {}

    def set_attr(col: str, v) -> None:
        if not same_value(art[col], v):
            changes[col] = v
        art[col] = v

    if truthy(title):
        set_attr("slug", slugify(title))
        set_attr("title", title)
    if truthy(description):
        set_attr("description", description)
    if truthy(body):
        set_attr("body", body)
    if changes:
        string_violation(list(changes), changes)
        art["updatedAt"] = now_millis()
        values = {k: pg_text(v) for k, v in changes.items()}
        conn.execute(update(Article).where(Article.id == art["id"]).values(**values, updatedAt=art["updatedAt"]))
    # save() answers with the values as set (a number stays a number)
    return res_json(200, {"article": article_json(conn, art, art["joinTags"], ctx.user)})


@router.delete("/api/articles/{slug}")
def delete_article(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    art = own_article(ctx, conn)
    conn.execute(delete(Article).where(Article.id == art["id"]))
    return res_json(200, {"message": {"body": ["Article deleted successfully"]}})


# ---- controllers/favorites.js


def favorite_toggler(ctx: Ctx, conn):
    if ctx.user is None:
        raise unauthorized()
    art = db.article_by_slug(conn, ctx.params["slug"])
    if art is None:
        raise not_found("Article")
    key = {"articleId": art["id"], "userId": ctx.user["id"]}
    if ctx.method == "POST":
        if not exists(conn, Favorite, **key):  # article.addUser looks first
            conn.execute(insert(Favorite).values(key))
    else:
        conn.execute(delete(Favorite).where(Favorite.articleId == key["articleId"], Favorite.userId == key["userId"]))
    return res_json(200, {"article": article_json(conn, art, art["joinTags"], ctx.user)})


@router.post("/api/articles/{slug}/favorite")
def favorite(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    return favorite_toggler(ctx, conn)


@router.delete("/api/articles/{slug}/favorite")
def unfavorite(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    return favorite_toggler(ctx, conn)


# ---- controllers/comments.js


@router.get("/api/articles/{slug}/comments")
def all_comments(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    article_id = db.plain_article_id(conn, ctx.params["slug"])
    if article_id is None:
        raise not_found("Article")
    out = []
    for c in list(db.comments_of(conn, article_id)):
        if c["author_id"] is None:
            raise JSError("toAppend.hasFollower is not a function")
        author = {"id": c["author_id"], "username": c["author_username"], "bio": c["author_bio"], "image": c["author_image"]}
        out.append(
            {"id": c["id"], "body": c["body"], "createdAt": c["createdAt"], "updatedAt": c["updatedAt"], "author": profile_json(conn, author, ctx.user)}
        )
    return res_json(200, {"comments": out})


@router.post("/api/articles/{slug}/comments")
def create_comment(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    if ctx.user is None:
        raise unauthorized()
    c = read(ctx.body, "comment")
    destructure(c, "body", "req.body.comment")
    body = get(c, "body")
    if not truthy(body):
        raise field_required("Comment body")
    article_id = db.plain_article_id(conn, ctx.params["slug"])
    if article_id is None:
        raise not_found("Article")
    string_violation(["body"], {"body": body})
    now = now_millis()
    row = conn.execute(
        insert(Comment)
        .values(body=pg_text(body), createdAt=now, updatedAt=now, articleId=article_id, userId=ctx.user["id"])
        .returning(Comment.id, Comment.body)
    ).one()
    comment = {"id": row.id, "body": row.body, "updatedAt": now, "createdAt": now, "author": profile_json(conn, ctx.user, ctx.user)}
    return res_json(201, {"comment": comment})


@router.delete("/api/articles/{slug}/comments/{commentId}")
def delete_comment(ctx: Ctx = Depends(verify_token), conn=Depends(connection)):
    """Comment.findByPk(commentId) ignores the slug; Postgres casts the literal to integer (or fails with its message)."""
    if ctx.user is None:
        raise unauthorized()
    row = sql(
        conn, f'SELECT "id", "userId" FROM "Comments" AS "Comment" WHERE "Comment"."id" = {literal(ctx.params["commentId"])};'
    ).first()
    if row is None:
        raise not_found("Comment")
    if row.userId is None or row.userId != ctx.user["id"]:
        raise forbidden("comment")
    conn.execute(delete(Comment).where(Comment.id == row.id))
    return res_json(200, {"message": {"body": ["Comment deleted successfully"]}})


__all__ = ["router", "select"]
