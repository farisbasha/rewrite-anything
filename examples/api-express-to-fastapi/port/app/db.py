"""The database: SQLAlchemy 2 models of the schema Sequelize's `sync()` creates, and the statements the original sends.

Two kinds of statements, chosen by what the answer depends on:
- Writes and fixed lookups by id go through SQLAlchemy Core (`insert`, `update`, `delete`, `select` on the models):
  their SQL text does not show in any answer.
- Statements whose text shows in an answer are sent as Sequelize writes them: a `where` with a request value (Sequelize
  inlines it as a literal, so `"email" = 5` fails in Postgres with a message the original answers as 500), LIMIT and
  OFFSET literals (`LIMIT NaN`), and the joins whose row order (no ORDER BY) and counts (one per joined tag) the
  answers carry. `sql()` sends them through `exec_driver_sql`.
"""

from __future__ import annotations

import os
import threading
import time
from datetime import datetime, timedelta, timezone

from sqlalchemy import (
    URL,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
    exc,
    func,
    select,
    text,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from .js import UNDEFINED, JSError, inspect, is_number, js_string, number_string


class Base(DeclarativeBase):
    pass


def _ts():
    return mapped_column(DateTime(timezone=True), nullable=False)


def _fk(target: str, on_delete: str):
    return ForeignKey(target, onupdate="CASCADE", ondelete=on_delete)


class User(Base):
    __tablename__ = "Users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str | None] = mapped_column(String(255))
    username: Mapped[str | None] = mapped_column(String(255))
    bio: Mapped[str | None] = mapped_column(Text)
    image: Mapped[str | None] = mapped_column(Text)
    password: Mapped[str | None] = mapped_column(String(255))
    createdAt: Mapped[datetime] = _ts()
    updatedAt: Mapped[datetime] = _ts()


class Article(Base):
    __tablename__ = "Articles"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str | None] = mapped_column(String(255))
    title: Mapped[str | None] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text)
    body: Mapped[str | None] = mapped_column(Text)
    createdAt: Mapped[datetime] = _ts()
    updatedAt: Mapped[datetime] = _ts()
    userId: Mapped[int | None] = mapped_column(Integer, _fk("Users.id", "SET NULL"))


class Comment(Base):
    __tablename__ = "Comments"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    body: Mapped[str | None] = mapped_column(Text)
    createdAt: Mapped[datetime] = _ts()
    updatedAt: Mapped[datetime] = _ts()
    articleId: Mapped[int | None] = mapped_column(Integer, _fk("Articles.id", "CASCADE"))
    userId: Mapped[int | None] = mapped_column(Integer, _fk("Users.id", "SET NULL"))


class Tag(Base):
    __tablename__ = "Tags"
    name: Mapped[str] = mapped_column(String(255), primary_key=True)


class TagList(Base):
    __tablename__ = "TagList"
    articleId: Mapped[int] = mapped_column(Integer, _fk("Articles.id", "CASCADE"), primary_key=True)
    tagName: Mapped[str] = mapped_column(String(255), _fk("Tags.name", "CASCADE"), primary_key=True)


class Favorite(Base):
    __tablename__ = "Favorites"
    articleId: Mapped[int] = mapped_column(Integer, _fk("Articles.id", "CASCADE"), primary_key=True)
    userId: Mapped[int] = mapped_column(Integer, _fk("Users.id", "CASCADE"), primary_key=True)


class Follower(Base):
    __tablename__ = "Followers"
    userId: Mapped[int] = mapped_column(Integer, _fk("Users.id", "CASCADE"), primary_key=True)
    followerId: Mapped[int] = mapped_column(Integer, _fk("Users.id", "CASCADE"), primary_key=True)


# The original's environment (config/config.js, development): DEV_DB_*; its host setting has no port.
engine = create_engine(
    URL.create(
        "postgresql+psycopg",
        username=os.environ.get("DEV_DB_USERNAME", "postgres"),
        password=os.environ.get("DEV_DB_PASSWORD") or None,
        host=os.environ.get("DEV_DB_HOSTNAME", "localhost"),
        port=5432,
        database=os.environ.get("DEV_DB_NAME", "postgres"),
    ),
    isolation_level="AUTOCOMMIT",  # Sequelize runs no transaction here: a failed tag loop keeps the article
    pool_size=5,  # Sequelize's default pool
    pool_pre_ping=True,
)


def create_schema() -> None:
    """Wait for Postgres, then create the tables when they are missing (the original's `sync()` at start)."""
    for i in range(61):
        try:
            Base.metadata.create_all(engine, checkfirst=True)
            return
        except exc.OperationalError:
            if i == 60:
                raise
            time.sleep(1)


def error_message(e: Exception) -> str:
    """The text the original's error handler writes for a database error: node-pg's `error.message`, which is the
    server's primary message (SQLAlchemy's own text adds the statement and a link)."""
    orig = getattr(e, "orig", None)
    diag = getattr(orig, "diag", None)
    if diag is not None and diag.message_primary:
        return diag.message_primary
    return str(orig or e)


def sql(conn, statement: str):
    """Send a statement whose text is built here (Sequelize's literals) as it is; `%` is doubled for the driver's
    placeholder parser."""
    return conn.exec_driver_sql(statement.replace("%", "%%"))


# ---- Sequelize's rendering of request values


def literal(v) -> str:
    """SqlString.escape for postgres: strings quoted with `'` doubled and NUL written as `\\0`, numbers as JS prints
    them, booleans as true/false."""
    if v is None or v is UNDEFINED:
        return "NULL"
    if isinstance(v, bool):
        return "true" if v else "false"
    if is_number(v):
        return number_string(v)
    if isinstance(v, str):
        return "'" + v.replace("'", "''").replace("\x00", "\\0") + "'"
    return "NULL"


def where_eq(column: str, v) -> str:
    """`where: { column: value }`."""
    if v is UNDEFINED:
        name = column[column.rfind(".") + 1 :]
        raise JSError(f'WHERE parameter {name} has invalid "undefined" value')
    if v is None:
        return f"{column} IS NULL"
    if isinstance(v, list):
        if not v:
            return f"{column} IN (NULL)"
        return f"{column} IN ({', '.join(literal(e) for e in v)})"
    if isinstance(v, dict):
        raise JSError(f"Invalid value {inspect(v)}")
    return f"{column} = {literal(v)}"


def pg_text(v):
    """node-pg's prepareValue for a bind parameter: numbers and booleans become their JS text."""
    if v is None or v is UNDEFINED:
        return None
    if isinstance(v, str):
        return v
    return js_string(v)


def string_violation(fields: list[str], vals: dict) -> None:
    """Sequelize's check on STRING and TEXT attributes before an insert or update."""
    msgs = [f"string violation: {f} cannot be an array or an object" for f in fields if isinstance(vals.get(f), (list, dict))]
    if msgs:
        raise JSError(",\n".join(msgs))


_clock = threading.Lock()
_last = datetime.min.replace(tzinfo=timezone.utc)


def now_millis() -> datetime:
    """A JS Date (millisecond precision) that never repeats. The original writes rows at least a few milliseconds apart;
    a faster port can write two in one millisecond, and two equal `createdAt` sort either way under
    `ORDER BY "createdAt" DESC`, so a repeat moves on by one millisecond."""
    global _last
    with _clock:
        t = datetime.now(timezone.utc)
        t = t.replace(microsecond=t.microsecond // 1000 * 1000)
        if t <= _last:
            t = _last + timedelta(milliseconds=1)
        _last = t
        return t


# ---- reads the answers depend on

USER_COLS = '"id", "email", "username", "bio", "image", "password", "createdAt", "updatedAt"'
USER_COLS_NO_EMAIL = '"id", "username", "bio", "image", "password", "createdAt", "updatedAt"'


def find_user(conn, column: str, value, with_email: bool) -> dict | None:
    """`User.findOne({ where: { [column]: value } })`, with or without the email attribute."""
    cond = where_eq(f'"User"."{column}"', value)
    cols = USER_COLS if with_email else USER_COLS_NO_EMAIL
    row = sql(conn, f'SELECT {cols} FROM "Users" AS "User" WHERE {cond} LIMIT 1;').mappings().first()
    return dict(row) if row else None


ARTICLE_COLS = (
    '"Article"."id", "Article"."slug", "Article"."title", "Article"."description", "Article"."body", '
    '"Article"."createdAt", "Article"."updatedAt", "Article"."userId"'
)
TAG_AND_AUTHOR_JOIN = (
    ' LEFT OUTER JOIN ( "TagList" AS "tagList->TagList" INNER JOIN "Tags" AS "tagList" ON "tagList"."name" = '
    '"tagList->TagList"."tagName") ON "Article"."id" = "tagList->TagList"."articleId" LEFT OUTER JOIN "Users" AS '
    '"author" ON "Article"."userId" = "author"."id"'
)
OUTER_COLS = (
    '"Article".*, "tagList"."name" AS "tagList.name", "author"."id" AS "author.id", "author"."username" AS '
    '"author.username", "author"."bio" AS "author.bio", "author"."image" AS "author.image"'
)


def group_articles(rows) -> list[dict]:
    """Merge the joined rows by article id, first appearance first, as Sequelize does."""
    out: list[dict] = []
    by_id: dict[int, dict] = {}
    for r in rows:
        a = by_id.get(r["id"])
        if a is None:
            a = {k: r[k] for k in ("id", "slug", "title", "description", "body", "createdAt", "updatedAt", "userId")}
            a["author"] = (
                {"id": r["author.id"], "username": r["author.username"], "bio": r["author.bio"], "image": r["author.image"]}
                if r["author.id"] is not None
                else None
            )
            a["joinTags"] = []
            by_id[r["id"]] = a
            out.append(a)
        if r["tagList.name"] is not None:
            a["joinTags"].append(r["tagList.name"])
    return out


def article_by_slug(conn, slug: str) -> dict | None:
    """`Article.findOne({ where: { slug }, include: [tagList, author] })`."""
    rows = sql(
        conn,
        f'SELECT {OUTER_COLS} FROM (SELECT {ARTICLE_COLS} FROM "Articles" AS "Article" WHERE "Article"."slug" = '
        f'{literal(slug)} LIMIT 1) AS "Article"{TAG_AND_AUTHOR_JOIN};',
    ).mappings()
    found = group_articles(rows)
    return found[0] if found else None


def plain_article_id(conn, slug: str) -> int | None:
    """`Article.findOne({ where: { slug } })` without includes."""
    return sql(conn, f'SELECT "id" FROM "Articles" AS "Article" WHERE "Article"."slug" = {literal(slug)} LIMIT 1;').scalar()


def list_query(conn, inner_from: str, outer_join: str, limit: float, offset: float) -> list[dict]:
    """`Article.findAndCountAll` (or `user.getFavorites`) with Sequelize's subquery: the filter and the LIMIT/OFFSET
    literals go in the inner query."""
    rows = sql(
        conn,
        f'SELECT {OUTER_COLS} FROM (SELECT {ARTICLE_COLS} FROM {inner_from} ORDER BY "Article"."createdAt" DESC LIMIT '
        f'{number_string(limit)} OFFSET {number_string(offset)}) AS "Article"{outer_join} ORDER BY "Article"."createdAt" DESC;',
    ).mappings()
    return group_articles(rows)


def count(conn, statement: str) -> int:
    return sql(conn, statement).scalar()


def article_tags(conn, article_id: int) -> list[str]:
    """`article.getTagList()`: no ORDER BY, the order Postgres returns."""
    return list(
        sql(
            conn,
            f'SELECT "Tag"."name" FROM "Tags" AS "Tag" INNER JOIN "TagList" AS "TagList" ON "Tag"."name" = '
            f'"TagList"."tagName" AND "TagList"."articleId" = {int(article_id)};',
        ).scalars()
    )


def comments_of(conn, article_id: int):
    """`article.getComments({ include: author })`: no ORDER BY."""
    return sql(
        conn,
        'SELECT "Comment"."id", "Comment"."body", "Comment"."createdAt", "Comment"."updatedAt", "Comment"."userId", '
        '"author"."id" AS "author_id", "author"."username" AS "author_username", "author"."bio" AS "author_bio", '
        '"author"."image" AS "author_image" FROM "Comments" AS "Comment" LEFT OUTER JOIN "Users" AS "author" ON '
        f'"Comment"."userId" = "author"."id" WHERE "Comment"."articleId" = {int(article_id)};',
    ).mappings()


def all_tags(conn) -> list[str]:
    """`Tag.findAll()`: no ORDER BY."""
    return list(sql(conn, 'SELECT "name" FROM "Tags" AS "Tag";').scalars())


def exists(conn, model, **where) -> bool:
    q = select(func.count()).select_from(model)
    for k, v in where.items():
        q = q.where(getattr(model, k) == v)
    return conn.execute(q).scalar() > 0


__all__ = ["text"]
