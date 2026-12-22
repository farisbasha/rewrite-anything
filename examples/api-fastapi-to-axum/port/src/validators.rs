//! `EmailStr` (pydantic 1.9's `validate_email` over email-validator 1.1.3 without the DNS check) and `HttpUrl`
//! (pydantic 1.9's `AnyUrl.validate`: its URL regex, the scheme, port and host checks, and the rebuilt URL for an
//! international domain).

use crate::pyd::{self, Kind};
use crate::py;
use unicode_normalization::UnicodeNormalization;

fn is_word(c: char) -> bool {
    c == '_' || c.is_alphanumeric()
}

/// pydantic's `validate_email`: an optional `Name <address>` form, `strip()`, email-validator's syntax rules, then the
/// local part as given and the domain lower-cased.
pub fn email_str(value: &str) -> Option<String> {
    let mut v = value.to_string();
    // pretty_email_regex.fullmatch: `([\w ]*?) *<(.*)> *`
    if let Some(lt) = value.find('<') {
        let (name, rest) = value.split_at(lt);
        let inner_end = rest.trim_end_matches(' ');
        if name.chars().all(|c| c == ' ' || is_word(c)) && inner_end.ends_with('>') && inner_end.len() >= 2 && !rest.contains('\n') {
            v = inner_end[1..inner_end.len() - 1].to_string();
        }
    }
    let email = py::strip(&v).to_string();
    if !email_valid(&email) {
        return None;
    }
    let at = email.find('@')?;
    Some(format!("{}{}", &email[..at], py::lower(&email[at..])))
}

fn atext(c: char, utf8: bool) -> bool {
    c.is_ascii_alphanumeric() || "_!#$%&'*+-/=?^`{|}~".contains(c) || (utf8 && (c as u32) >= 0x80)
}

fn dot_atom(s: &str, utf8: bool) -> bool {
    !s.is_empty() && s.split('.').all(|part| !part.is_empty() && part.chars().all(|c| atext(c, utf8)))
}

/// email-validator 1.1.3 `validate_email(..., check_deliverability=False)`: true when it raises nothing.
fn email_valid(email: &str) -> bool {
    let parts: Vec<&str> = email.split('@').collect();
    if parts.len() != 2 {
        return false;
    }
    let (local, domain) = (parts[0], parts[1]);
    let local_len = local.chars().count();
    if local_len == 0 || local_len > 64 {
        return false;
    }
    let ascii_local = dot_atom(local, false);
    let local_norm: String = if ascii_local {
        local.to_string()
    } else if dot_atom(local, true) {
        local.nfc().collect()
    } else {
        return false;
    };
    let Some((ascii_domain, domain_i18n)) = email_domain(domain) else { return false };
    if ascii_local {
        let ascii_email = format!("{local_norm}@{ascii_domain}");
        if ascii_email.chars().count() > 254 {
            return false;
        }
    }
    format!("{local_norm}@{domain_i18n}").len() <= 254
}

/// `validate_email_domain_part`: UTS 46 mapping, the period rules, IDNA 2008 encoding, the hostname pattern, a period
/// and a final letter. Returns the ASCII and the Unicode form.
fn email_domain(domain: &str) -> Option<(String, String)> {
    if domain.is_empty() {
        return None;
    }
    // uts46_remap(std3_rules=False): ASCII is lower-cased; other text is approximated by NFKC and lower case.
    let mapped: String = if domain.is_ascii() { domain.to_ascii_lowercase() } else { py::lower(&domain.nfkc().collect::<String>()) };
    let mapped = mapped.replace(['\u{3002}', '\u{ff0e}', '\u{ff61}'], ".");
    if mapped.ends_with('.') || mapped.starts_with('.') || mapped.contains("..") {
        return None;
    }
    let mut labels = Vec::new();
    for label in mapped.split('.') {
        labels.push(idna_alabel(label)?);
    }
    let ascii = labels.join(".");
    if ascii.len() > 253 || ascii.len() > 255 {
        return None;
    }
    let host_label = |l: &str| {
        let b = l.as_bytes();
        !b.is_empty() && b[0].is_ascii_alphanumeric() && b[b.len() - 1].is_ascii_alphanumeric() && b.iter().all(|c| c.is_ascii_alphanumeric() || *c == b'-')
    };
    if !ascii.split('.').all(host_label) || !ascii.contains('.') {
        return None;
    }
    if !ascii.chars().last().is_some_and(|c| c.is_ascii_alphabetic()) {
        return None;
    }
    Some((ascii, mapped))
}

/// `idna.alabel` for one label (IDNA 2008): an ASCII label must be a valid LDH label (an `xn--` one must decode);
/// another label is checked loosely (letters, marks, digits, hyphens) and Punycode-encoded.
fn idna_alabel(label: &str) -> Option<String> {
    if label.is_empty() {
        return None;
    }
    let ldh_ok = |l: &str| {
        let chars: Vec<char> = l.chars().collect();
        !(chars.len() >= 4 && chars[2] == '-' && chars[3] == '-') && !l.starts_with('-') && !l.ends_with('-')
    };
    if label.is_ascii() {
        let l = label.to_ascii_lowercase();
        if let Some(rest) = l.strip_prefix("xn--") {
            if rest.is_empty() || rest.ends_with('-') {
                return None;
            }
            let decoded = punycode_decode(rest)?;
            if decoded.is_empty() || !decoded.chars().all(|c| c.is_alphanumeric() || c == '-') {
                return None;
            }
        } else if !ldh_ok(&l) || !l.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-') {
            return None;
        }
        return if l.len() > 63 { None } else { Some(l) };
    }
    if !ldh_ok(label) || !label.chars().all(|c| c.is_alphanumeric() || c == '-') {
        return None;
    }
    let out = format!("xn--{}", punycode_encode(label)?);
    if out.len() > 63 { None } else { Some(out) }
}

const BASE: u32 = 36;
const TMIN: u32 = 1;
const TMAX: u32 = 26;
const SKEW: u32 = 38;
const DAMP: u32 = 700;

fn adapt(mut delta: u32, numpoints: u32, first: bool) -> u32 {
    delta = if first { delta / DAMP } else { delta / 2 };
    delta += delta / numpoints;
    let mut k = 0;
    while delta > ((BASE - TMIN) * TMAX) / 2 {
        delta /= BASE - TMIN;
        k += BASE;
    }
    k + (BASE - TMIN + 1) * delta / (delta + SKEW)
}

fn digit_char(d: u32) -> char {
    if d < 26 { (b'a' + d as u8) as char } else { (b'0' + (d - 26) as u8) as char }
}

/// RFC 3492 Punycode.
pub fn punycode_encode(input: &str) -> Option<String> {
    let cps: Vec<u32> = input.chars().map(|c| c as u32).collect();
    let mut out: String = input.chars().filter(|c| c.is_ascii()).collect();
    let b = out.len() as u32;
    let mut h = b;
    if b > 0 {
        out.push('-');
    }
    let (mut n, mut delta, mut bias) = (128u32, 0u32, 72u32);
    while (h as usize) < cps.len() {
        let m = *cps.iter().filter(|c| **c >= n).min()?;
        delta = delta.checked_add((m - n).checked_mul(h + 1)?)?;
        n = m;
        for &c in &cps {
            if c < n {
                delta = delta.checked_add(1)?;
            }
            if c == n {
                let mut q = delta;
                let mut k = BASE;
                loop {
                    let t = if k <= bias { TMIN } else if k >= bias + TMAX { TMAX } else { k - bias };
                    if q < t {
                        break;
                    }
                    out.push(digit_char(t + (q - t) % (BASE - t)));
                    q = (q - t) / (BASE - t);
                    k += BASE;
                }
                out.push(digit_char(q));
                bias = adapt(delta, h + 1, h == b);
                delta = 0;
                h += 1;
            }
        }
        delta += 1;
        n += 1;
    }
    Some(out)
}

fn punycode_decode(input: &str) -> Option<String> {
    let (basic, ext) = match input.rfind('-') {
        Some(i) => (&input[..i], &input[i + 1..]),
        None => ("", input),
    };
    let mut out: Vec<u32> = basic.chars().map(|c| c as u32).collect();
    let (mut n, mut i, mut bias) = (128u32, 0u32, 72u32);
    let digits: Vec<char> = ext.chars().collect();
    let mut p = 0;
    while p < digits.len() {
        let oldi = i;
        let mut w = 1u32;
        let mut k = BASE;
        loop {
            let c = *digits.get(p)?;
            p += 1;
            let d = match c {
                'a'..='z' => c as u32 - 'a' as u32,
                'A'..='Z' => c as u32 - 'A' as u32,
                '0'..='9' => c as u32 - '0' as u32 + 26,
                _ => return None,
            };
            i = i.checked_add(d.checked_mul(w)?)?;
            let t = if k <= bias { TMIN } else if k >= bias + TMAX { TMAX } else { k - bias };
            if d < t {
                break;
            }
            w = w.checked_mul(BASE - t)?;
            k += BASE;
        }
        let len = out.len() as u32 + 1;
        bias = adapt(i - oldi, len, oldi == 0);
        n = n.checked_add(i / len)?;
        i %= len;
        out.insert(i as usize, n);
        i += 1;
    }
    out.into_iter().map(char::from_u32).collect()
}

fn is_url_space(c: char) -> bool {
    py::is_space(c)
}

struct Parts<'a> {
    scheme: Option<&'a str>,
    user: Option<&'a str>,
    password: Option<&'a str>,
    host: Option<(&'a str, &'static str)>,
    port: Option<&'a str>,
    path: Option<&'a str>,
    query: Option<&'a str>,
    fragment: Option<&'a str>,
    end: usize,
}

fn run_len(s: &str, ok: impl Fn(char) -> bool) -> usize {
    s.char_indices().find(|(_, c)| !ok(*c)).map(|(i, _)| i).unwrap_or(s.len())
}

fn is_digit_u(c: char) -> bool {
    py::decimal_value(c).is_some()
}

/// pydantic's `url_regex()` matched at the start of the text (every group is optional, so it always matches).
fn url_match(url: &str) -> Parts<'_> {
    let mut pos = 0;
    let mut p = Parts { scheme: None, user: None, password: None, host: None, port: None, path: None, query: None, fragment: None, end: 0 };
    // (?:(?P<scheme>[a-z][a-z0-9+\-.]+)://)?
    {
        let s = &url[pos..];
        let first_ok = s.chars().next().is_some_and(|c| c.is_ascii_alphabetic());
        if first_ok {
            let n = run_len(s, |c| c.is_ascii_alphanumeric() || "+-.".contains(c));
            if n >= 2 && s[n..].starts_with("://") {
                p.scheme = Some(&s[..n]);
                pos += n + 3;
            }
        }
    }
    // (?:(?P<user>[^\s:/]*)(?::(?P<password>[^\s/]*))?@)?
    {
        let s = &url[pos..];
        let l = run_len(s, |c| !is_url_space(c) && c != ':' && c != '/');
        let mut done = false;
        if s[l..].starts_with(':') {
            let pw = &s[l + 1..];
            let m = run_len(pw, |c| !is_url_space(c) && c != '/');
            if let Some(at) = pw[..m].rfind('@') {
                p.user = Some(&s[..l]);
                p.password = Some(&pw[..at]);
                pos += l + 1 + at + 1;
                done = true;
            }
        }
        if !done {
            if let Some(at) = s[..l].rfind('@') {
                p.user = Some(&s[..at]);
                pos += at + 1;
            }
        }
    }
    // the host: ipv4 | ipv6 | domain
    {
        let s = &url[pos..];
        let lookahead_ok = |rest: &str| rest.is_empty() || rest.starts_with(['/', ':', '#', '?']);
        let ipv4 = (|| {
            let mut i = 0;
            for k in 0..4 {
                let n = run_len(&s[i..], is_digit_u);
                let digits = s[i..i + n].chars().count();
                if digits == 0 || digits > 3 {
                    return None;
                }
                i += n;
                if k < 3 {
                    if !s[i..].starts_with('.') {
                        return None;
                    }
                    i += 1;
                }
            }
            if lookahead_ok(&s[i..]) { Some(i) } else { None }
        })();
        let ipv6 = (|| {
            if !s.starts_with('[') {
                return None;
            }
            let hexc = |c: char| c.is_ascii_hexdigit();
            let a = run_len(&s[1..], hexc);
            let mut i = 1 + a;
            if !s[i..].starts_with(':') {
                return None;
            }
            i += 1;
            let b = run_len(&s[i..], |c| hexc(c) || c == ':');
            if b == 0 {
                return None;
            }
            i += b;
            if !s[i..].starts_with(']') {
                return None;
            }
            i += 1;
            if lookahead_ok(&s[i..]) { Some(i) } else { None }
        })();
        if let Some(i) = ipv4 {
            p.host = Some((&s[..i], "ipv4"));
            pos += i;
        } else if let Some(i) = ipv6 {
            p.host = Some((&s[..i], "ipv6"));
            pos += i;
        } else {
            let n = run_len(s, |c| !is_url_space(c) && !"/:?#".contains(c));
            if n > 0 {
                p.host = Some((&s[..n], "domain"));
                pos += n;
            }
        }
    }
    // (?::(?P<port>\d+))?
    {
        let s = &url[pos..];
        if let Some(r) = s.strip_prefix(':') {
            let n = run_len(r, is_digit_u);
            if n > 0 {
                p.port = Some(&r[..n]);
                pos += 1 + n;
            }
        }
    }
    // (?P<path>/[^\s?#]*)?
    {
        let s = &url[pos..];
        if s.starts_with('/') {
            let n = 1 + run_len(&s[1..], |c| !is_url_space(c) && c != '?' && c != '#');
            p.path = Some(&s[..n]);
            pos += n;
        }
    }
    // (?:\?(?P<query>[^\s#]*))?
    {
        let s = &url[pos..];
        if let Some(r) = s.strip_prefix('?') {
            let n = run_len(r, |c| !is_url_space(c) && c != '#');
            p.query = Some(&r[..n]);
            pos += 1 + n;
        }
    }
    // (?:#(?P<fragment>[^\s#]*))?
    {
        let s = &url[pos..];
        if let Some(r) = s.strip_prefix('#') {
            let n = run_len(r, |c| !is_url_space(c) && c != '#');
            p.fragment = Some(&r[..n]);
            pos += 1 + n;
        }
    }
    p.end = pos;
    p
}

fn ascii_chunk_ok(l: &str) -> bool {
    let b = l.as_bytes();
    let edge = |c: u8| c == b'_' || c.is_ascii_alphanumeric();
    !b.is_empty() && b.len() <= 63 && edge(b[0]) && edge(b[b.len() - 1]) && b.iter().all(|c| edge(*c) || *c == b'-')
}

/// `ascii_domain_regex().fullmatch(host)`: `None` when it does not match, else the `tld` group.
fn ascii_domain(host: &str) -> Option<Option<String>> {
    let h = host.strip_suffix('.').unwrap_or(host);
    let labels: Vec<&str> = h.split('.').collect();
    if labels.iter().any(|l| l.is_empty()) {
        // a trailing dot was already removed once; `a..b` or a second trailing dot never matches
        return None;
    }
    // the lazy chunk repetition: the last label is the tld when it is 2..63 letters and a chunk comes before it
    let n = labels.len();
    if n >= 2 {
        let last = labels[n - 1];
        if (2..=63).contains(&last.len()) && last.bytes().all(|c| c.is_ascii_alphabetic()) && labels[..n - 1].iter().all(|l| ascii_chunk_ok(l)) {
            return Some(Some(last.to_string()));
        }
    }
    if labels.iter().all(|l| ascii_chunk_ok(l)) { Some(None) } else { None }
}

fn int_chunk_char(c: char) -> bool {
    c == '_' || c.is_ascii_digit() || c.is_ascii_uppercase() || (('a'..='\u{40000}').contains(&c))
}

/// `int_domain_regex().fullmatch(host)`.
fn int_domain(host: &str) -> Option<Option<String>> {
    let h = host.strip_suffix('.').unwrap_or(host);
    let labels: Vec<&str> = h.split('.').collect();
    let chunk_ok = |l: &str| {
        let cs: Vec<char> = l.chars().collect();
        !cs.is_empty() && cs.len() <= 63 && int_chunk_char(cs[0]) && int_chunk_char(cs[cs.len() - 1]) && cs.iter().all(|c| int_chunk_char(*c) || *c == '-')
    };
    if labels.iter().any(|l| l.is_empty()) {
        return None;
    }
    let n = labels.len();
    if n >= 2 {
        let last = labels[n - 1];
        let letters = last.chars().count();
        let tld_letters = (2..=63).contains(&letters) && last.chars().all(|c| c.is_alphabetic());
        let tld_xn = last.to_ascii_lowercase().starts_with("xn--") && (2..=63).contains(&(last.len() - 4)) && last[4..].chars().all(|c| c == '_' || c == '-' || c.is_ascii_alphanumeric());
        if (tld_letters || tld_xn) && labels[..n - 1].iter().all(|l| chunk_ok(l)) {
            return Some(Some(last.to_string()));
        }
    }
    if labels.iter().all(|l| chunk_ok(l)) { Some(None) } else { None }
}

/// Python's `str.encode('idna')` (IDNA 2003): nameprep approximated by NFKC and lower case, then Punycode.
fn idna2003(host: &str) -> Option<String> {
    let mut out = Vec::new();
    let trailing = host.ends_with('.');
    let h = if trailing { &host[..host.len() - 1] } else { host };
    for label in h.split('.') {
        let l = if label.is_ascii() { label.to_string() } else { format!("xn--{}", punycode_encode(&py::lower(&label.nfkc().collect::<String>()))?) };
        if l.is_empty() || l.len() > 63 {
            return None;
        }
        out.push(l);
    }
    let mut s = out.join(".");
    if trailing {
        s.push('.');
    }
    Some(s)
}

/// `HttpUrl.validate` after `str_validator`: the URL as given (stripped), or rebuilt for an international domain.
pub fn http_url(value: &str) -> Result<String, Kind> {
    let url = py::strip(value);
    let n = url.chars().count();
    if n < 1 {
        return Err(pyd::min_length(1));
    }
    if n > 2083 {
        return Err(pyd::max_length(2083));
    }
    let p = url_match(url);
    let Some(scheme) = p.scheme else { return Err(pyd::url_scheme()) };
    let lower = scheme.to_ascii_lowercase();
    if lower != "http" && lower != "https" {
        return Err(pyd::url_scheme_not_permitted());
    }
    let default_port = if scheme == "http" { "80" } else { "443" };
    let port = p.port.filter(|s| !s.is_empty()).unwrap_or(default_port);
    if py::int_str(port).and_then(|v| v.to_i64()).is_none_or(|v| v > 65_535) {
        return Err(pyd::url_port());
    }
    let Some((host, kind)) = p.host else { return Err(pyd::url_host()) };
    let mut rebuild_host = None;
    if kind == "domain" {
        let (tld, international) = match ascii_domain(host) {
            Some(Some(t)) => (Some(t), false),
            Some(None) => (int_domain(host).flatten(), true),
            None => match int_domain(host) {
                Some(t) => (t, true),
                None => return Err(pyd::url_host()),
            },
        };
        if tld.is_none() {
            return Err(pyd::url_host_tld());
        }
        if international {
            match idna2003(host) {
                Some(h) => rebuild_host = Some(h),
                None => {
                    return Err(Kind {
                        msg: "encoding with 'idna' codec failed (UnicodeError: label empty or too long)".into(),
                        typ: "value_error.unicode".into(),
                        ctx: None,
                        ctx_set: false,
                    });
                }
            }
        }
    }
    if p.end != url.len() {
        return Err(pyd::url_extra(&url[p.end..]));
    }
    let Some(h) = rebuild_host else { return Ok(url.to_string()) };
    // AnyUrl.build
    let mut out = format!("{scheme}://");
    let user = p.user.filter(|u| !u.is_empty());
    let password = p.password.filter(|u| !u.is_empty());
    if let Some(u) = user {
        out.push_str(u);
    }
    if let Some(pw) = password {
        out.push(':');
        out.push_str(pw);
    }
    if user.is_some() || password.is_some() {
        out.push('@');
    }
    out.push_str(&h);
    if port != default_port {
        out.push(':');
        out.push_str(port);
    }
    if let Some(path) = p.path.filter(|s| !s.is_empty()) {
        out.push_str(path);
    }
    if let Some(q) = p.query.filter(|s| !s.is_empty()) {
        out.push('?');
        out.push_str(q);
    }
    if let Some(f) = p.fragment.filter(|s| !s.is_empty()) {
        out.push('#');
        out.push_str(f);
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn emails() {
        assert_eq!(email_str("Jake@Example.COM").as_deref(), Some("Jake@example.com"));
        assert_eq!(email_str("John <j@ex.io>").as_deref(), Some("j@ex.io"));
        assert!(email_str("a@b").is_none());
        assert!(email_str("a@@b.com").is_none());
        assert!(email_str("a@b.c1").is_none());
        assert!(email_str("a.@b.com").is_none());
    }

    #[test]
    fn urls() {
        assert!(http_url("https://example.com/a.png").is_ok());
        assert_eq!(http_url("ftp://x.com").unwrap_err().typ, "value_error.url.scheme");
        assert_eq!(http_url("example.com").unwrap_err().msg, "invalid or missing URL scheme");
        assert_eq!(http_url("http://localhost").unwrap_err().msg, "URL host invalid, top level domain required");
        assert_eq!(http_url("http://1.2.3.4/x").unwrap(), "http://1.2.3.4/x");
        assert_eq!(http_url("http://x.com/a b").unwrap_err().msg, "URL invalid, extra characters found after valid URL: ' b'");
        assert_eq!(punycode_encode("münchen").unwrap(), "mnchen-3ya");
    }
}
