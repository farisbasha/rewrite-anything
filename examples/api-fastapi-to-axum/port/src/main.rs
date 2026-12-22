//! RealWorld (Conduit) backend: an Axum port of nsidnev/fastapi-realworld-example-app (FastAPI 0.79, pydantic 1.9,
//! asyncpg, PostgreSQL). The rules it follows are in packs/fastapi-to-axum of the rewrite-anything repository.
//!
//! Axum is only the HTTP server here: one fallback handler does what Starlette 0.19 does in front of the endpoints
//! (`ServerErrorMiddleware`, `CORSMiddleware`, `ExceptionMiddleware`, then the router on the percent-decoded path).

mod auth;
mod db;
mod handlers;
mod http;
mod py;
mod pyd;
mod pyjson;
mod slug;
mod validators;

use axum::body::Body;
use axum::extract::{Request, State};
use axum::http::Response;
use axum::Router;
use handlers::{Halt, Req};
use regex::Regex;
use sqlx_postgres::{PgConnectOptions, PgPool, PgPoolOptions};
use std::str::FromStr;
use std::sync::OnceLock;
use std::time::Duration;

#[derive(Clone)]
struct AppState {
    db: PgPool,
}

#[derive(Clone, Copy, PartialEq)]
enum Ep {
    /// FastAPI's own pages (`/openapi.json`, `/docs`, `/docs/oauth2-redirect`, `/redoc`): routes for matching, not
    /// served by the port.
    Docs,
    Login,
    Register,
    CurrentUser,
    UpdateUser,
    Profile,
    Follow,
    Unfollow,
    Feed,
    Favorite,
    Unfavorite,
    ListArticles,
    CreateArticle,
    GetArticle,
    UpdateArticle,
    DeleteArticle,
    ListComments,
    CreateComment,
    DeleteComment,
    Tags,
}

impl Ep {
    /// The endpoints with a `Body(...)` parameter: FastAPI reads and parses the body before the dependencies.
    fn has_body(self) -> bool {
        matches!(self, Ep::Login | Ep::Register | Ep::UpdateUser | Ep::CreateArticle | Ep::UpdateArticle | Ep::CreateComment)
    }
}

/// `app.routes` in order: FastAPI's pages, then every `@router.<method>` of `app/api/routes/` under `/api` (one route
/// per decorator, so one method each; GET routes do not answer HEAD).
const ROUTES: &[(&str, &[&str], Ep)] = &[
    ("/openapi.json", &["GET", "HEAD"], Ep::Docs),
    ("/docs", &["GET", "HEAD"], Ep::Docs),
    ("/docs/oauth2-redirect", &["GET", "HEAD"], Ep::Docs),
    ("/redoc", &["GET", "HEAD"], Ep::Docs),
    ("/api/users/login", &["POST"], Ep::Login),
    ("/api/users", &["POST"], Ep::Register),
    ("/api/user", &["GET"], Ep::CurrentUser),
    ("/api/user", &["PUT"], Ep::UpdateUser),
    ("/api/profiles/{username}", &["GET"], Ep::Profile),
    ("/api/profiles/{username}/follow", &["POST"], Ep::Follow),
    ("/api/profiles/{username}/follow", &["DELETE"], Ep::Unfollow),
    ("/api/articles/feed", &["GET"], Ep::Feed),
    ("/api/articles/{slug}/favorite", &["POST"], Ep::Favorite),
    ("/api/articles/{slug}/favorite", &["DELETE"], Ep::Unfavorite),
    ("/api/articles", &["GET"], Ep::ListArticles),
    ("/api/articles", &["POST"], Ep::CreateArticle),
    ("/api/articles/{slug}", &["GET"], Ep::GetArticle),
    ("/api/articles/{slug}", &["PUT"], Ep::UpdateArticle),
    ("/api/articles/{slug}", &["DELETE"], Ep::DeleteArticle),
    ("/api/articles/{slug}/comments", &["GET"], Ep::ListComments),
    ("/api/articles/{slug}/comments", &["POST"], Ep::CreateComment),
    ("/api/articles/{slug}/comments/{comment_id}", &["DELETE"], Ep::DeleteComment),
    ("/api/tags", &["GET"], Ep::Tags),
];

/// Starlette's `compile_path`: `{name}` is `[^/]+`, anchored with `^...$`; Python's `$` also matches before a final
/// newline.
fn compiled() -> &'static Vec<Regex> {
    static RE: OnceLock<Vec<Regex>> = OnceLock::new();
    RE.get_or_init(|| {
        ROUTES
            .iter()
            .map(|(path, _, _)| {
                let mut pat = String::from("^");
                let mut rest = *path;
                while let Some(open) = rest.find('{') {
                    let close = rest[open..].find('}').expect("route param") + open;
                    pat.push_str(&regex::escape(&rest[..open]));
                    pat.push_str(&format!("(?P<{}>[^/]+)", &rest[open + 1..close]));
                    rest = &rest[close + 1..];
                }
                pat.push_str(&regex::escape(rest));
                pat.push_str("\n?$");
                Regex::new(&pat).expect("route regex")
            })
            .collect()
    })
}

struct Matched {
    ep: Ep,
    params: Vec<(String, String)>,
}

enum Routed {
    Full(Matched),
    Partial,
    None,
}

fn route(path: &str, method: &str) -> Routed {
    let mut partial = false;
    for (i, re) in compiled().iter().enumerate() {
        if let Some(caps) = re.captures(path) {
            let (_, methods, ep) = ROUTES[i];
            if methods.contains(&method) {
                let params = re.capture_names().flatten().filter_map(|n| caps.name(n).map(|m| (n.to_string(), m.as_str().to_string()))).collect();
                return Routed::Full(Matched { ep, params });
            }
            partial = true;
        }
    }
    if partial { Routed::Partial } else { Routed::None }
}

fn any_route(path: &str) -> bool {
    compiled().iter().any(|re| re.is_match(path))
}

/// `Router.__call__`'s `redirect_slashes`: the other slash form of the path matches a route (any method), so a 307
/// to `URL(scope=redirect_scope)`, quoted.
fn slash_redirect(path: &str, parts: &axum::http::request::Parts) -> Option<String> {
    if path == "/" {
        return None;
    }
    let alt = if path.ends_with('/') { path.trim_end_matches('/').to_string() } else { format!("{path}/") };
    if !any_route(&alt) {
        return None;
    }
    // uvicorn's proxy headers (the front is 127.0.0.1, a trusted address): the last X-Forwarded-Proto sets the scheme.
    let scheme = parts.headers.get_all("x-forwarded-proto").iter().last().map(|v| py::strip(&py::latin1(v.as_bytes())).to_string()).unwrap_or_else(|| "http".into());
    let host = parts.headers.get("host").map(|v| py::latin1(v.as_bytes())).unwrap_or_default();
    let mut url = format!("{scheme}://{host}{alt}");
    if let Some(q) = parts.uri.query().filter(|q| !q.is_empty()) {
        url.push('?');
        url.push_str(q);
    }
    Some(py::quote(&url, ":/%#?=@[]!$&'()*+,;"))
}

async fn run(st: &AppState, m: &Matched, parts: &axum::http::request::Parts, body: Body) -> Result<http::Answer, Halt> {
    if m.ep == Ep::Docs {
        return Ok(http::http_error(404, "Not Found"));
    }
    let parsed = if m.ep.has_body() {
        let bytes = axum::body::to_bytes(body, usize::MAX).await.map_err(|_| Halt::BadBody)?;
        handlers::read_body(&parts.headers, &bytes)?
    } else {
        None
    };
    let mut conn = st.db.acquire().await.map_err(|_| Halt::Fail)?;
    let mut r = Req::new(&mut *conn, &parts.headers, parts.uri.query(), parsed);
    let p = |name: &str| m.params.iter().find(|(k, _)| k == name).map(|(_, v)| v.clone()).unwrap_or_default();
    match m.ep {
        Ep::Docs => Ok(http::http_error(404, "Not Found")),
        Ep::Login => handlers::login(&mut r).await,
        Ep::Register => handlers::register(&mut r).await,
        Ep::CurrentUser => handlers::current_user(&mut r).await,
        Ep::UpdateUser => handlers::update_user(&mut r).await,
        Ep::Profile => handlers::get_profile(&mut r, &p("username")).await,
        Ep::Follow => handlers::follow(&mut r, &p("username")).await,
        Ep::Unfollow => handlers::unfollow(&mut r, &p("username")).await,
        Ep::Feed => handlers::feed(&mut r).await,
        Ep::Favorite => handlers::favorite(&mut r, &p("slug")).await,
        Ep::Unfavorite => handlers::unfavorite(&mut r, &p("slug")).await,
        Ep::ListArticles => handlers::list_articles(&mut r).await,
        Ep::CreateArticle => handlers::create_article(&mut r).await,
        Ep::GetArticle => handlers::get_article(&mut r, &p("slug")).await,
        Ep::UpdateArticle => handlers::update_article(&mut r, &p("slug")).await,
        Ep::DeleteArticle => handlers::delete_article(&mut r, &p("slug")).await,
        Ep::ListComments => handlers::list_comments(&mut r, &p("slug")).await,
        Ep::CreateComment => handlers::create_comment(&mut r, &p("slug")).await,
        Ep::DeleteComment => handlers::delete_comment(&mut r, &p("slug"), &p("comment_id")).await,
        Ep::Tags => handlers::tags(&mut r).await,
    }
}

async fn app(State(st): State<AppState>, req: Request) -> Response<Body> {
    let (parts, body) = req.into_parts();
    let cors = http::Cors::of(&parts.headers);
    let method = parts.method.as_str().to_string();
    // CORSMiddleware: a preflight is answered for any path.
    if cors.origin.is_some() && method == "OPTIONS" && parts.headers.contains_key("access-control-request-method") {
        return http::preflight(&parts.headers);
    }
    // uvicorn: `unquote(raw_path)` is the path the router matches.
    let path = py::unquote(parts.uri.path());
    let answer = match route(&path, &method) {
        Routed::Full(m) => match run(&st, &m, &parts, body).await {
            Ok(a) => a,
            Err(h) => h.answer(),
        },
        Routed::Partial => http::http_error(405, "Method Not Allowed"),
        Routed::None => match slash_redirect(&path, &parts) {
            Some(location) => http::Answer::Redirect(location),
            None => http::http_error(404, "Not Found"),
        },
    };
    http::render(answer, &cors)
}

#[tokio::main]
async fn main() {
    let url = std::env::var("DATABASE_URL").unwrap_or_else(|_| "postgresql://postgres:postgres@127.0.0.1:5432/conduit".into());
    let opts = PgConnectOptions::from_str(&url).expect("DATABASE_URL");
    // asyncpg's pool hands out its connections last-in first-out, so a request at a time always gets the same one
    // (and the same prepared statements): one connection here.
    let db = loop {
        match PgPoolOptions::new().max_connections(1).min_connections(1).acquire_timeout(Duration::from_secs(120)).connect_with(opts.clone()).await {
            Ok(p) => break p,
            Err(e) => {
                eprintln!("database not ready: {e}");
                tokio::time::sleep(Duration::from_millis(500)).await;
            }
        }
    };
    let exists: Option<String> = sqlx_core::query_scalar::query_scalar("SELECT to_regclass('public.users')::text").fetch_one(&db).await.expect("schema check");
    if exists.is_none() {
        sqlx_core::raw_sql::raw_sql(db::SCHEMA).execute(&db).await.expect("create the tables");
    }
    let port = std::env::var("PORT").unwrap_or_else(|_| "8000".into());
    let listener = tokio::net::TcpListener::bind(format!("127.0.0.1:{port}")).await.expect("bind");
    println!("listening on {port}");
    let router = Router::new().fallback(app).with_state(AppState { db });
    axum::serve(listener, router).await.expect("serve");
}
