//! The endpoints of `app/api/routes/` with FastAPI 0.79's request handling around them: the JSON body parsed before
//! anything else, then the dependencies solved in declaration order (route-level `dependencies=[...]` first,
//! sub-dependencies before a dependency's own path and query parameters). An `HTTPException` ends the request at
//! once; validation errors are collected and answered as 422 after every dependency ran, the body's last. A
//! dependency is cached for the request only when it succeeded, so one that failed validation runs (and reports)
//! again where it is used again.

use crate::db::{self, Fail, User};
use crate::http::{self, Answer};
use crate::pyd::{self, Loc, PErr};
use crate::pyjson::{self, BodyError, PyVal};
use crate::{auth, py, slug};
use axum::http::HeaderMap;
use serde_json::json;
use sqlx_postgres::PgConnection;

/// How a request stops before its endpoint returns.
pub enum Halt {
    Http(u16, &'static str),
    Validation(Vec<PErr>),
    Body(pyjson::DecodeError),
    BadBody,
    Fail,
}

impl From<Fail> for Halt {
    fn from(_: Fail) -> Self {
        Halt::Fail
    }
}

impl From<sqlx_core::error::Error> for Halt {
    fn from(_: sqlx_core::error::Error) -> Self {
        Halt::Fail
    }
}

impl Halt {
    pub fn answer(self) -> Answer {
        match self {
            Halt::Http(s, d) => http::http_error(s, d),
            Halt::Validation(errs) => http::validation_error(&errs),
            Halt::Body(e) => http::json_decode_error(&e),
            Halt::BadBody => http::http_error(400, "There was an error parsing the body"),
            Halt::Fail => Answer::ServerError,
        }
    }
}

type R<T> = Result<T, Halt>;

const ARTICLE_DOES_NOT_EXIST: &str = "article does not exist";
const NOT_AUTHOR: &str = "you are not an author of this article";

/// One request: its connection (the pool's `Depends`), its headers, the collected errors and the dependency cache.
pub struct Req<'a> {
    pub c: &'a mut PgConnection,
    pub headers: &'a HeaderMap,
    pub query: Option<&'a str>,
    pub body: Option<PyVal>,
    errors: Vec<PErr>,
    user_opt: Option<Option<User>>,
    user_req: Option<User>,
    article: Option<db::Article>,
    comment: Option<db::Comment>,
}

/// FastAPI's body reading: only a body with no content type, `application/json` or `application/*+json` is parsed;
/// any other body stays bytes (and is then "field required").
pub fn read_body(headers: &HeaderMap, bytes: &[u8]) -> R<Option<PyVal>> {
    if bytes.is_empty() {
        return Ok(None);
    }
    let json = match headers.get("content-type") {
        None => true,
        Some(v) => {
            let ct = py::latin1(v.as_bytes());
            if ct.is_empty() {
                true
            } else {
                // email.message.Message().get_content_type(): the part before `;`, stripped, lower-cased; not
                // exactly one `/` is text/plain.
                let main = ct.split(';').next().unwrap_or("").trim().to_lowercase();
                if main.matches('/').count() != 1 {
                    false
                } else {
                    let (maintype, sub) = main.split_once('/').unwrap_or(("", ""));
                    maintype == "application" && (sub == "json" || sub.ends_with("+json"))
                }
            }
        }
    };
    if !json {
        return Ok(None);
    }
    match pyjson::loads_bytes(bytes) {
        Ok(PyVal::None) => Ok(None),
        Ok(v) => Ok(Some(v)),
        Err(BodyError::Json(e)) => Err(Halt::Body(e)),
        Err(BodyError::Other) => Err(Halt::BadBody),
    }
}

impl<'a> Req<'a> {
    pub fn new(c: &'a mut PgConnection, headers: &'a HeaderMap, query: Option<&'a str>, body: Option<PyVal>) -> Self {
        Req { c, headers, query, body, errors: Vec::new(), user_opt: None, user_req: None, article: None, comment: None }
    }

    /// `request.headers.get("authorization")`, as uvicorn and h11 hand it over (surrounding blanks removed).
    fn authorization(&self) -> Option<String> {
        self.headers.get("authorization").map(|v| py::latin1(v.as_bytes()).trim_matches([' ', '\t']).to_string())
    }

    /// `_get_authorization_header`: exactly `Token <jwt>` split on one space.
    fn split_token(v: &str) -> R<String> {
        let parts: Vec<&str> = v.split(' ').collect();
        if parts.len() != 2 || parts[0] != "Token" {
            return Err(Halt::Http(403, "unsupported authorization type"));
        }
        Ok(parts[1].to_string())
    }

    /// `_get_current_user` after the header: the token's user, or 403.
    async fn user_from_token(&mut self, token: &str) -> R<User> {
        let Some(username) = auth::username_from_token(token) else {
            return Err(Halt::Http(403, "could not validate credentials"));
        };
        match db::user_by_username(self.c, &username).await? {
            Some(u) => Ok(u),
            None => Err(Halt::Http(403, "could not validate credentials")),
        }
    }

    /// `get_current_user_authorizer(required=False)`: no header (or an empty one) is anonymous; a header that is
    /// there must still be a valid token.
    pub async fn user_opt(&mut self) -> R<Option<User>> {
        if let Some(u) = &self.user_opt {
            return Ok(u.clone());
        }
        let token = match self.authorization() {
            Some(v) if !v.is_empty() => Self::split_token(&v)?,
            _ => String::new(),
        };
        let u = if token.is_empty() { None } else { Some(self.user_from_token(&token).await?) };
        self.user_opt = Some(u.clone());
        Ok(u)
    }

    /// `get_current_user_authorizer()`.
    pub async fn user_req(&mut self) -> R<User> {
        if let Some(u) = &self.user_req {
            return Ok(u.clone());
        }
        let v = match self.authorization() {
            Some(v) if !v.is_empty() => v,
            _ => return Err(Halt::Http(403, "authentication required")),
        };
        let token = Self::split_token(&v)?;
        let u = self.user_from_token(&token).await?;
        self.user_req = Some(u.clone());
        Ok(u)
    }

    /// `get_article_by_slug_from_path`.
    pub async fn article(&mut self, slug: &str) -> R<db::Article> {
        if let Some(a) = &self.article {
            return Ok(a.clone());
        }
        let user = self.user_opt().await?;
        let a = db::article_by_slug(self.c, slug, user.as_ref()).await?.ok_or(Halt::Http(404, ARTICLE_DOES_NOT_EXIST))?;
        self.article = Some(a.clone());
        Ok(a)
    }

    /// `check_article_modification_permissions`.
    async fn check_article_owner(&mut self, slug: &str) -> R<()> {
        let a = self.article(slug).await?;
        let u = self.user_req().await?;
        if a.author.username != u.username {
            return Err(Halt::Http(403, NOT_AUTHOR));
        }
        Ok(())
    }

    /// `get_profile_by_username_from_path`.
    async fn profile(&mut self, username: &str) -> R<db::Profile> {
        let user = self.user_opt().await?;
        db::profile(self.c, username, user.as_ref()).await?.ok_or(Halt::Http(404, "user does not exist"))
    }

    /// `get_comment_by_id_from_path`: `Ok(None)` when `comment_id` failed validation (the error is recorded).
    async fn comment(&mut self, slug: &str, raw_id: &str) -> R<Option<db::Comment>> {
        if let Some(c) = &self.comment {
            return Ok(Some(c.clone()));
        }
        let article = self.article(slug).await?;
        let user = self.user_opt().await?;
        let id = match pyd::int_ge(raw_id, 1) {
            Ok(v) => v,
            Err(kind) => {
                self.errors.push(PErr { loc: pyd::locs(&["path", "comment_id"]), kind });
                return Ok(None);
            }
        };
        // asyncpg encodes the `integer` parameter: a larger value raises (500).
        let id: i32 = id.to_i64().and_then(|v| i32::try_from(v).ok()).ok_or(Halt::Fail)?;
        let c = db::comment_by_id(self.c, id, &article.slug, user.as_ref()).await?.ok_or(Halt::Http(404, "comment does not exist"))?;
        self.comment = Some(c.clone());
        Ok(Some(c))
    }

    /// A query parameter `int = Query(default, ge=n)`.
    fn query_int(&mut self, name: &str, default: i64, ge: i64) -> Option<py::PyInt> {
        match py::query_get(self.query, name) {
            None => Some(py::PyInt { neg: default < 0, digits: default.abs().to_string() }),
            Some(raw) => match pyd::int_ge(&raw, ge) {
                Ok(v) => Some(v),
                Err(kind) => {
                    self.errors.push(PErr { loc: pyd::locs(&["query", name]), kind });
                    None
                }
            },
        }
    }

    /// The end of dependency solving: the collected errors, then the body's.
    fn finish(&mut self, body_errors: Vec<PErr>) -> R<()> {
        let mut all = std::mem::take(&mut self.errors);
        all.extend(body_errors);
        if all.is_empty() { Ok(()) } else { Err(Halt::Validation(all)) }
    }

    fn body_field(&self, alias: &str) -> Result<PyVal, PErr> {
        pyd::embedded(self.body.as_ref(), alias).cloned()
    }
}

fn prefix(alias: &str) -> Vec<Loc> {
    pyd::locs(&["body", alias])
}

/// `UserInResponse` with a new token.
fn user_answer(status: u16, u: &User) -> Answer {
    Answer::Json(
        status,
        json!({ "user": { "username": u.username, "email": u.email, "bio": u.bio, "image": u.image, "token": auth::token_for(&u.username) } }),
    )
}

/// A value bound for a `bigint` parameter: asyncpg refuses one beyond 64 bits (500).
fn bigint(v: &py::PyInt) -> R<i64> {
    v.to_i64().ok_or(Halt::Fail)
}

/// POST /api/users/login
pub async fn login(r: &mut Req<'_>) -> R<Answer> {
    let mut errs = Vec::new();
    let input = match r.body_field("user") {
        Ok(v) => pyd::user_in_login(&v, &prefix("user"), &mut errs),
        Err(e) => {
            errs.push(e);
            None
        }
    };
    r.finish(errs)?;
    let input = input.ok_or(Halt::Fail)?;
    let wrong = Halt::Http(400, "incorrect email or password");
    let Some(user) = db::user_by_email(r.c, &input.email).await? else { return Err(wrong) };
    let salted = format!("{}{}", user.salt, input.password);
    match auth::verify_password(&salted, user.hashed_password.as_deref().unwrap_or("")) {
        Err(()) => return Err(Halt::Fail),
        Ok(false) => return Err(wrong),
        Ok(true) => {}
    }
    Ok(user_answer(200, &user))
}

/// POST /api/users
pub async fn register(r: &mut Req<'_>) -> R<Answer> {
    let mut errs = Vec::new();
    let input = match r.body_field("user") {
        Ok(v) => pyd::user_in_create(&v, &prefix("user"), &mut errs),
        Err(e) => {
            errs.push(e);
            None
        }
    };
    r.finish(errs)?;
    let input = input.ok_or(Halt::Fail)?;
    if db::user_by_username(r.c, &input.username).await?.is_some() {
        return Err(Halt::Http(400, "user with this username already exists"));
    }
    if db::user_by_email(r.c, &input.email).await?.is_some() {
        return Err(Halt::Http(400, "user with this email already exists"));
    }
    let salt = auth::gensalt();
    let hashed = auth::hash_password(&format!("{salt}{}", input.password)).ok_or(Halt::Fail)?;
    db::create_user(r.c, &input.username, &input.email, &salt, &hashed).await?;
    let u = User { id: 0, username: input.username, email: input.email, salt, hashed_password: Some(hashed), bio: String::new(), image: None };
    Ok(user_answer(201, &u))
}

/// GET /api/user
pub async fn current_user(r: &mut Req<'_>) -> R<Answer> {
    let u = r.user_req().await?;
    Ok(user_answer(200, &u))
}

/// PUT /api/user
pub async fn update_user(r: &mut Req<'_>) -> R<Answer> {
    let current = r.user_req().await?;
    let mut errs = Vec::new();
    let input = match r.body_field("user") {
        Ok(v) => pyd::user_in_update(&v, &prefix("user"), &mut errs),
        Err(e) => {
            errs.push(e);
            None
        }
    };
    r.finish(errs)?;
    let input = input.ok_or(Halt::Fail)?;
    if let Some(name) = input.username.as_deref().filter(|n| !n.is_empty()) {
        if name != current.username && db::user_by_username(r.c, name).await?.is_some() {
            return Err(Halt::Http(400, "user with this username already exists"));
        }
    }
    if let Some(email) = input.email.as_deref().filter(|e| !e.is_empty()) {
        if email != current.email && db::user_by_email(r.c, email).await?.is_some() {
            return Err(Halt::Http(400, "user with this email already exists"));
        }
    }
    // UsersRepository.update_user: `new or old` for every field, a new salt and hash for a new password.
    let mut u = db::user_by_username(r.c, &current.username).await?.ok_or(Halt::Fail)?;
    let or = |new: &Option<String>, old: &str| new.as_deref().filter(|s| !s.is_empty()).unwrap_or(old).to_string();
    u.username = or(&input.username, &u.username);
    u.email = or(&input.email, &u.email);
    u.bio = or(&input.bio, &u.bio);
    u.image = match input.image.as_deref().filter(|s| !s.is_empty()) {
        Some(i) => Some(i.to_string()),
        None => u.image.clone(),
    };
    if let Some(pw) = input.password.as_deref().filter(|s| !s.is_empty()) {
        u.salt = auth::gensalt();
        u.hashed_password = Some(auth::hash_password(&format!("{}{pw}", u.salt)).ok_or(Halt::Fail)?);
    }
    db::update_user(r.c, &current.username, &u).await?;
    Ok(user_answer(200, &u))
}

/// GET /api/profiles/{username}
pub async fn get_profile(r: &mut Req<'_>, username: &str) -> R<Answer> {
    let p = r.profile(username).await?;
    r.finish(Vec::new())?;
    Ok(Answer::Json(200, json!({ "profile": p.json() })))
}

/// POST /api/profiles/{username}/follow
pub async fn follow(r: &mut Req<'_>, username: &str) -> R<Answer> {
    let mut p = r.profile(username).await?;
    let u = r.user_req().await?;
    r.finish(Vec::new())?;
    if u.username == p.username {
        return Err(Halt::Http(400, "user can not follow him self"));
    }
    if p.following {
        return Err(Halt::Http(400, "you follow this user already"));
    }
    db::follow(r.c, &u.username, &p.username).await?;
    p.following = true;
    Ok(Answer::Json(200, json!({ "profile": p.json() })))
}

/// DELETE /api/profiles/{username}/follow
pub async fn unfollow(r: &mut Req<'_>, username: &str) -> R<Answer> {
    let mut p = r.profile(username).await?;
    let u = r.user_req().await?;
    r.finish(Vec::new())?;
    if u.username == p.username {
        return Err(Halt::Http(400, "user can not unsubscribe from him self"));
    }
    if !p.following {
        return Err(Halt::Http(400, "you don't follow this user"));
    }
    db::unfollow(r.c, &u.username, &p.username).await?;
    p.following = false;
    Ok(Answer::Json(200, json!({ "profile": p.json() })))
}

async fn articles_answer(r: &mut Req<'_>, rows: Vec<db::ArticleRow>, user: Option<&User>) -> R<Answer> {
    let mut list = Vec::new();
    for row in rows {
        list.push(db::article_from_row(r.c, row, user).await?.json());
    }
    let n = list.len();
    Ok(Answer::Json(200, json!({ "articles": list, "articlesCount": n })))
}

/// GET /api/articles/feed
pub async fn feed(r: &mut Req<'_>) -> R<Answer> {
    let u = r.user_req().await?;
    let limit = r.query_int("limit", 20, 1);
    let offset = r.query_int("offset", 0, 0);
    r.finish(Vec::new())?;
    let (limit, offset) = (limit.ok_or(Halt::Fail)?, offset.ok_or(Halt::Fail)?);
    let rows = db::feed(r.c, &u.username, bigint(&limit)?, bigint(&offset)?).await?;
    articles_answer(r, rows, Some(&u)).await
}

/// GET /api/articles
pub async fn list_articles(r: &mut Req<'_>) -> R<Answer> {
    // get_articles_filters: tag, author, favorited, limit, offset
    let q = r.query;
    let text = |name: &str| py::query_get(q, name).filter(|s| !s.is_empty());
    let (tag, author, favorited) = (text("tag"), text("author"), text("favorited"));
    let limit = r.query_int("limit", 20, 1);
    let offset = r.query_int("offset", 0, 0);
    let user = r.user_opt().await?;
    r.finish(Vec::new())?;
    let (limit, offset) = (limit.ok_or(Halt::Fail)?, offset.ok_or(Halt::Fail)?);
    let rows = db::filter_articles(r.c, tag.as_deref(), author.as_deref(), favorited.as_deref(), bigint(&limit)?, bigint(&offset)?).await?;
    articles_answer(r, rows, user.as_ref()).await
}

/// POST /api/articles
pub async fn create_article(r: &mut Req<'_>) -> R<Answer> {
    let u = r.user_req().await?;
    let mut errs = Vec::new();
    let input = match r.body_field("article") {
        Ok(v) => pyd::article_in_create(&v, &prefix("article"), &mut errs),
        Err(e) => {
            errs.push(e);
            None
        }
    };
    r.finish(errs)?;
    let input = input.ok_or(Halt::Fail)?;
    let slug = slug::slugify(&input.title);
    if db::article_by_slug(r.c, &slug, None).await?.is_some() {
        return Err(Halt::Http(400, "article already exists"));
    }
    let row = db::create_article(r.c, &slug, &input.title, &input.description, &input.body, &u.username, &input.tags).await?;
    let a = db::article_from_row(r.c, row, Some(&u)).await?;
    Ok(Answer::Json(201, json!({ "article": a.json() })))
}

/// GET /api/articles/{slug}
pub async fn get_article(r: &mut Req<'_>, slug: &str) -> R<Answer> {
    let a = r.article(slug).await?;
    r.finish(Vec::new())?;
    Ok(Answer::Json(200, json!({ "article": a.json() })))
}

/// PUT /api/articles/{slug}
pub async fn update_article(r: &mut Req<'_>, slug: &str) -> R<Answer> {
    r.check_article_owner(slug).await?;
    let a = r.article(slug).await?;
    let mut errs = Vec::new();
    let input = match r.body_field("article") {
        Ok(v) => pyd::article_in_update(&v, &prefix("article"), &mut errs),
        Err(e) => {
            errs.push(e);
            None
        }
    };
    r.finish(errs)?;
    let input = input.ok_or(Halt::Fail)?;
    let pick = |new: &Option<String>, old: &str| new.as_deref().filter(|s| !s.is_empty()).unwrap_or(old).to_string();
    let new_slug = input.title.as_deref().filter(|t| !t.is_empty()).map(slug::slugify).filter(|s| !s.is_empty()).unwrap_or_else(|| a.slug.clone());
    let mut updated = a.clone();
    updated.slug = new_slug;
    updated.title = pick(&input.title, &a.title);
    updated.body = pick(&input.body, &a.body);
    updated.description = pick(&input.description, &a.description);
    let at = db::update_article(r.c, &a.slug, &a.author.username, &updated.slug, &updated.title, &updated.body, &updated.description).await?;
    // `updated_article.updated_at = None` when no row changed: the response model then fills `datetime.now()`.
    updated.updated_at = at.ok_or(Halt::Fail)?;
    Ok(Answer::Json(200, json!({ "article": updated.json() })))
}

/// DELETE /api/articles/{slug}
pub async fn delete_article(r: &mut Req<'_>, slug: &str) -> R<Answer> {
    r.check_article_owner(slug).await?;
    let a = r.article(slug).await?;
    r.finish(Vec::new())?;
    db::delete_article(r.c, &a.slug, &a.author.username).await?;
    Ok(Answer::NoContent)
}

/// POST /api/articles/{slug}/favorite
pub async fn favorite(r: &mut Req<'_>, slug: &str) -> R<Answer> {
    let mut a = r.article(slug).await?;
    let u = r.user_req().await?;
    r.finish(Vec::new())?;
    if a.favorited {
        return Err(Halt::Http(400, "you are already marked this articles as favorite"));
    }
    db::add_favorite(r.c, &u.username, &a.slug).await?;
    a.favorited = true;
    a.favorites_count += 1;
    Ok(Answer::Json(200, json!({ "article": a.json() })))
}

/// DELETE /api/articles/{slug}/favorite
pub async fn unfavorite(r: &mut Req<'_>, slug: &str) -> R<Answer> {
    let mut a = r.article(slug).await?;
    let u = r.user_req().await?;
    r.finish(Vec::new())?;
    if !a.favorited {
        return Err(Halt::Http(400, "article is not favorited"));
    }
    db::remove_favorite(r.c, &u.username, &a.slug).await?;
    a.favorited = false;
    a.favorites_count -= 1;
    Ok(Answer::Json(200, json!({ "article": a.json() })))
}

/// GET /api/articles/{slug}/comments
pub async fn list_comments(r: &mut Req<'_>, slug: &str) -> R<Answer> {
    let a = r.article(slug).await?;
    let u = r.user_opt().await?;
    r.finish(Vec::new())?;
    let list = db::comments_for_article(r.c, &a.slug, u.as_ref()).await?;
    Ok(Answer::Json(200, json!({ "comments": list.iter().map(db::Comment::json).collect::<Vec<_>>() })))
}

/// POST /api/articles/{slug}/comments
pub async fn create_comment(r: &mut Req<'_>, slug: &str) -> R<Answer> {
    let a = r.article(slug).await?;
    let u = r.user_req().await?;
    let mut errs = Vec::new();
    let input = match r.body_field("comment") {
        Ok(v) => pyd::comment_in_create(&v, &prefix("comment"), &mut errs),
        Err(e) => {
            errs.push(e);
            None
        }
    };
    r.finish(errs)?;
    let body = input.ok_or(Halt::Fail)?;
    let c = db::create_comment(r.c, &body, &a.slug, &u).await?;
    Ok(Answer::Json(201, json!({ "comment": c.json() })))
}

/// DELETE /api/articles/{slug}/comments/{comment_id}
pub async fn delete_comment(r: &mut Req<'_>, slug: &str, raw_id: &str) -> R<Answer> {
    // dependencies=[Depends(check_comment_modification_permissions)]
    let c = r.comment(slug, raw_id).await?;
    let u = r.user_req().await?;
    if let Some(c) = &c {
        if c.author.username != u.username {
            return Err(Halt::Http(403, NOT_AUTHOR));
        }
    }
    // the endpoint's own `comment` parameter: cached, or solved (and failing) again
    let c = r.comment(slug, raw_id).await?;
    r.finish(Vec::new())?;
    let c = c.ok_or(Halt::Fail)?;
    db::delete_comment(r.c, c.id, &c.author.username).await?;
    Ok(Answer::NoContent)
}

/// GET /api/tags
pub async fn tags(r: &mut Req<'_>) -> R<Answer> {
    let tags = db::all_tags(r.c).await?;
    Ok(Answer::Json(200, json!({ "tags": tags })))
}
