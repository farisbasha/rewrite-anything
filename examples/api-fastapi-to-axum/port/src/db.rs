//! The original's tables (its one Alembic migration, fdf8821871d7) and its statements: the aiosql files of
//! `app/db/queries/sql/` with aiosql's `$n` numbering, and the article filter PyPika builds in
//! `app/db/repositories/articles.py`. Lists without `ORDER BY` keep the statement text, because PostgreSQL's plan
//! for it decides the row order. Parameters are bound with the types asyncpg would infer (`integer` for ids).

use chrono::{DateTime, Utc};
use serde_json::{json, Value};
use sqlx_core::connection::Connection;
use sqlx_core::query::query;
use sqlx_core::row::Row;
use sqlx_postgres::{PgConnection, PgRow};

pub type DbResult<T> = Result<T, sqlx_core::error::Error>;

/// `alembic upgrade head` on an empty schema, as SQLAlchemy 1.4 writes the DDL for PostgreSQL.
pub const SCHEMA: &str = r#"
CREATE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS
$$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';
CREATE TABLE users (
    id SERIAL NOT NULL,
    username TEXT NOT NULL,
    email TEXT NOT NULL,
    salt TEXT NOT NULL,
    hashed_password TEXT,
    bio TEXT DEFAULT '' NOT NULL,
    image TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id)
);
CREATE UNIQUE INDEX ix_users_username ON users (username);
CREATE UNIQUE INDEX ix_users_email ON users (email);
CREATE TRIGGER update_user_modtime
    BEFORE UPDATE
    ON users
    FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();
CREATE TABLE followers_to_followings (
    follower_id INTEGER NOT NULL,
    following_id INTEGER NOT NULL,
    FOREIGN KEY(follower_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY(following_id) REFERENCES users (id) ON DELETE CASCADE
);
ALTER TABLE followers_to_followings ADD CONSTRAINT pk_followers_to_followings PRIMARY KEY (follower_id, following_id);
CREATE TABLE articles (
    id SERIAL NOT NULL,
    slug TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    body TEXT NOT NULL,
    author_id INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(author_id) REFERENCES users (id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX ix_articles_slug ON articles (slug);
CREATE TRIGGER update_article_modtime
    BEFORE UPDATE
    ON articles
    FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();
CREATE TABLE tags (
    tag TEXT NOT NULL,
    PRIMARY KEY (tag)
);
CREATE TABLE articles_to_tags (
    article_id INTEGER NOT NULL,
    tag TEXT NOT NULL,
    FOREIGN KEY(article_id) REFERENCES articles (id) ON DELETE CASCADE,
    FOREIGN KEY(tag) REFERENCES tags (tag) ON DELETE CASCADE
);
ALTER TABLE articles_to_tags ADD CONSTRAINT pk_articles_to_tags PRIMARY KEY (article_id, tag);
CREATE TABLE favorites (
    user_id INTEGER NOT NULL,
    article_id INTEGER NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY(article_id) REFERENCES articles (id) ON DELETE CASCADE
);
ALTER TABLE favorites ADD CONSTRAINT pk_favorites PRIMARY KEY (user_id, article_id);
CREATE TABLE commentaries (
    id SERIAL NOT NULL,
    body TEXT NOT NULL,
    author_id INTEGER NOT NULL,
    article_id INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY(author_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY(article_id) REFERENCES articles (id) ON DELETE CASCADE
);
CREATE TRIGGER update_comment_modtime
    BEFORE UPDATE
    ON commentaries
    FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();
"#;

/// `convert_datetime_to_realworld`: `isoformat()` of the UTC value (no fraction when it is zero) with `Z`.
pub fn iso(d: &DateTime<Utc>) -> String {
    let us = d.timestamp_subsec_micros();
    let frac = if us == 0 { String::new() } else { format!(".{us:06}") };
    format!("{}{frac}Z", d.format("%Y-%m-%dT%H:%M:%S"))
}

#[derive(Clone, Debug)]
pub struct User {
    pub id: i32,
    pub username: String,
    pub email: String,
    pub salt: String,
    pub hashed_password: Option<String>,
    pub bio: String,
    pub image: Option<String>,
}

fn user_of(r: &PgRow) -> DbResult<User> {
    Ok(User {
        id: r.try_get("id")?,
        username: r.try_get("username")?,
        email: r.try_get("email")?,
        salt: r.try_get("salt")?,
        hashed_password: r.try_get("hashed_password")?,
        bio: r.try_get("bio")?,
        image: r.try_get("image")?,
    })
}

const USER_COLS: &str = "SELECT id,\n       username,\n       email,\n       salt,\n       hashed_password,\n       bio,\n       image,\n       created_at,\n       updated_at\nFROM users\n";

/// `get-user-by-email^`
pub async fn user_by_email(c: &mut PgConnection, email: &str) -> DbResult<Option<User>> {
    let sql = format!("{USER_COLS}WHERE email = $1\nLIMIT 1;");
    match query(&sql).bind(email).fetch_optional(&mut *c).await? {
        Some(r) => Ok(Some(user_of(&r)?)),
        None => Ok(None),
    }
}

/// `get-user-by-username^`
pub async fn user_by_username(c: &mut PgConnection, username: &str) -> DbResult<Option<User>> {
    let sql = format!("{USER_COLS}WHERE username = $1\nLIMIT 1;");
    match query(&sql).bind(username).fetch_optional(&mut *c).await? {
        Some(r) => Ok(Some(user_of(&r)?)),
        None => Ok(None),
    }
}

/// `create-new-user<!` in its own transaction.
pub async fn create_user(c: &mut PgConnection, username: &str, email: &str, salt: &str, hashed: &str) -> DbResult<()> {
    let mut tx = c.begin().await?;
    query("INSERT INTO users (username, email, salt, hashed_password)\nVALUES ($1, $2, $3, $4)\nRETURNING\n    id, created_at, updated_at;")
        .bind(username)
        .bind(email)
        .bind(salt)
        .bind(hashed)
        .fetch_optional(&mut *tx)
        .await?;
    tx.commit().await
}

/// `update-user-by-username<!` in its own transaction.
#[allow(clippy::too_many_arguments)]
pub async fn update_user(c: &mut PgConnection, username: &str, u: &User) -> DbResult<()> {
    let mut tx = c.begin().await?;
    query("UPDATE\n    users\nSET username        = $1,\n    email           = $2,\n    salt            = $3,\n    hashed_password = $4,\n    bio             = $5,\n    image           = $6\nWHERE username = $7\nRETURNING\n    updated_at;")
        .bind(&u.username)
        .bind(&u.email)
        .bind(&u.salt)
        .bind(&u.hashed_password)
        .bind(&u.bio)
        .bind(&u.image)
        .bind(username)
        .fetch_optional(&mut *tx)
        .await?;
    tx.commit().await
}

#[derive(Clone, Debug)]
pub struct Profile {
    pub username: String,
    pub bio: String,
    pub image: Option<String>,
    pub following: bool,
}

impl Profile {
    pub fn json(&self) -> Value {
        json!({"username": self.username, "bio": self.bio, "image": self.image, "following": self.following})
    }
}

/// `is-user-following-for-another^`; `None` when the follower row is gone (the original fails on `None[...]`).
pub async fn is_following(c: &mut PgConnection, follower: &str, following: &str) -> DbResult<Option<bool>> {
    let r = query("SELECT CASE\n           WHEN following_id IS NULL THEN\n               FALSE\n           ELSE\n               TRUE\n           END AS is_following\nFROM users u\n         LEFT OUTER JOIN followers_to_followings f ON u.id = f.follower_id\n    AND f.following_id = (\n        SELECT id\n        FROM users\n        WHERE username = $1)\nWHERE u.username = $2\nLIMIT 1;")
        .bind(following)
        .bind(follower)
        .fetch_optional(&mut *c)
        .await?;
    match r {
        Some(r) => Ok(Some(r.try_get("is_following")?)),
        None => Ok(None),
    }
}

/// An error of the original that is not an HTTP answer: an unhandled exception (500).
#[derive(Debug)]
pub enum Fail {
    Db(sqlx_core::error::Error),
    Bug,
}

impl From<sqlx_core::error::Error> for Fail {
    fn from(e: sqlx_core::error::Error) -> Self {
        Fail::Db(e)
    }
}

/// `ProfilesRepository.get_profile_by_username`: `Ok(None)` is `EntityDoesNotExist`.
pub async fn profile(c: &mut PgConnection, username: &str, requested: Option<&User>) -> Result<Option<Profile>, Fail> {
    let Some(u) = user_by_username(c, username).await? else { return Ok(None) };
    let mut p = Profile { username: u.username.clone(), bio: u.bio.clone(), image: u.image.clone(), following: false };
    if let Some(r) = requested {
        p.following = is_following(c, &r.username, &u.username).await?.ok_or(Fail::Bug)?;
    }
    Ok(Some(p))
}

/// `subscribe-user-to-another!` in its own transaction.
pub async fn follow(c: &mut PgConnection, follower: &str, following: &str) -> DbResult<()> {
    let mut tx = c.begin().await?;
    query("INSERT INTO followers_to_followings (follower_id, following_id)\nVALUES ((\n            SELECT id\n            FROM users\n            WHERE username = $1), (\n            SELECT id\n            FROM users\n            WHERE username = $2));")
        .bind(follower)
        .bind(following)
        .execute(&mut *tx)
        .await?;
    tx.commit().await
}

/// `unsubscribe-user-from-another!` in its own transaction.
pub async fn unfollow(c: &mut PgConnection, follower: &str, following: &str) -> DbResult<()> {
    let mut tx = c.begin().await?;
    query("DELETE\nFROM followers_to_followings\nWHERE follower_id = (\n    SELECT id\n    FROM users\n    WHERE username = $1)\n  AND following_id = (\n    SELECT id\n    FROM users\n    WHERE username = $2);")
        .bind(follower)
        .bind(following)
        .execute(&mut *tx)
        .await?;
    tx.commit().await
}

#[derive(Clone, Debug)]
pub struct Article {
    pub id: i32,
    pub slug: String,
    pub title: String,
    pub description: String,
    pub body: String,
    pub tags: Vec<String>,
    pub author: Profile,
    pub favorited: bool,
    pub favorites_count: i64,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl Article {
    /// `ArticleForResponse`: the mixins' fields first (`createdAt`, `updatedAt`, `id`), then the article's own.
    pub fn json(&self) -> Value {
        json!({
            "createdAt": iso(&self.created_at),
            "updatedAt": iso(&self.updated_at),
            "id": self.id,
            "slug": self.slug,
            "title": self.title,
            "description": self.description,
            "body": self.body,
            "tagList": self.tags,
            "author": self.author.json(),
            "favorited": self.favorited,
            "favoritesCount": self.favorites_count,
        })
    }
}

/// An article row before `_get_article_from_db_record` reads the rest.
pub struct ArticleRow {
    pub id: i32,
    pub slug: String,
    pub title: String,
    pub description: String,
    pub body: String,
    pub author_username: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

fn article_row(r: &PgRow) -> DbResult<ArticleRow> {
    Ok(ArticleRow {
        id: r.try_get("id")?,
        slug: r.try_get("slug")?,
        title: r.try_get("title")?,
        description: r.try_get("description")?,
        body: r.try_get("body")?,
        author_username: r.try_get("author_username")?,
        created_at: r.try_get("created_at")?,
        updated_at: r.try_get("updated_at")?,
    })
}

/// `_get_article_from_db_record`: the author's profile, the tags, the favorites count, then (signed in) favorited.
pub async fn article_from_row(c: &mut PgConnection, row: ArticleRow, requested: Option<&User>) -> Result<Article, Fail> {
    let author_name = row.author_username.clone().ok_or(Fail::Bug)?;
    let author = profile(c, &author_name, requested).await?.ok_or(Fail::Bug)?;
    let tags = tags_for_article(c, &row.slug).await?;
    let favorites_count = favorites_count(c, &row.slug).await?;
    let favorited = match requested {
        Some(u) => is_favorited(c, &u.username, &row.slug).await?,
        None => false,
    };
    Ok(Article {
        id: row.id,
        slug: row.slug,
        title: row.title,
        description: row.description,
        body: row.body,
        tags,
        author,
        favorited,
        favorites_count,
        created_at: row.created_at,
        updated_at: row.updated_at,
    })
}

/// `get-tags-for-article-by-slug`
pub async fn tags_for_article(c: &mut PgConnection, slug: &str) -> DbResult<Vec<String>> {
    let rows = query("SELECT t.tag\nFROM tags t\n         INNER JOIN articles_to_tags att ON\n        t.tag = att.tag\n        AND\n        att.article_id = (SELECT id FROM articles WHERE slug = $1);")
        .bind(slug)
        .fetch_all(&mut *c)
        .await?;
    rows.iter().map(|r| r.try_get::<String, _>("tag")).collect()
}

/// `get-favorites-count-for-article^`
pub async fn favorites_count(c: &mut PgConnection, slug: &str) -> DbResult<i64> {
    let r = query("SELECT count(*) as favorites_count\nFROM favorites\nWHERE article_id = (SELECT id FROM articles WHERE slug = $1);")
        .bind(slug)
        .fetch_one(&mut *c)
        .await?;
    r.try_get("favorites_count")
}

/// `is-article-in-favorites^`
pub async fn is_favorited(c: &mut PgConnection, username: &str, slug: &str) -> DbResult<bool> {
    let r = query("SELECT CASE WHEN count(user_id) > 0 THEN TRUE ELSE FALSE END AS favorited\nFROM favorites\nWHERE user_id = (SELECT id FROM users WHERE username = $1)\n  AND article_id = (SELECT id FROM articles WHERE slug = $2);")
        .bind(username)
        .bind(slug)
        .fetch_one(&mut *c)
        .await?;
    r.try_get("favorited")
}

/// `ArticlesRepository.get_article_by_slug`: `Ok(None)` is `EntityDoesNotExist`.
pub async fn article_by_slug(c: &mut PgConnection, slug: &str, requested: Option<&User>) -> Result<Option<Article>, Fail> {
    let r = query("SELECT id,\n       slug,\n       title,\n       description,\n       body,\n       created_at,\n       updated_at,\n       (SELECT username FROM users WHERE id = author_id) AS author_username\nFROM articles\nWHERE slug = $1\nLIMIT 1;")
        .bind(slug)
        .fetch_optional(&mut *c)
        .await?;
    match r {
        Some(r) => Ok(Some(article_from_row(c, article_row(&r)?, requested).await?)),
        None => Ok(None),
    }
}

/// `create_article`: the article, then (with tags) `create-new-tags*!` and `add-tags-to-article*!`, in one
/// transaction; the row it returns.
pub async fn create_article(c: &mut PgConnection, slug: &str, title: &str, description: &str, body: &str, author: &str, tags: &[String]) -> DbResult<ArticleRow> {
    let mut tx = c.begin().await?;
    let r = query("WITH author_subquery AS (\n    SELECT id, username\n    FROM users\n    WHERE username = $1\n)\nINSERT\nINTO articles (slug, title, description, body, author_id)\nVALUES ($2, $3, $4, $5, (SELECT id FROM author_subquery))\nRETURNING\n    id,\n    slug,\n    title,\n    description,\n    body,\n        (SELECT username FROM author_subquery) as author_username,\n    created_at,\n    updated_at;")
        .bind(author)
        .bind(slug)
        .bind(title)
        .bind(description)
        .bind(body)
        .fetch_one(&mut *tx)
        .await?;
    let row = article_row(&r)?;
    if !tags.is_empty() {
        for t in tags {
            query("INSERT INTO tags (tag)\nVALUES ($1)\nON CONFLICT DO NOTHING;").bind(t).execute(&mut *tx).await?;
        }
        for t in tags {
            query("INSERT INTO articles_to_tags (article_id, tag)\nVALUES ((SELECT id FROM articles WHERE slug = $1),\n        (SELECT tag FROM tags WHERE tag = $2))\nON CONFLICT DO NOTHING;")
                .bind(slug)
                .bind(t)
                .execute(&mut *tx)
                .await?;
        }
    }
    tx.commit().await?;
    Ok(row)
}

/// `update-article<!` in its own transaction: the new `updated_at`.
#[allow(clippy::too_many_arguments)]
pub async fn update_article(c: &mut PgConnection, slug: &str, author: &str, new_slug: &str, title: &str, body: &str, description: &str) -> DbResult<Option<DateTime<Utc>>> {
    let mut tx = c.begin().await?;
    let r = query("UPDATE articles\nSET slug        = $1,\n    title       = $2,\n    body        = $3,\n    description = $4\nWHERE slug = $5\n  AND author_id = (SELECT id FROM users WHERE username = $6)\nRETURNING updated_at;")
        .bind(new_slug)
        .bind(title)
        .bind(body)
        .bind(description)
        .bind(slug)
        .bind(author)
        .fetch_optional(&mut *tx)
        .await?;
    tx.commit().await?;
    match r {
        Some(r) => Ok(Some(r.try_get("updated_at")?)),
        None => Ok(None),
    }
}

/// `delete-article!` in its own transaction.
pub async fn delete_article(c: &mut PgConnection, slug: &str, author: &str) -> DbResult<()> {
    let mut tx = c.begin().await?;
    query("DELETE\nFROM articles\nWHERE slug = $1\n  AND author_id = (SELECT id FROM users WHERE username = $2);")
        .bind(slug)
        .bind(author)
        .execute(&mut *tx)
        .await?;
    tx.commit().await
}

/// `add-article-to-favorites!` (no transaction).
pub async fn add_favorite(c: &mut PgConnection, username: &str, slug: &str) -> DbResult<()> {
    query("INSERT INTO favorites (user_id, article_id)\nVALUES ((SELECT id FROM users WHERE username = $1),\n        (SELECT id FROM articles WHERE slug = $2))\nON CONFLICT DO NOTHING;")
        .bind(username)
        .bind(slug)
        .execute(&mut *c)
        .await?;
    Ok(())
}

/// `remove-article-from-favorites!` (no transaction).
pub async fn remove_favorite(c: &mut PgConnection, username: &str, slug: &str) -> DbResult<()> {
    query("DELETE\nFROM favorites\nWHERE user_id = (SELECT id FROM users WHERE username = $1)\n  AND article_id = (SELECT id FROM articles WHERE slug = $2);")
        .bind(username)
        .bind(slug)
        .execute(&mut *c)
        .await?;
    Ok(())
}

/// The statement `filter_articles` builds with PyPika 0.48: columns are qualified once a join is added; the
/// parameters are numbered in the order the filters are added, then limit and offset.
pub fn filter_sql(tag: bool, author: bool, favorited: bool) -> String {
    let any = tag || author || favorited;
    let col = |c: &str| if any { format!("\"articles\".\"{c}\"") } else { format!("\"{c}\"") };
    let mut sql = format!(
        "SELECT {},{},{},{},{},{},{},(SELECT \"users\".\"username\" FROM \"users\" WHERE \"users\".\"id\"=\"articles\".\"author_id\") \"author_username\" FROM \"articles\"",
        col("id"),
        col("slug"),
        col("title"),
        col("description"),
        col("body"),
        col("created_at"),
        col("updated_at")
    );
    let mut n = 0;
    if tag {
        n += 1;
        sql.push_str(&format!(" JOIN \"articles_to_tags\" ON \"articles\".\"id\"=\"articles_to_tags\".\"article_id\" AND \"articles_to_tags\".\"tag\"=(SELECT \"tag\" FROM \"tags\" WHERE \"tag\"=${n})"));
    }
    if author {
        n += 1;
        sql.push_str(&format!(" JOIN \"users\" ON \"articles\".\"author_id\"=\"users\".\"id\" AND \"users\".\"id\"=(SELECT \"id\" FROM \"users\" WHERE \"username\"=${n})"));
    }
    if favorited {
        n += 1;
        sql.push_str(&format!(" JOIN \"favorites\" ON \"articles\".\"id\"=\"favorites\".\"article_id\" AND \"favorites\".\"user_id\"=(SELECT \"id\" FROM \"users\" WHERE \"username\"=${n})"));
    }
    sql.push_str(&format!(" LIMIT ${} OFFSET ${}", n + 1, n + 2));
    sql
}

pub async fn filter_articles(c: &mut PgConnection, tag: Option<&str>, author: Option<&str>, favorited: Option<&str>, limit: i64, offset: i64) -> DbResult<Vec<ArticleRow>> {
    let sql = filter_sql(tag.is_some(), author.is_some(), favorited.is_some());
    let mut q = query(&sql);
    for v in [tag, author, favorited].into_iter().flatten() {
        q = q.bind(v);
    }
    let rows = q.bind(limit).bind(offset).fetch_all(&mut *c).await?;
    rows.iter().map(article_row).collect()
}

/// `get-articles-for-feed`
pub async fn feed(c: &mut PgConnection, follower: &str, limit: i64, offset: i64) -> DbResult<Vec<ArticleRow>> {
    let rows = query("SELECT a.id,\n       a.slug,\n       a.title,\n       a.description,\n       a.body,\n       a.created_at,\n       a.updated_at,\n       (\n           SELECT username\n           FROM users\n           WHERE id = a.author_id\n       ) AS author_username\nFROM articles a\n         INNER JOIN followers_to_followings f ON\n        f.following_id = a.author_id AND\n        f.follower_id = (SELECT id FROM users WHERE username = $1)\nORDER BY a.created_at\nLIMIT $2\nOFFSET\n$3;")
        .bind(follower)
        .bind(limit)
        .bind(offset)
        .fetch_all(&mut *c)
        .await?;
    rows.iter().map(article_row).collect()
}

#[derive(Clone, Debug)]
pub struct Comment {
    pub id: i32,
    pub body: String,
    pub author: Profile,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl Comment {
    pub fn json(&self) -> Value {
        json!({
            "createdAt": iso(&self.created_at),
            "updatedAt": iso(&self.updated_at),
            "id": self.id,
            "body": self.body,
            "author": self.author.json(),
        })
    }
}

async fn comment_from_row(c: &mut PgConnection, r: &PgRow, requested: Option<&User>) -> Result<Comment, Fail> {
    let author_name: Option<String> = r.try_get("author_username")?;
    let author = profile(c, &author_name.ok_or(Fail::Bug)?, requested).await?.ok_or(Fail::Bug)?;
    Ok(Comment { id: r.try_get("id")?, body: r.try_get("body")?, author, created_at: r.try_get("created_at")?, updated_at: r.try_get("updated_at")? })
}

const COMMENT_COLS: &str = "SELECT c.id,\n       c.body,\n       c.created_at,\n       c.updated_at,\n       (SELECT username FROM users WHERE id = c.author_id) as author_username\nFROM commentaries c\n         INNER JOIN articles a ON c.article_id = a.id AND (a.slug = $1)";

/// `get-comments-for-article-by-slug`
pub async fn comments_for_article(c: &mut PgConnection, slug: &str, requested: Option<&User>) -> Result<Vec<Comment>, Fail> {
    let sql = format!("{COMMENT_COLS};");
    let rows = query(&sql).bind(slug).fetch_all(&mut *c).await?;
    let mut out = Vec::new();
    for r in &rows {
        out.push(comment_from_row(c, r, requested).await?);
    }
    Ok(out)
}

/// `get-comment-by-id-and-slug^`: the id is an `integer` parameter.
pub async fn comment_by_id(c: &mut PgConnection, id: i32, slug: &str, requested: Option<&User>) -> Result<Option<Comment>, Fail> {
    let sql = format!("{COMMENT_COLS}\nWHERE c.id = $2;");
    let r = query(&sql).bind(slug).bind(id).fetch_optional(&mut *c).await?;
    match r {
        Some(r) => Ok(Some(comment_from_row(c, &r, requested).await?)),
        None => Ok(None),
    }
}

/// `create-new-comment<!` (no transaction).
pub async fn create_comment(c: &mut PgConnection, body: &str, slug: &str, author: &User) -> Result<Comment, Fail> {
    let r = query("WITH users_subquery AS (\n        (SELECT id, username FROM users WHERE username = $1)\n)\nINSERT\nINTO commentaries (body, author_id, article_id)\nVALUES ($2,\n        (SELECT id FROM users_subquery),\n        (SELECT id FROM articles WHERE slug = $3))\nRETURNING\n    id,\n    body,\n        (SELECT username FROM users_subquery) AS author_username,\n    created_at,\n    updated_at;")
        .bind(&author.username)
        .bind(body)
        .bind(slug)
        .fetch_one(&mut *c)
        .await?;
    comment_from_row(c, &r, Some(author)).await
}

/// `delete-comment-by-id!` (no transaction).
pub async fn delete_comment(c: &mut PgConnection, id: i32, author: &str) -> DbResult<()> {
    query("DELETE\nFROM commentaries\nWHERE id = $1\n  AND author_id = (SELECT id FROM users WHERE username = $2);").bind(id).bind(author).execute(&mut *c).await?;
    Ok(())
}

/// `get-all-tags`
pub async fn all_tags(c: &mut PgConnection) -> DbResult<Vec<String>> {
    let rows = query("SELECT tag\nFROM tags;").fetch_all(&mut *c).await?;
    rows.iter().map(|r| r.try_get::<String, _>(0)).collect()
}
