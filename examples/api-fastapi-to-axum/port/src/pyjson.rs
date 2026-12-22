//! `json.loads(body)` as Starlette's `Request.json()` calls it (CPython 3.9's C scanner, Modules/_json.c, and
//! Lib/json/decoder.py): the encoding guessed from the first bytes, Python values (`NaN`, `Infinity`, big integers,
//! duplicate keys where the last value wins), and the `JSONDecodeError` message and position for every failure.

use crate::py;

#[derive(Clone, Debug)]
pub enum PyVal {
    None,
    Bool(bool),
    Int(py::PyInt),
    Float(f64),
    Str(String),
    List(Vec<PyVal>),
    /// A dict in insertion order; a repeated key keeps its first place and takes the last value.
    Dict(Vec<(String, PyVal)>),
}

impl PyVal {
    pub fn get(&self, key: &str) -> Option<&PyVal> {
        match self {
            PyVal::Dict(items) => items.iter().find(|(k, _)| k == key).map(|(_, v)| v),
            _ => None,
        }
    }
}

pub fn dict_insert(items: &mut Vec<(String, PyVal)>, key: String, val: PyVal) {
    if let Some(slot) = items.iter_mut().find(|(k, _)| *k == key) {
        slot.1 = val;
    } else {
        items.push((key, val));
    }
}

/// `json.JSONDecodeError`: the message without the position suffix, the document and the position in code points.
#[derive(Debug)]
pub struct DecodeError {
    pub msg: &'static str,
    pub doc: String,
    pub pos: usize,
    pub lineno: usize,
    pub colno: usize,
}

impl DecodeError {
    fn new(msg: &'static str, doc: &[char], pos: usize) -> Self {
        let before = &doc[..pos.min(doc.len())];
        let lineno = before.iter().filter(|c| **c == '\n').count() + 1;
        let colno = match before.iter().rposition(|c| *c == '\n') {
            Some(i) => pos - i,
            None => pos + 1,
        };
        DecodeError { msg, doc: doc.iter().collect(), pos, lineno, colno }
    }
    /// `str(e)`.
    pub fn text(&self) -> String {
        format!("{}: line {} column {} (char {})", self.msg, self.lineno, self.colno, self.pos)
    }
}

pub enum BodyError {
    /// `json.JSONDecodeError`: FastAPI answers 422 with it.
    Json(DecodeError),
    /// Any other exception while parsing (a `UnicodeDecodeError`, a `RecursionError`): FastAPI answers 400.
    Other,
}

enum E {
    /// `StopIteration(idx)`: "Expecting value" at idx once it reaches `raw_decode`.
    Stop(usize),
    Dec(&'static str, usize),
    Deep,
}

/// Nesting deeper than this hits Python's recursion limit inside FastAPI's call stack (a `RecursionError`, 400).
const MAX_DEPTH: usize = 950;

struct Scanner<'a> {
    s: &'a [char],
}

fn is_ws(c: char) -> bool {
    matches!(c, ' ' | '\t' | '\n' | '\r')
}

impl Scanner<'_> {
    fn n(&self) -> usize {
        self.s.len()
    }

    fn skip_ws(&self, mut i: usize) -> usize {
        while i < self.n() && is_ws(self.s[i]) {
            i += 1;
        }
        i
    }

    fn lit(&self, idx: usize, word: &str) -> bool {
        word.chars().enumerate().all(|(k, c)| self.s.get(idx + k) == Some(&c))
    }

    fn scan_once(&self, idx: usize, depth: usize) -> Result<(PyVal, usize), E> {
        let n = self.n();
        if idx >= n {
            return Err(E::Stop(idx));
        }
        match self.s[idx] {
            '"' => return self.scanstring(idx + 1).map(|(s, e)| (PyVal::Str(s), e)),
            '{' => {
                if depth >= MAX_DEPTH {
                    return Err(E::Deep);
                }
                return self.parse_object(idx + 1, depth + 1);
            }
            '[' => {
                if depth >= MAX_DEPTH {
                    return Err(E::Deep);
                }
                return self.parse_array(idx + 1, depth + 1);
            }
            'n' if idx + 3 < n && self.lit(idx + 1, "ull") => return Ok((PyVal::None, idx + 4)),
            't' if idx + 3 < n && self.lit(idx + 1, "rue") => return Ok((PyVal::Bool(true), idx + 4)),
            'f' if idx + 4 < n && self.lit(idx + 1, "alse") => return Ok((PyVal::Bool(false), idx + 5)),
            'N' if idx + 2 < n && self.lit(idx + 1, "aN") => return Ok((PyVal::Float(f64::NAN), idx + 3)),
            'I' if idx + 7 < n && self.lit(idx + 1, "nfinity") => return Ok((PyVal::Float(f64::INFINITY), idx + 8)),
            '-' if idx + 8 < n && self.lit(idx + 1, "Infinity") => {
                return Ok((PyVal::Float(f64::NEG_INFINITY), idx + 9));
            }
            _ => {}
        }
        self.match_number(idx)
    }

    fn digit(&self, i: usize) -> bool {
        self.s.get(i).is_some_and(|c| c.is_ascii_digit())
    }

    fn match_number(&self, start: usize) -> Result<(PyVal, usize), E> {
        let s = self.s;
        let end_idx = self.n() - 1;
        let mut idx = start;
        if s[idx] == '-' {
            idx += 1;
            if idx > end_idx {
                return Err(E::Stop(start));
            }
        }
        if ('1'..='9').contains(&s[idx]) {
            idx += 1;
            while idx <= end_idx && self.digit(idx) {
                idx += 1;
            }
        } else if s[idx] == '0' {
            idx += 1;
        } else {
            return Err(E::Stop(start));
        }
        let mut is_float = false;
        if idx < end_idx && s[idx] == '.' && self.digit(idx + 1) {
            is_float = true;
            idx += 2;
            while idx <= end_idx && self.digit(idx) {
                idx += 1;
            }
        }
        if idx < end_idx && (s[idx] == 'e' || s[idx] == 'E') {
            let e_start = idx;
            idx += 1;
            if idx < end_idx && (s[idx] == '-' || s[idx] == '+') {
                idx += 1;
            }
            while idx <= end_idx && self.digit(idx) {
                idx += 1;
            }
            if self.digit(idx - 1) {
                is_float = true;
            } else {
                idx = e_start;
            }
        }
        let text: String = s[start..idx].iter().collect();
        if is_float {
            Ok((PyVal::Float(text.parse::<f64>().unwrap_or(f64::NAN)), idx))
        } else {
            Ok((PyVal::Int(py::int_str(&text).unwrap_or(py::PyInt { neg: false, digits: "0".into() })), idx))
        }
    }

    fn hex4(&self, from: usize) -> Option<u32> {
        let mut v = 0u32;
        for i in from..from + 4 {
            v = (v << 4) | self.s.get(i)?.to_digit(16)?;
        }
        Some(v)
    }

    /// `scanstring_unicode`: `end` is the index after the opening quote.
    fn scanstring(&self, end0: usize) -> Result<(String, usize), E> {
        let s = self.s;
        let len = self.n();
        let begin = end0 - 1;
        let mut end = end0;
        let mut out = String::new();
        loop {
            let mut next = end;
            let mut c = None;
            while next < len {
                let d = s[next];
                if d == '"' || d == '\\' {
                    c = Some(d);
                    break;
                }
                if (d as u32) <= 0x1f {
                    return Err(E::Dec("Invalid control character at", next));
                }
                next += 1;
            }
            out.extend(&s[end..next]);
            match c {
                Some('"') => return Ok((out, next + 1)),
                Some(_) => {}
                None => return Err(E::Dec("Unterminated string starting at", begin)),
            }
            next += 1;
            if next == len {
                return Err(E::Dec("Unterminated string starting at", begin));
            }
            let c = s[next];
            if c != 'u' {
                end = next + 1;
                let ch = match c {
                    '"' => '"',
                    '\\' => '\\',
                    '/' => '/',
                    'b' => '\x08',
                    'f' => '\x0c',
                    'n' => '\n',
                    'r' => '\r',
                    't' => '\t',
                    _ => return Err(E::Dec("Invalid \\escape", end - 2)),
                };
                out.push(ch);
            } else {
                next += 1;
                end = next + 4;
                if end >= len {
                    return Err(E::Dec("Invalid \\uXXXX escape", next - 1));
                }
                let Some(mut cp) = self.hex4(next) else {
                    return Err(E::Dec("Invalid \\uXXXX escape", end - 5));
                };
                if (0xD800..0xDC00).contains(&cp) && end + 6 < len && s[end] == '\\' && s[end + 1] == 'u' {
                    let end2 = end + 6;
                    let Some(c2) = self.hex4(end + 2) else {
                        return Err(E::Dec("Invalid \\uXXXX escape", end2 - 5));
                    };
                    if (0xDC00..0xE000).contains(&c2) {
                        cp = 0x10000 + (((cp - 0xD800) << 10) | (c2 - 0xDC00));
                        end = end2;
                    }
                }
                // A lone surrogate cannot live in a Rust string; Python keeps it (and fails later writing it out).
                out.push(char::from_u32(cp).unwrap_or('\u{FFFD}'));
            }
        }
    }

    fn parse_object(&self, idx0: usize, depth: usize) -> Result<(PyVal, usize), E> {
        let s = self.s;
        let n = self.n();
        let mut items: Vec<(String, PyVal)> = Vec::new();
        let mut idx = self.skip_ws(idx0);
        if idx >= n || s[idx] != '}' {
            loop {
                if idx >= n || s[idx] != '"' {
                    return Err(E::Dec("Expecting property name enclosed in double quotes", idx));
                }
                let (key, next) = self.scanstring(idx + 1)?;
                idx = self.skip_ws(next);
                if idx >= n || s[idx] != ':' {
                    return Err(E::Dec("Expecting ':' delimiter", idx));
                }
                idx = self.skip_ws(idx + 1);
                let (val, next) = self.scan_once(idx, depth)?;
                dict_insert(&mut items, key, val);
                idx = self.skip_ws(next);
                if idx < n && s[idx] == '}' {
                    break;
                }
                if idx >= n || s[idx] != ',' {
                    return Err(E::Dec("Expecting ',' delimiter", idx));
                }
                idx = self.skip_ws(idx + 1);
            }
        }
        Ok((PyVal::Dict(items), idx + 1))
    }

    fn parse_array(&self, idx0: usize, depth: usize) -> Result<(PyVal, usize), E> {
        let s = self.s;
        let n = self.n();
        let mut items = Vec::new();
        let mut idx = self.skip_ws(idx0);
        if idx >= n || s[idx] != ']' {
            loop {
                let (val, next) = self.scan_once(idx, depth)?;
                items.push(val);
                idx = self.skip_ws(next);
                if idx < n && s[idx] == ']' {
                    break;
                }
                if idx >= n || s[idx] != ',' {
                    return Err(E::Dec("Expecting ',' delimiter", idx));
                }
                idx = self.skip_ws(idx + 1);
            }
        }
        Ok((PyVal::List(items), idx + 1))
    }
}

/// `JSONDecoder.decode` on an already decoded document.
pub fn loads_str(doc: &[char]) -> Result<PyVal, BodyError> {
    let sc = Scanner { s: doc };
    let idx = sc.skip_ws(0);
    let (val, end) = match sc.scan_once(idx, 0) {
        Ok(v) => v,
        Err(E::Stop(p)) => return Err(BodyError::Json(DecodeError::new("Expecting value", doc, p))),
        Err(E::Dec(m, p)) => return Err(BodyError::Json(DecodeError::new(m, doc, p))),
        Err(E::Deep) => return Err(BodyError::Other),
    };
    let end = sc.skip_ws(end);
    if end != doc.len() {
        return Err(BodyError::Json(DecodeError::new("Extra data", doc, end)));
    }
    Ok(val)
}

/// `json.loads(bytes)`: `json.detect_encoding`, then `bytes.decode(encoding, 'surrogatepass')`.
pub fn loads_bytes(b: &[u8]) -> Result<PyVal, BodyError> {
    let doc = decode(b).ok_or(BodyError::Other)?;
    loads_str(&doc)
}

fn decode(b: &[u8]) -> Option<Vec<char>> {
    let starts = |p: &[u8]| b.starts_with(p);
    if starts(&[0, 0, 0xFE, 0xFF]) {
        return utf32(&b[4..], true);
    }
    if starts(&[0xFF, 0xFE, 0, 0]) {
        return utf32(&b[4..], false);
    }
    if starts(&[0xFE, 0xFF]) {
        return utf16(&b[2..], true);
    }
    if starts(&[0xFF, 0xFE]) {
        return utf16(&b[2..], false);
    }
    if starts(&[0xEF, 0xBB, 0xBF]) {
        return utf8_surrogatepass(&b[3..]);
    }
    if b.len() >= 4 {
        if b[0] == 0 {
            return if b[1] != 0 { utf16(b, true) } else { utf32(b, true) };
        }
        if b[1] == 0 {
            return if b[2] != 0 || b[3] != 0 { utf16(b, false) } else { utf32(b, false) };
        }
    } else if b.len() == 2 {
        if b[0] == 0 {
            return utf16(b, true);
        }
        if b[1] == 0 {
            return utf16(b, false);
        }
    }
    utf8_surrogatepass(b)
}

fn utf8_surrogatepass(b: &[u8]) -> Option<Vec<char>> {
    if let Ok(s) = std::str::from_utf8(b) {
        return Some(s.chars().collect());
    }
    // Encoded surrogates (ED A0..BF xx) pass; any other invalid sequence is a UnicodeDecodeError.
    let mut out = Vec::new();
    let mut rest = b;
    while !rest.is_empty() {
        match std::str::from_utf8(rest) {
            Ok(s) => {
                out.extend(s.chars());
                break;
            }
            Err(e) => {
                let ok = e.valid_up_to();
                out.extend(std::str::from_utf8(&rest[..ok]).ok()?.chars());
                let t = &rest[ok..];
                if t.len() >= 3 && t[0] == 0xED && (0xA0..=0xBF).contains(&t[1]) && (0x80..=0xBF).contains(&t[2]) {
                    out.push('\u{FFFD}');
                    rest = &t[3..];
                } else {
                    return None;
                }
            }
        }
    }
    Some(out)
}

fn utf16(b: &[u8], be: bool) -> Option<Vec<char>> {
    if b.len() % 2 != 0 {
        return None;
    }
    let units = b.chunks(2).map(|p| if be { u16::from_be_bytes([p[0], p[1]]) } else { u16::from_le_bytes([p[0], p[1]]) });
    Some(char::decode_utf16(units).map(|r| r.unwrap_or('\u{FFFD}')).collect())
}

fn utf32(b: &[u8], be: bool) -> Option<Vec<char>> {
    if b.len() % 4 != 0 {
        return None;
    }
    let mut out = Vec::new();
    for p in b.chunks(4) {
        let v = if be { u32::from_be_bytes([p[0], p[1], p[2], p[3]]) } else { u32::from_le_bytes([p[0], p[1], p[2], p[3]]) };
        if v > 0x10FFFF {
            return None;
        }
        out.push(char::from_u32(v).unwrap_or('\u{FFFD}'));
    }
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn err(s: &str) -> String {
        match loads_bytes(s.as_bytes()) {
            Err(BodyError::Json(e)) => e.text(),
            _ => "ok".into(),
        }
    }

    #[test]
    fn messages() {
        assert_eq!(err(""), "Expecting value: line 1 column 1 (char 0)");
        assert_eq!(err("{"), "Expecting property name enclosed in double quotes: line 1 column 2 (char 1)");
        assert_eq!(err("{\"a\" 1}"), "Expecting ':' delimiter: line 1 column 6 (char 5)");
        assert_eq!(err("{\"a\":1,}"), "Expecting property name enclosed in double quotes: line 1 column 8 (char 7)");
        assert_eq!(err("[1,]"), "Expecting value: line 1 column 4 (char 3)");
        assert_eq!(err("[1 2]"), "Expecting ',' delimiter: line 1 column 4 (char 3)");
        assert_eq!(err("{} x"), "Extra data: line 1 column 4 (char 3)");
        assert_eq!(err("\"abc"), "Unterminated string starting at: line 1 column 1 (char 0)");
        assert_eq!(err("\"\\x\""), "Invalid \\escape: line 1 column 2 (char 1)");
        assert_eq!(err("{\n\"a\":}"), "Expecting value: line 2 column 5 (char 6)");
        assert_eq!(err("NaN"), "ok");
    }
}
