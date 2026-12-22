//! pydantic 1.9 as the original uses it: the error texts and types of `pydantic/errors.py`, the field validators
//! (`str_validator`, `int_validator`, `conint(ge=)`, `List[str]`, `EmailStr`, `HttpUrl`) and model validation of the
//! request bodies (`orm_mode` models read attributes of a value that is not a dict; `UserInUpdate` calls `dict()`).

use crate::pyjson::PyVal;
use crate::{py, validators};
use serde_json::{json, Map, Value};

#[derive(Clone, Debug)]
pub enum Loc {
    S(String),
    I(i64),
}

impl Loc {
    fn json(&self) -> Value {
        match self {
            Loc::S(s) => Value::String(s.clone()),
            Loc::I(i) => json!(i),
        }
    }
}

/// One entry of `ValidationError.errors()`.
#[derive(Clone, Debug)]
pub struct PErr {
    pub loc: Vec<Loc>,
    pub kind: Kind,
}

/// What a validator raised: message, type and context. `ctx_set` marks a context holding a Python `set`
/// (`UrlSchemePermittedError`), which the original's JSON response cannot encode.
#[derive(Clone, Debug)]
pub struct Kind {
    pub msg: String,
    pub typ: String,
    pub ctx: Option<Map<String, Value>>,
    pub ctx_set: bool,
}

impl Kind {
    fn plain(msg: &str, typ: &str) -> Kind {
        Kind { msg: msg.into(), typ: typ.into(), ctx: None, ctx_set: false }
    }
    fn limit(msg: String, typ: &str, limit: i64) -> Kind {
        let mut ctx = Map::new();
        ctx.insert("limit_value".into(), json!(limit));
        Kind { msg, typ: typ.into(), ctx: Some(ctx), ctx_set: false }
    }
}

pub fn missing() -> Kind {
    Kind::plain("field required", "value_error.missing")
}
pub fn none_not_allowed() -> Kind {
    Kind::plain("none is not an allowed value", "type_error.none.not_allowed")
}
pub fn str_type() -> Kind {
    Kind::plain("str type expected", "type_error.str")
}
pub fn int_type() -> Kind {
    Kind::plain("value is not a valid integer", "type_error.integer")
}
pub fn list_type() -> Kind {
    Kind::plain("value is not a valid list", "type_error.list")
}
pub fn dict_type() -> Kind {
    Kind::plain("value is not a valid dict", "type_error.dict")
}
pub fn email_error() -> Kind {
    Kind::plain("value is not a valid email address", "value_error.email")
}
pub fn not_ge(limit: i64) -> Kind {
    Kind::limit(format!("ensure this value is greater than or equal to {limit}"), "value_error.number.not_ge", limit)
}
pub fn min_length(limit: i64) -> Kind {
    Kind::limit(format!("ensure this value has at least {limit} characters"), "value_error.any_str.min_length", limit)
}
pub fn max_length(limit: i64) -> Kind {
    Kind::limit(format!("ensure this value has at most {limit} characters"), "value_error.any_str.max_length", limit)
}
pub fn url_scheme() -> Kind {
    Kind::plain("invalid or missing URL scheme", "value_error.url.scheme")
}
pub fn url_scheme_not_permitted() -> Kind {
    let mut ctx = Map::new();
    ctx.insert("allowed_schemes".into(), json!(["http", "https"]));
    Kind { msg: "URL scheme not permitted".into(), typ: "value_error.url.scheme".into(), ctx: Some(ctx), ctx_set: true }
}
pub fn url_port() -> Kind {
    Kind::plain("URL port invalid, port cannot exceed 65535", "value_error.url.port")
}
pub fn url_host() -> Kind {
    Kind::plain("URL host invalid", "value_error.url.host")
}
pub fn url_host_tld() -> Kind {
    Kind::plain("URL host invalid, top level domain required", "value_error.url.host")
}
pub fn url_extra(extra: &str) -> Kind {
    let mut ctx = Map::new();
    ctx.insert("extra".into(), json!(extra));
    Kind {
        msg: format!("URL invalid, extra characters found after valid URL: {}", py::str_repr(extra)),
        typ: "value_error.url.extra".into(),
        ctx: Some(ctx),
        ctx_set: false,
    }
}
/// A `TypeError` raised by `cls(**value)` when `dict(value)` made keys that are not strings.
pub fn keywords_must_be_strings() -> Kind {
    Kind::plain("__init__() keywords must be strings", "type_error")
}

impl PErr {
    pub fn json(&self) -> Value {
        let mut m = Map::new();
        m.insert("loc".into(), Value::Array(self.loc.iter().map(Loc::json).collect()));
        m.insert("msg".into(), Value::String(self.kind.msg.clone()));
        m.insert("type".into(), Value::String(self.kind.typ.clone()));
        if let Some(c) = &self.kind.ctx {
            m.insert("ctx".into(), Value::Object(c.clone()));
        }
        Value::Object(m)
    }
}

pub fn locs(parts: &[&str]) -> Vec<Loc> {
    parts.iter().map(|p| Loc::S((*p).to_string())).collect()
}

fn with(prefix: &[Loc], tail: Loc) -> Vec<Loc> {
    let mut v = prefix.to_vec();
    v.push(tail);
    v
}

/// `str_validator`: str as it is, int, float and bool as `str(v)`.
pub fn str_validator(v: &PyVal) -> Result<String, Kind> {
    match v {
        PyVal::Str(s) => Ok(s.clone()),
        PyVal::Int(i) => Ok(i.text()),
        PyVal::Float(f) => Ok(py::float_repr(*f)),
        PyVal::Bool(b) => Ok(if *b { "True" } else { "False" }.into()),
        _ => Err(str_type()),
    }
}

/// `int_validator` then `number_size_validator` for a query or path value (always a string there).
pub fn int_ge(raw: &str, ge: i64) -> Result<py::PyInt, Kind> {
    let v = py::int_str(raw).ok_or_else(int_type)?;
    if !v.ge(ge) {
        return Err(not_ge(ge));
    }
    Ok(v)
}

/// What a model reads for one field: a dict's key, or for an `orm_mode` model `getattr(value, alias)`.
#[derive(Clone, Copy)]
enum Got<'a> {
    Missing,
    Val(&'a PyVal),
    /// `getattr("some str", "title")`: a bound method, not a str.
    Method,
}

/// The input of a model's `validate`: a dict, or another value read with `getattr` (`from_orm`).
enum Src<'a> {
    Dict(&'a [(String, PyVal)]),
    Attrs(&'a PyVal),
}

impl<'a> Src<'a> {
    fn get(&self, alias: &str, name: &str) -> Got<'a> {
        match *self {
            Src::Dict(items) => {
                let find = |k: &str| items.iter().find(|(key, _)| key == k).map(|(_, v)| v);
                match find(alias).or_else(|| if alias != name { find(name) } else { None }) {
                    Some(v) => Got::Val(v),
                    None => Got::Missing,
                }
            }
            Src::Attrs(v) => {
                if matches!(v, PyVal::Str(_)) && (alias == "title" || name == "title") {
                    Got::Method
                } else {
                    Got::Missing
                }
            }
        }
    }
}

pub struct Errs<'p> {
    pub prefix: &'p [Loc],
    pub out: Vec<PErr>,
}

impl Errs<'_> {
    fn push(&mut self, alias: &str, kind: Kind) {
        self.out.push(PErr { loc: with(self.prefix, Loc::S(alias.into())), kind });
    }
    fn push_at(&mut self, loc: Vec<Loc>, kind: Kind) {
        self.out.push(PErr { loc, kind });
    }

    /// A required `str` field.
    fn req_str(&mut self, src: &Src, alias: &str, name: &str) -> Option<String> {
        self.req(src, alias, name, str_validator)
    }

    fn req(&mut self, src: &Src, alias: &str, name: &str, f: fn(&PyVal) -> Result<String, Kind>) -> Option<String> {
        match src.get(alias, name) {
            Got::Missing => {
                self.push(alias, missing());
                None
            }
            Got::Val(PyVal::None) => {
                self.push(alias, none_not_allowed());
                None
            }
            Got::Val(v) => match f(v) {
                Ok(s) => Some(s),
                Err(k) => {
                    self.push(alias, k);
                    None
                }
            },
            Got::Method => {
                self.push(alias, str_type());
                None
            }
        }
    }

    /// An `Optional[...]` field with default `None`: `Ok(None)` when missing or null.
    fn opt(&mut self, src: &Src, alias: &str, name: &str, f: fn(&PyVal) -> Result<String, Kind>) -> Result<Option<String>, ()> {
        match src.get(alias, name) {
            Got::Missing | Got::Val(PyVal::None) => Ok(None),
            Got::Val(v) => match f(v) {
                Ok(s) => Ok(Some(s)),
                Err(k) => {
                    self.push(alias, k);
                    Err(())
                }
            },
            Got::Method => {
                self.push(alias, str_type());
                Err(())
            }
        }
    }
}

fn email_field(v: &PyVal) -> Result<String, Kind> {
    let s = str_validator(v)?;
    validators::email_str(&s).ok_or_else(email_error)
}

fn url_field(v: &PyVal) -> Result<String, Kind> {
    let s = str_validator(v)?;
    validators::http_url(&s)
}

/// How FastAPI reads an embedded body field: `received_body.get(alias)`; a body that is not a dict, or a null value,
/// is "field required" at `("body", alias)`.
pub fn embedded<'a>(body: Option<&'a PyVal>, alias: &str) -> Result<&'a PyVal, PErr> {
    let miss = || PErr { loc: locs(&["body", alias]), kind: missing() };
    match body {
        Some(PyVal::Dict(_)) => match body.and_then(|b| b.get(alias)) {
            None | Some(PyVal::None) => Err(miss()),
            Some(v) => Ok(v),
        },
        _ => Err(miss()),
    }
}

fn orm_src(v: &PyVal) -> Src<'_> {
    match v {
        PyVal::Dict(items) => Src::Dict(items),
        other => Src::Attrs(other),
    }
}

pub struct UserInLogin {
    pub email: String,
    pub password: String,
}

/// `UserInLogin` (`email: EmailStr`, `password: str`), an `orm_mode` model.
pub fn user_in_login(v: &PyVal, prefix: &[Loc], out: &mut Vec<PErr>) -> Option<UserInLogin> {
    let src = orm_src(v);
    let mut e = Errs { prefix, out: Vec::new() };
    let email = e.req(&src, "email", "email", email_field);
    let password = e.req_str(&src, "password", "password");
    let ok = e.out.is_empty();
    out.extend(e.out);
    if ok { Some(UserInLogin { email: email?, password: password? }) } else { None }
}

pub struct UserInCreate {
    pub email: String,
    pub password: String,
    pub username: String,
}

/// `UserInCreate(UserInLogin)`: `email`, `password`, then `username`.
pub fn user_in_create(v: &PyVal, prefix: &[Loc], out: &mut Vec<PErr>) -> Option<UserInCreate> {
    let src = orm_src(v);
    let mut e = Errs { prefix, out: Vec::new() };
    let email = e.req(&src, "email", "email", email_field);
    let password = e.req_str(&src, "password", "password");
    let username = e.req_str(&src, "username", "username");
    let ok = e.out.is_empty();
    out.extend(e.out);
    if ok { Some(UserInCreate { email: email?, password: password?, username: username? }) } else { None }
}

#[derive(Default)]
pub struct UserInUpdate {
    pub username: Option<String>,
    pub email: Option<String>,
    pub password: Option<String>,
    pub bio: Option<String>,
    pub image: Option<String>,
}

/// Python's `dict(value)` for a value that is not a dict: an iterable of two-item iterables. `Err(true)` is the
/// `TypeError` of keys that are not strings (raised later by `cls(**value)`), `Err(false)` a `DictError`.
fn py_dict(v: &PyVal) -> Result<Vec<(String, PyVal)>, bool> {
    let items: Vec<PyVal> = match v {
        PyVal::List(items) => items.clone(),
        PyVal::Str(s) => s.chars().map(|c| PyVal::Str(c.to_string())).collect(),
        _ => return Err(false),
    };
    let mut out: Vec<(Option<String>, PyVal)> = Vec::new();
    for item in items {
        let pair: Vec<PyVal> = match item {
            PyVal::Str(s) => s.chars().map(|c| PyVal::Str(c.to_string())).collect(),
            PyVal::List(l) => l,
            PyVal::Dict(d) => d.into_iter().map(|(k, _)| PyVal::Str(k)).collect(),
            _ => return Err(false),
        };
        if pair.len() != 2 {
            return Err(false);
        }
        let key = match &pair[0] {
            PyVal::Str(s) => Some(s.clone()),
            PyVal::List(_) | PyVal::Dict(_) => return Err(false),
            _ => None,
        };
        let val = pair[1].clone();
        let key_text = key.clone();
        if let Some(slot) = out.iter_mut().find(|(k, _)| k.is_some() && *k == key_text) {
            slot.1 = val;
        } else {
            out.push((key, val));
        }
    }
    if out.iter().any(|(k, _)| k.is_none()) {
        return Err(true);
    }
    Ok(out.into_iter().map(|(k, v)| (k.unwrap_or_default(), v)).collect())
}

/// `UserInUpdate`, a plain `BaseModel`: every field `Optional`, no aliases.
pub fn user_in_update(v: &PyVal, prefix: &[Loc], out: &mut Vec<PErr>) -> Option<UserInUpdate> {
    let owned;
    let items: &[(String, PyVal)] = match v {
        PyVal::Dict(items) => items,
        other => match py_dict(other) {
            Ok(d) => {
                owned = d;
                &owned
            }
            Err(keys) => {
                out.push(PErr { loc: prefix.to_vec(), kind: if keys { keywords_must_be_strings() } else { dict_type() } });
                return None;
            }
        },
    };
    let src = Src::Dict(items);
    let mut e = Errs { prefix, out: Vec::new() };
    let username = e.opt(&src, "username", "username", str_validator);
    let email = e.opt(&src, "email", "email", email_field);
    let password = e.opt(&src, "password", "password", str_validator);
    let bio = e.opt(&src, "bio", "bio", str_validator);
    let image = e.opt(&src, "image", "image", url_field);
    let ok = e.out.is_empty();
    out.extend(e.out);
    if !ok {
        return None;
    }
    Some(UserInUpdate {
        username: username.ok()?,
        email: email.ok()?,
        password: password.ok()?,
        bio: bio.ok()?,
        image: image.ok()?,
    })
}

pub struct ArticleInCreate {
    pub title: String,
    pub description: String,
    pub body: String,
    pub tags: Vec<String>,
}

/// `ArticleInCreate`: `title`, `description`, `body`, and `tags` (alias `tagList`, read as `tags` too, default `[]`).
pub fn article_in_create(v: &PyVal, prefix: &[Loc], out: &mut Vec<PErr>) -> Option<ArticleInCreate> {
    let src = orm_src(v);
    let mut e = Errs { prefix, out: Vec::new() };
    let title = e.req_str(&src, "title", "title");
    let description = e.req_str(&src, "description", "description");
    let body = e.req_str(&src, "body", "body");
    let mut tags = Some(Vec::new());
    match src.get("tagList", "tags") {
        Got::Missing => {}
        Got::Val(PyVal::None) => {
            e.push("tagList", none_not_allowed());
            tags = None;
        }
        Got::Val(PyVal::List(items)) => {
            let mut list = Vec::new();
            let base = with(prefix, Loc::S("tagList".into()));
            for (i, item) in items.iter().enumerate() {
                let r = match item {
                    PyVal::None => Err(none_not_allowed()),
                    other => str_validator(other),
                };
                match r {
                    Ok(s) => list.push(s),
                    Err(k) => e.push_at(with(&base, Loc::I(i as i64)), k),
                }
            }
            tags = Some(list);
        }
        Got::Val(_) | Got::Method => {
            e.push("tagList", list_type());
            tags = None;
        }
    }
    let ok = e.out.is_empty();
    out.extend(e.out);
    if ok { Some(ArticleInCreate { title: title?, description: description?, body: body?, tags: tags? }) } else { None }
}

#[derive(Default)]
pub struct ArticleInUpdate {
    pub title: Option<String>,
    pub description: Option<String>,
    pub body: Option<String>,
}

pub fn article_in_update(v: &PyVal, prefix: &[Loc], out: &mut Vec<PErr>) -> Option<ArticleInUpdate> {
    let src = orm_src(v);
    let mut e = Errs { prefix, out: Vec::new() };
    let title = e.opt(&src, "title", "title", str_validator);
    let description = e.opt(&src, "description", "description", str_validator);
    let body = e.opt(&src, "body", "body", str_validator);
    let ok = e.out.is_empty();
    out.extend(e.out);
    if !ok {
        return None;
    }
    Some(ArticleInUpdate { title: title.ok()?, description: description.ok()?, body: body.ok()? })
}

/// `CommentInCreate` (`body: str`).
pub fn comment_in_create(v: &PyVal, prefix: &[Loc], out: &mut Vec<PErr>) -> Option<String> {
    let src = orm_src(v);
    let mut e = Errs { prefix, out: Vec::new() };
    let body = e.req_str(&src, "body", "body");
    let ok = e.out.is_empty();
    out.extend(e.out);
    if ok { body } else { None }
}
