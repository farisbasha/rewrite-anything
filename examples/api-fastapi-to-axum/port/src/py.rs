//! Python 3.9 semantics the original's libraries rely on: `str.isspace()`, `str.strip()`, `int(str)` (Unicode decimal
//! digits, underscores), `repr(float)` and `repr(str)`, and `urllib.parse.quote`.

/// `str.isspace()`: the Unicode White_Space characters plus the ASCII information separators 0x1c..0x1f.
pub fn is_space(c: char) -> bool {
    matches!(c, '\x1c'..='\x1f') || c.is_whitespace()
}

/// `str.strip()` without arguments.
pub fn strip(s: &str) -> &str {
    s.trim_matches(is_space)
}

/// The first code point of each run of ten Unicode decimal digits (general category Nd, Unicode 13 as in Python 3.9).
const ND_ZEROS: &[u32] = &[
    0x30, 0x660, 0x6F0, 0x7C0, 0x966, 0x9E6, 0xA66, 0xAE6, 0xB66, 0xBE6, 0xC66, 0xCE6, 0xD66, 0xDE6, 0xE50, 0xED0, 0xF20,
    0x1040, 0x1090, 0x17E0, 0x1810, 0x1946, 0x19D0, 0x1A80, 0x1A90, 0x1B50, 0x1BB0, 0x1C40, 0x1C50, 0xA620, 0xA8D0,
    0xA900, 0xA9D0, 0xA9F0, 0xAA50, 0xABF0, 0xFF10, 0x104A0, 0x10D30, 0x11066, 0x110F0, 0x11136, 0x111D0, 0x112F0,
    0x11450, 0x114D0, 0x11650, 0x116C0, 0x11730, 0x118E0, 0x11950, 0x11C50, 0x11D50, 0x11DA0, 0x16A60, 0x16B50,
    0x1D7CE, 0x1D7D8, 0x1D7E2, 0x1D7EC, 0x1D7F6, 0x1E140, 0x1E2F0, 0x1E950, 0x1FBF0,
];

/// `str.isdecimal()` for one character, with its value.
pub fn decimal_value(c: char) -> Option<u32> {
    let cp = c as u32;
    ND_ZEROS.iter().find(|z| cp >= **z && cp < **z + 10).map(|z| cp - z)
}

/// A Python int as `str(int)` prints it.
#[derive(Clone, Debug, PartialEq)]
pub struct PyInt {
    pub neg: bool,
    /// ASCII digits without leading zeros ("0" for zero).
    pub digits: String,
}

impl PyInt {
    pub fn text(&self) -> String {
        if self.neg && self.digits != "0" { format!("-{}", self.digits) } else { self.digits.clone() }
    }
    /// The value when it fits a PostgreSQL `bigint` (asyncpg refuses a larger one).
    pub fn to_i64(&self) -> Option<i64> {
        let t = self.text();
        t.parse::<i64>().ok()
    }
    /// `self >= n` for a small n.
    pub fn ge(&self, n: i64) -> bool {
        match self.to_i64() {
            Some(v) => v >= n,
            None => !self.neg,
        }
    }
}

/// `int(s)` for a string, base 10: surrounding whitespace, a sign, Unicode decimal digits with single underscores
/// between them. `None` is the `ValueError`.
pub fn int_str(s: &str) -> Option<PyInt> {
    let t = strip(s);
    let (neg, body) = match t.chars().next() {
        Some('-') => (true, &t[1..]),
        Some('+') => (false, &t[1..]),
        _ => (false, t),
    };
    if body.is_empty() || body.starts_with('_') || body.ends_with('_') || body.contains("__") {
        return None;
    }
    let mut digits = String::new();
    for c in body.chars() {
        if c == '_' {
            continue;
        }
        let d = decimal_value(c)?;
        digits.push(char::from_digit(d, 10)?);
    }
    let trimmed = digits.trim_start_matches('0');
    let digits = if trimmed.is_empty() { "0".to_string() } else { trimmed.to_string() };
    Some(PyInt { neg, digits })
}

/// `repr(float)` (Python's shortest round-trip form: `1e+16`, `1e-05`, `0.0001`, `100.0`, `inf`, `nan`).
pub fn float_repr(x: f64) -> String {
    if x.is_nan() {
        return "nan".into();
    }
    if x.is_infinite() {
        return if x > 0.0 { "inf".into() } else { "-inf".into() };
    }
    let sign = if x.is_sign_negative() { "-" } else { "" };
    let a = x.abs();
    if a == 0.0 {
        return format!("{sign}0.0");
    }
    // Rust's `{:e}` is the shortest round-trip digit string as well: "d.ddddde-N".
    let e = format!("{a:e}");
    let (mant, exp) = e.split_once('e').unwrap_or((&e, "0"));
    let exp: i32 = exp.parse().unwrap_or(0);
    let digits: String = mant.chars().filter(|c| c.is_ascii_digit()).collect();
    let decpt = exp + 1;
    let n = digits.len() as i32;
    if decpt <= -4 || decpt > 16 {
        let (first, rest) = digits.split_at(1);
        let m = if rest.is_empty() { first.to_string() } else { format!("{first}.{rest}") };
        let es = if exp < 0 { '-' } else { '+' };
        return format!("{sign}{m}e{es}{:02}", exp.abs());
    }
    if decpt <= 0 {
        format!("{sign}0.{}{digits}", "0".repeat((-decpt) as usize))
    } else if decpt < n {
        format!("{sign}{}.{}", &digits[..decpt as usize], &digits[decpt as usize..])
    } else {
        format!("{sign}{digits}{}.0", "0".repeat((decpt - n) as usize))
    }
}

/// `repr(str)`: single quotes unless the text has a single quote and no double quote; backslash escapes for the
/// quote, the backslash, `\t`, `\n`, `\r` and the characters Python does not print.
pub fn str_repr(s: &str) -> String {
    let q = if s.contains('\'') && !s.contains('"') { '"' } else { '\'' };
    let mut out = String::new();
    out.push(q);
    for c in s.chars() {
        match c {
            '\\' => out.push_str("\\\\"),
            '\t' => out.push_str("\\t"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            c if c == q => {
                out.push('\\');
                out.push(c);
            }
            c if printable(c) => out.push(c),
            c => {
                let cp = c as u32;
                if cp < 0x100 {
                    out.push_str(&format!("\\x{cp:02x}"));
                } else if cp < 0x10000 {
                    out.push_str(&format!("\\u{cp:04x}"));
                } else {
                    out.push_str(&format!("\\U{cp:08x}"));
                }
            }
        }
    }
    out.push(q);
    out
}

fn printable(c: char) -> bool {
    if c == ' ' {
        return true;
    }
    !(c.is_control() || c.is_whitespace() || matches!(c as u32, 0xAD | 0x600..=0x605 | 0x200B..=0x200F | 0x202A..=0x202E | 0x2060..=0x2064 | 0xFEFF | 0xE000..=0xF8FF))
}

/// `urllib.parse.quote(s, safe)`: UTF-8, then every byte outside the unreserved set and `safe` as `%XX`.
pub fn quote(s: &str, safe: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        let c = b as char;
        if c.is_ascii_alphanumeric() || "_.-~".contains(c) || (b < 0x80 && safe.contains(c)) {
            out.push(c);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

/// Bytes as Starlette decodes header values: latin-1.
pub fn latin1(b: &[u8]) -> String {
    b.iter().map(|&x| x as char).collect()
}

/// `urllib.parse.unquote`: `%XX` runs decoded as UTF-8 with replacement characters.
pub fn unquote(s: &str) -> String {
    String::from_utf8_lossy(&percent_encoding::percent_decode_str(s).collect::<Vec<u8>>()).into_owned()
}

/// Starlette's `QueryParams`: `parse_qsl(qs, keep_blank_values=True)` over the latin-1 query string; `.get` is the
/// last value of a name.
pub fn query_get(query: Option<&str>, name: &str) -> Option<String> {
    let q = query?;
    let mut found = None;
    for part in q.split('&') {
        if part.is_empty() {
            continue;
        }
        let (k, v) = part.split_once('=').unwrap_or((part, ""));
        if unquote(&k.replace('+', " ")) == name {
            found = Some(unquote(&v.replace('+', " ")));
        }
    }
    found
}

/// Python's `json.dumps(s)` with `ensure_ascii=True` (PyJWT's payload): non-ASCII as `\uXXXX`, surrogate pairs above
/// the BMP.
pub fn json_ascii_str(s: &str) -> String {
    let mut out = String::from("\"");
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            '\x08' => out.push_str("\\b"),
            '\x0c' => out.push_str("\\f"),
            ' '..='~' => out.push(c),
            c => {
                let mut buf = [0u16; 2];
                for u in c.encode_utf16(&mut buf) {
                    out.push_str(&format!("\\u{:04x}", u));
                }
            }
        }
    }
    out.push('"');
    out
}

/// Python's `str.lower()`.
pub fn lower(s: &str) -> String {
    s.to_lowercase()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn floats() {
        assert_eq!(float_repr(1.5), "1.5");
        assert_eq!(float_repr(1e16), "1e+16");
        assert_eq!(float_repr(1e15), "1000000000000000.0");
        assert_eq!(float_repr(0.0001), "0.0001");
        assert_eq!(float_repr(0.00001), "1e-05");
        assert_eq!(float_repr(100.0), "100.0");
        assert_eq!(float_repr(-0.0), "-0.0");
        assert_eq!(float_repr(123456789012345678.0), "1.2345678901234568e+17");
    }

    #[test]
    fn ints() {
        assert_eq!(int_str(" 1_000 ").unwrap().text(), "1000");
        assert_eq!(int_str("-0").unwrap().text(), "0");
        assert!(int_str("1__0").is_none());
        assert!(int_str("").is_none());
        assert_eq!(int_str("\u{661}\u{662}").unwrap().text(), "12");
    }
}
