//! What Starlette 0.19 and the original's handlers put on the wire: `JSONResponse` (`application/json`, compact,
//! UTF-8), `{"errors": [detail]}` for every `HTTPException` (`app/api/errors/http_error.py`, its headers dropped),
//! `{"errors": exc.errors()}` with 422 for a validation error, the `ServerErrorMiddleware` 500 page, the trailing-slash
//! redirect, and `CORSMiddleware(allow_origins=["*"], allow_credentials=True, allow_methods=["*"],
//! allow_headers=["*"])` around everything but the 500 page.

use crate::pyd::PErr;
use crate::pyjson::DecodeError;
use axum::body::Body;
use axum::http::{HeaderMap, HeaderName, HeaderValue, Response, StatusCode};
use serde_json::{json, Value};

pub enum Answer {
    Json(u16, Value),
    /// `Response(status_code=204)`: no body, no content type.
    NoContent,
    Redirect(String),
    /// An unhandled exception: `ServerErrorMiddleware`'s plain 500, outside the CORS middleware.
    ServerError,
}

pub fn http_error(status: u16, detail: &str) -> Answer {
    Answer::Json(status, json!({ "errors": [detail] }))
}

/// `http422_error_handler`. A context holding a Python set (the scheme error of `HttpUrl`) makes `json.dumps` raise
/// inside the handler: the 500 page.
pub fn validation_error(errors: &[PErr]) -> Answer {
    if errors.iter().any(|e| e.kind.ctx_set) {
        return Answer::ServerError;
    }
    Answer::Json(422, json!({ "errors": errors.iter().map(PErr::json).collect::<Vec<_>>() }))
}

/// A `JSONDecodeError` as FastAPI wraps it: `loc` `["body", pos]`, `str(e)`, `value_error.jsondecode`, and the
/// exception's attributes as `ctx`.
pub fn json_decode_error(e: &DecodeError) -> Answer {
    Answer::Json(
        422,
        json!({ "errors": [{
            "loc": ["body", e.pos],
            "msg": e.text(),
            "type": "value_error.jsondecode",
            "ctx": { "msg": e.msg, "doc": e.doc, "pos": e.pos, "lineno": e.lineno, "colno": e.colno },
        }] }),
    )
}

fn raw(status: u16, content_type: Option<&str>, body: Vec<u8>) -> Response<Body> {
    let mut r = Response::new(Body::from(body));
    *r.status_mut() = StatusCode::from_u16(status).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
    if let Some(ct) = content_type {
        r.headers_mut().insert("content-type", HeaderValue::from_str(ct).expect("content type"));
    }
    r
}

pub fn plain(status: u16, text: &str) -> Response<Body> {
    raw(status, Some("text/plain; charset=utf-8"), text.as_bytes().to_vec())
}

/// The request headers CORS looks at (Starlette reads the first value of each).
pub struct Cors {
    pub origin: Option<HeaderValue>,
    pub cookie: bool,
}

impl Cors {
    pub fn of(h: &HeaderMap) -> Cors {
        Cors { origin: h.get("origin").cloned(), cookie: h.contains_key("cookie") }
    }
}

const ALL_METHODS: &[&str] = &["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"];

/// `CORSMiddleware.preflight_response`: every origin is allowed and echoed; a requested method outside the list is
/// a 400; requested headers are mirrored.
pub fn preflight(h: &HeaderMap) -> Response<Body> {
    let origin = h.get("origin").cloned().unwrap_or(HeaderValue::from_static(""));
    let method = h.get("access-control-request-method").map(|v| v.as_bytes().to_vec()).unwrap_or_default();
    let ok = ALL_METHODS.iter().any(|m| m.as_bytes() == method.as_slice());
    let mut r = if ok { plain(200, "OK") } else { plain(400, "Disallowed CORS method") };
    let hs = r.headers_mut();
    hs.insert("vary", HeaderValue::from_static("Origin"));
    hs.insert("access-control-allow-methods", HeaderValue::from_static("DELETE, GET, HEAD, OPTIONS, PATCH, POST, PUT"));
    hs.insert("access-control-max-age", HeaderValue::from_static("600"));
    hs.insert("access-control-allow-credentials", HeaderValue::from_static("true"));
    hs.insert("access-control-allow-origin", origin);
    if let Some(req_headers) = h.get("access-control-request-headers") {
        hs.insert("access-control-allow-headers", req_headers.clone());
    }
    r
}

pub fn render(a: Answer, cors: &Cors) -> Response<Body> {
    let mut r = match a {
        Answer::ServerError => return plain(500, "Internal Server Error"),
        Answer::Json(status, v) => raw(status, Some("application/json"), serde_json::to_vec(&v).unwrap_or_default()),
        Answer::NoContent => raw(204, None, Vec::new()),
        Answer::Redirect(location) => {
            let mut r = raw(307, None, Vec::new());
            if let Ok(v) = HeaderValue::from_str(&location) {
                r.headers_mut().insert("location", v);
            }
            r
        }
    };
    if let Some(origin) = &cors.origin {
        let hs = r.headers_mut();
        hs.insert(HeaderName::from_static("access-control-allow-origin"), HeaderValue::from_static("*"));
        hs.insert(HeaderName::from_static("access-control-allow-credentials"), HeaderValue::from_static("true"));
        if cors.cookie {
            hs.insert(HeaderName::from_static("access-control-allow-origin"), origin.clone());
            hs.insert(HeaderName::from_static("vary"), HeaderValue::from_static("Origin"));
        }
    }
    r
}
