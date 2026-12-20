"""The original's MyBatis mappers and read services on SQLAlchemy 2 Core, over the same SQLite file layout.

Writes go through Core statements on Table objects. The read side keeps the mapper XML's SQL text (`text()`): several
of the original's lists have no `order by` or apply `limit` to joined rows, so their rows come in the order SQLite's
plan for that text gives, and the port must send the same text. MyBatis' dynamic SQL is kept where it fails: an empty
`<foreach>` renders `in` with nothing after it, a SQL error and a 500 in the original, where SQLAlchemy would run an
empty-set expression and answer an empty list.
"""

from __future__ import annotations

import sqlite3
import uuid
from collections.abc import Callable
from contextlib import closing, contextmanager
from dataclasses import dataclass, field
from pathlib import Path

from sqlalchemy import Column, Integer, MetaData, String, Table, Text, bindparam, create_engine, delete, insert, select, text, update
from sqlalchemy.engine import Connection

from .auth import User
from .java import hash_set_order, is_empty, iso, now_ms, to_slug

DEFAULT_IMAGE = "https://static.productionready.io/images/smiley-cyrus.jpg"

meta = MetaData()
users = Table(
    "users", meta, Column("id", String, primary_key=True), Column("username", String), Column("password", String),
    Column("email", String), Column("bio", Text), Column("image", String),
)
articles = Table(
    "articles", meta, Column("id", String, primary_key=True), Column("user_id", String), Column("slug", String),
    Column("title", String), Column("description", Text), Column("body", Text), Column("created_at", Integer),
    Column("updated_at", Integer),
)
article_favorites = Table("article_favorites", meta, Column("article_id", String), Column("user_id", String))
follows = Table("follows", meta, Column("user_id", String), Column("follow_id", String))
tags = Table("tags", meta, Column("id", String, primary_key=True), Column("name", String))
article_tags = Table("article_tags", meta, Column("article_id", String), Column("tag_id", String))
comments = Table(
    "comments", meta, Column("id", String, primary_key=True), Column("body", Text), Column("article_id", String),
    Column("user_id", String), Column("created_at", Integer), Column("updated_at", Integer),
)


class EmptyForeach(Exception):
    """MyBatis rendered `in` over an empty `<foreach>`: SQLite's syntax error, Spring Boot's 500 page."""


def in_list(name: str, ids: list) -> dict:
    """The values of an expanding `in :name`. MyBatis' `<foreach open="(" close=")">` over an empty list renders
    nothing, so the original's statement fails; SQLAlchemy would render an empty set and match nothing."""
    if not ids:
        raise EmptyForeach(name)
    return {name: list(ids)}


# ---- read side: ArticleReadService.xml, CommentReadService.xml, UserReadService.xml, ... ----

SELECT_ARTICLE_DATA = """select
  A.id articleId, A.slug articleSlug, A.title articleTitle, A.description articleDescription, A.body articleBody,
  A.created_at articleCreatedAt, A.updated_at articleUpdatedAt, T.name tagName,
  U.id userId, U.username userUsername, U.bio userBio, U.image userImage
  from articles A
  left join article_tags AT on A.id = AT.article_id
  left join tags T on T.id = AT.tag_id
  left join users U on U.id = A.user_id"""

ARTICLE_JOINS = """
  left join article_tags AT on A.id = AT.article_id
  left join tags T on T.id = AT.tag_id
  left join article_favorites AF on AF.article_id = A.id
  left join users AU on AU.id = A.user_id
  left join users AFU on AFU.id = AF.user_id"""

SELECT_COMMENT_DATA = """SELECT C.id commentId, C.body commentBody, C.created_at commentCreatedAt,
    C.article_id commentArticleId, U.id userId, U.username userUsername, U.bio userBio, U.image userImage
    from comments C left join users U on C.user_id = U.id"""


def _expanding(sql: str, *names: str):
    return text(sql).bindparams(*(bindparam(n, expanding=True) for n in names))


@dataclass
class Profile:
    id: str | None
    username: str | None
    bio: str | None
    image: str | None
    following: bool = False

    def json(self) -> dict:
        return {"username": self.username, "bio": self.bio, "image": self.image, "following": self.following}


@dataclass
class ArticleData:
    id: str
    slug: str | None
    title: str | None
    description: str | None
    body: str | None
    created_at: int
    updated_at: int
    author: Profile
    tag_list: list[str] = field(default_factory=list)
    favorited: bool = False
    favorites_count: int = 0

    def json(self) -> dict:
        """ArticleData as Jackson writes it: every getter, the internal `id` and `getCursor()` (updatedAt) too."""
        return {
            "id": self.id,
            "slug": self.slug,
            "title": self.title,
            "description": self.description,
            "body": self.body,
            "favorited": self.favorited,
            "favoritesCount": self.favorites_count,
            "createdAt": iso(self.created_at),
            "updatedAt": iso(self.updated_at),
            "tagList": self.tag_list,
            "author": self.author.json(),
            "cursor": {"data": iso(self.updated_at)},
        }


@dataclass
class CommentData:
    id: str
    body: str | None
    created_at: int
    author: Profile

    def json(self) -> dict:
        """CommentData: updatedAt and the cursor both carry createdAt (the resultMap maps commentCreatedAt twice)."""
        t = iso(self.created_at)
        return {"id": self.id, "body": self.body, "createdAt": t, "updatedAt": t, "author": self.author.json(), "cursor": {"data": t}}


def group_articles(rows) -> list[ArticleData]:
    """MyBatis' nested result mapping: rows with the same article id merge, tags collect in row order."""
    out: dict[str, ArticleData] = {}
    for r in rows:
        a = out.get(r.articleId)
        if a is None:
            a = ArticleData(
                r.articleId, r.articleSlug, r.articleTitle, r.articleDescription, r.articleBody, r.articleCreatedAt,
                r.articleUpdatedAt, Profile(r.userId, r.userUsername, r.userBio, r.userImage),
            )
            out[a.id] = a
        if r.tagName is not None and r.tagName not in a.tag_list:
            a.tag_list.append(r.tagName)
    return list(out.values())


def page_of(offset: int, limit: int) -> tuple[int, int]:
    """`new Page(offset, limit)`: offset below 1 stays 0, limit below 1 stays 20, above 100 becomes 100."""
    o = offset if offset > 0 else 0
    lim = 100 if limit > 100 else (limit if limit > 0 else 20)
    return o, lim


class Store:
    def __init__(self, path: str):
        # one connection at a time is enough for the proof's sequential requests; sqlite3 may be used from FastAPI's
        # worker threads
        self.engine = create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False})
        # the original's Flyway migration, run at start as Flyway does
        with closing(sqlite3.connect(path)) as db:
            db.executescript((Path(__file__).parent / "schema.sql").read_text())

    @contextmanager
    def tx(self):
        """@Transactional: one transaction, committed when the block ends without an error."""
        with self.engine.begin() as c:
            yield c

    def run(self, fn: Callable, *args):
        with self.tx() as c:
            return fn(c, *args)

    # ---- users (UserMapper, UserReadService) ----

    def user_by(self, column: str, value: str | None) -> User | None:
        with self.engine.connect() as c:
            return user_by(c, column, value)


def user_by(c: Connection, column: str, value: str | None) -> User | None:
    """UserMapper.findById / findByUsername / findByEmail; None for a null value."""
    if value is None:
        return None
    r = c.execute(select(users.c.id, users.c.username, users.c.email, users.c.password, users.c.bio, users.c.image).where(users.c[column] == value)).first()
    return User(*r) if r else None


def insert_user(c: Connection, u: User) -> None:
    c.execute(insert(users).values(id=u.id, username=u.username, email=u.email, password=u.password, bio=u.bio, image=u.image))


def update_user(c: Connection, u: User) -> None:
    """UserMapper.update: `<set>` keeps a column only when its value is not the empty string."""
    values = {k: v for k, v in (("username", u.username), ("email", u.email), ("password", u.password), ("bio", u.bio), ("image", u.image)) if v != ""}
    if not values:
        raise EmptyForeach("<set>")  # `update users where id = ?`: a syntax error in the original too
    c.execute(update(users).where(users.c.id == u.id).values(**values))


def new_user(email: str, username: str, password_hash: str) -> User:
    return User(str(uuid.uuid4()), username, email, password_hash, "", DEFAULT_IMAGE)


def find_relation(c: Connection, user_id: str, target_id: str) -> bool:
    return c.execute(select(follows.c.user_id).where(follows.c.user_id == user_id, follows.c.follow_id == target_id)).first() is not None


def save_relation(c: Connection, user_id: str, target_id: str) -> None:
    """MyBatisUserRepository.saveRelation: insert only when there is none."""
    if not find_relation(c, user_id, target_id):
        c.execute(insert(follows).values(user_id=user_id, follow_id=target_id))


def delete_relation(c: Connection, user_id: str, target_id: str) -> None:
    c.execute(delete(follows).where(follows.c.user_id == user_id, follows.c.follow_id == target_id))


def is_following(c: Connection, user_id: str, other: str) -> bool:
    return c.execute(text("select count(1) c from follows where user_id = :u and follow_id = :f"), {"u": user_id, "f": other}).scalar() != 0


def find_profile(c: Connection, username: str, current: User | None) -> Profile | None:
    """ProfileQueryService.findByUsername."""
    r = c.execute(text("select id, username, email, password, bio, image from users where username = :u"), {"u": username}).first()
    if r is None:
        return None
    p = Profile(r.id, r.username, r.bio, r.image)
    if current is not None:
        p.following = is_following(c, current.id, r.id)
    return p


# ---- articles (ArticleMapper, ArticleReadService, ArticleFavoritesReadService) ----


@dataclass
class ArticleRow:
    """The write side's Article: what update, delete and favorite need."""

    id: str
    user_id: str | None
    slug: str | None
    title: str | None
    description: str | None
    body: str | None


def article_by_slug(c: Connection, slug: str) -> ArticleRow | None:
    r = c.execute(select(articles.c.id, articles.c.user_id, articles.c.slug, articles.c.title, articles.c.description, articles.c.body).where(articles.c.slug == slug)).first()
    return ArticleRow(*r) if r else None


def create_article(c: Connection, title: str, description: str, body: str, tag_list: list[str | None], user_id: str) -> str:
    """ArticleCommandService.createArticle + MyBatisArticleRepository.createNew: the tags first, in HashSet order, then
    the article, in the caller's transaction. A null tag fails on `tags.name NOT NULL` and rolls everything back."""
    article_id = str(uuid.uuid4())
    now = now_ms()
    for name in hash_set_order(tag_list):
        found = c.execute(select(tags.c.id).where(tags.c.name == name)).first()
        tag_id = found.id if found else str(uuid.uuid4())
        if not found:
            c.execute(insert(tags).values(id=tag_id, name=name))
        c.execute(insert(article_tags).values(article_id=article_id, tag_id=tag_id))
    c.execute(insert(articles).values(
        id=article_id, slug=to_slug(title), title=title, description=description, body=body, user_id=user_id,
        created_at=now, updated_at=now,
    ))
    return article_id


def update_article(c: Connection, a: ArticleRow, title: str | None, description: str | None, body: str | None) -> None:
    """Article.update + ArticleMapper.update: empty or null values are ignored, and updated_at is never written."""
    if not is_empty(title):
        a.title, a.slug = title, to_slug(title)
    if not is_empty(description):
        a.description = description
    if not is_empty(body):
        a.body = body
    c.execute(update(articles).where(articles.c.id == a.id).values(title=a.title, slug=a.slug, description=a.description, body=a.body))


def delete_article(c: Connection, article_id: str) -> None:
    c.execute(delete(articles).where(articles.c.id == article_id))


def save_favorite(c: Connection, article_id: str, user_id: str) -> None:
    found = c.execute(select(article_favorites.c.article_id).where(article_favorites.c.article_id == article_id, article_favorites.c.user_id == user_id)).first()
    if found is None:
        c.execute(insert(article_favorites).values(article_id=article_id, user_id=user_id))


def delete_favorite(c: Connection, article_id: str, user_id: str) -> None:
    c.execute(delete(article_favorites).where(article_favorites.c.article_id == article_id, article_favorites.c.user_id == user_id))


def _fill_one(c: Connection, list_: list[ArticleData], user: User | None) -> ArticleData | None:
    """ArticleQueryService.fillExtraInfo for one article: without a user, favorited and favoritesCount stay at their
    defaults (false and 0), whatever the real count is."""
    if not list_:
        return None
    a = list_[0]
    if user is None:
        return a
    a.favorited = c.execute(text("select count(1) c from article_favorites where user_id = :u and article_id = :a"), {"u": user.id, "a": a.id}).scalar() != 0
    a.favorites_count = c.execute(text("select count(1) c from article_favorites where article_id = :a"), {"a": a.id}).scalar()
    if a.author.id is not None:
        a.author.following = is_following(c, user.id, a.author.id)
    return a


def find_article_by_id(c: Connection, article_id: str, user: User | None) -> ArticleData | None:
    return _fill_one(c, group_articles(c.execute(text(SELECT_ARTICLE_DATA + " where A.id = :id"), {"id": article_id})), user)


def find_article_by_slug(c: Connection, slug: str, user: User | None) -> ArticleData | None:
    return _fill_one(c, group_articles(c.execute(text(SELECT_ARTICLE_DATA + " where A.slug = :slug"), {"slug": slug})), user)


def _fill_many(c: Connection, list_: list[ArticleData], user: User | None) -> None:
    """fillExtraInfo over a list: favourite counts for everyone, favorited and following for a signed-in reader."""
    ids = [a.id for a in list_]
    counts = dict(c.execute(_expanding("""select A.id id, count(AF.user_id) as favoriteCount from articles A
           left join article_favorites AF on A.id = AF.article_id where id in :ids group by A.id""", "ids"), in_list("ids", ids)).all())
    for a in list_:
        a.favorites_count = counts.get(a.id, 0)
    if user is None:
        return
    favorited = set(c.execute(_expanding("""select A.id id from articles A left join article_favorites AF on A.id = AF.article_id
           where id in :ids and AF.user_id = :u""", "ids"), {**in_list("ids", ids), "u": user.id}).scalars())
    following = set(c.execute(_expanding("select F.follow_id f from follows F where F.follow_id in :ids and F.user_id = :u", "ids"),
                              {**in_list("ids", [a.author.id for a in list_]), "u": user.id}).scalars())
    for a in list_:
        if a.id in favorited:
            a.favorited = True
        if a.author.id is not None and a.author.id in following:
            a.author.following = True


def find_recent_articles(c: Connection, tag, author, favorited_by, page: tuple[int, int], user: User | None):
    """ArticleQueryService.findRecentArticles: queryArticles (ids, newest first) and countArticle with MyBatis'
    `<where>`, which drops the leading AND of the first condition present; then findArticles over the ids."""
    where, params = [], {}
    if tag is not None:
        where.append("T.name = :tag")
        params["tag"] = tag
    if author is not None:
        where.append("AND AU.username = :author")
        params["author"] = author
    if favorited_by is not None:
        where.append("AND AFU.username = :fav")
        params["fav"] = favorited_by
    clause = (" where " + " ".join(where).removeprefix("AND ")) if where else ""
    ids = [r[0] for r in c.execute(text(
        "select DISTINCT(A.id) articleId, A.created_at from articles A" + ARTICLE_JOINS + clause
        + " order by A.created_at desc limit :offset, :limit"), {**params, "offset": page[0], "limit": page[1]})]
    count = c.execute(text("select count(DISTINCT A.id) c from articles A" + ARTICLE_JOINS + clause), params).scalar()
    if not ids:
        return [], count
    list_ = group_articles(c.execute(_expanding(SELECT_ARTICLE_DATA + " where A.id in :ids order by A.created_at desc", "ids"), in_list("ids", ids)))
    _fill_many(c, list_, user)
    return list_, count


def find_user_feed(c: Connection, user: User, page: tuple[int, int]):
    """ArticleQueryService.findUserFeed: findArticlesOfAuthors has no `order by` and its limit counts joined rows."""
    followed = list(c.execute(text("select F.follow_id f from follows F where F.user_id = :u"), {"u": user.id}).scalars())
    if not followed:
        return [], 0
    rows = c.execute(_expanding(SELECT_ARTICLE_DATA + " where A.user_id in :authors limit :offset, :limit", "authors"),
                     {**in_list("authors", followed), "offset": page[0], "limit": page[1]})
    list_ = group_articles(rows)
    _fill_many(c, list_, user)
    count = c.execute(_expanding("select count(1) c from articles A where A.user_id in :authors", "authors"), in_list("authors", followed)).scalar()
    return list_, count


def all_tags(c: Connection) -> list[str]:
    return list(c.execute(text("select name from tags")).scalars())


# ---- comments (CommentMapper, CommentReadService) ----


def create_comment(c: Connection, body: str, user_id: str, article_id: str) -> str:
    comment_id = str(uuid.uuid4())
    now = now_ms()
    c.execute(insert(comments).values(id=comment_id, body=body, user_id=user_id, article_id=article_id, created_at=now, updated_at=now))
    return comment_id


def find_comment(c: Connection, article_id: str, comment_id: str):
    return c.execute(select(comments.c.id, comments.c.user_id).where(comments.c.id == comment_id, comments.c.article_id == article_id)).first()


def delete_comment(c: Connection, comment_id: str) -> None:
    c.execute(delete(comments).where(comments.c.id == comment_id))


def _comment(r) -> CommentData:
    return CommentData(r.commentId, r.commentBody, r.commentCreatedAt, Profile(r.userId, r.userUsername, r.userBio, r.userImage))


def find_comment_by_id(c: Connection, comment_id: str, user: User) -> CommentData | None:
    r = c.execute(text(SELECT_COMMENT_DATA + " where C.id = :id"), {"id": comment_id}).first()
    if r is None:
        return None
    cd = _comment(r)
    if cd.author.id is not None:
        cd.author.following = is_following(c, user.id, cd.author.id)
    return cd


def find_comments_by_article(c: Connection, article_id: str, user: User | None) -> list[CommentData]:
    """CommentQueryService.findByArticleId: no `order by`; following from one `in` query for a signed-in reader."""
    list_ = [_comment(r) for r in c.execute(text(SELECT_COMMENT_DATA + " where C.article_id = :a"), {"a": article_id})]
    if list_ and user is not None:
        following = set(c.execute(_expanding("select F.follow_id f from follows F where F.follow_id in :ids and F.user_id = :u", "ids"),
                                  {**in_list("ids", [x.author.id for x in list_]), "u": user.id}).scalars())
        for x in list_:
            if x.author.id is not None and x.author.id in following:
                x.author.following = True
    return list_
