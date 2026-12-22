//! `app/services/jwt.py` on PyJWT 2.4 (HS256, payload `{"username", "exp", "sub": "access"}`, one week) and
//! `app/services/security.py` on passlib 1.7.4 with bcrypt 3.2 (a stored `bcrypt.gensalt()` salt in front of the
//! password, then a `$2b$12$` hash; a NUL byte is a `PasswordValueError`).

use crate::pyjson::{self, PyVal};
use crate::{py, pyd};
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use hmac::{Hmac, Mac};
use sha2::Sha256;

type HmacSha256 = Hmac<Sha256>;

const WEEK: i64 = 60 * 24 * 7 * 60;

pub fn secret() -> String {
    std::env::var("SECRET_KEY").unwrap_or_default()
}

fn sign(input: &[u8], key: &str) -> Vec<u8> {
    let mut mac = HmacSha256::new_from_slice(key.as_bytes()).expect("hmac key");
    mac.update(input);
    mac.finalize().into_bytes().to_vec()
}

/// `create_access_token_for_user`: the header JSON with sorted keys, the payload as `json.dumps` writes it.
pub fn token_for(username: &str) -> String {
    let exp = chrono::Utc::now().timestamp() + WEEK;
    let header = URL_SAFE_NO_PAD.encode(br#"{"alg":"HS256","typ":"JWT"}"#);
    let payload = format!(r#"{{"username":{},"exp":{exp},"sub":"access"}}"#, py::json_ascii_str(username));
    let payload = URL_SAFE_NO_PAD.encode(payload.as_bytes());
    let input = format!("{header}.{payload}");
    let sig = URL_SAFE_NO_PAD.encode(sign(input.as_bytes(), &secret()));
    format!("{input}.{sig}")
}

/// `base64url_decode`: `=` padding from the length, then `base64.urlsafe_b64decode`, which skips characters outside
/// the alphabet.
fn b64url(seg: &[u8]) -> Option<Vec<u8>> {
    let mut v = seg.to_vec();
    let rem = v.len() % 4;
    if rem > 0 {
        v.extend(std::iter::repeat_n(b'=', 4 - rem));
    }
    a2b_base64(&v)
}

/// `binascii.a2b_base64` (not strict) after the urlsafe translation.
fn a2b_base64(input: &[u8]) -> Option<Vec<u8>> {
    let mut out = Vec::new();
    let (mut quad, mut left, mut pads) = (0u8, 0u32, 0u8);
    for &c in input {
        if c == b'=' {
            if quad >= 2 {
                pads += 1;
                if quad + pads >= 4 {
                    return Some(out);
                }
            }
            continue;
        }
        let v = match c {
            b'A'..=b'Z' => c - b'A',
            b'a'..=b'z' => c - b'a' + 26,
            b'0'..=b'9' => c - b'0' + 52,
            b'-' => 62,
            b'_' => 63,
            _ => continue,
        } as u32;
        pads = 0;
        match quad {
            0 => {
                quad = 1;
                left = v;
            }
            1 => {
                quad = 2;
                out.push(((left << 2) | (v >> 4)) as u8);
                left = v & 0x0f;
            }
            2 => {
                quad = 3;
                out.push(((left << 4) | (v >> 2)) as u8);
                left = v & 0x03;
            }
            _ => {
                quad = 0;
                out.push(((left << 6) | v) as u8);
                left = 0;
            }
        }
    }
    if quad != 0 { None } else { Some(out) }
}

/// `get_username_from_token`: `None` for every failure (the original answers 403 "could not validate credentials").
pub fn username_from_token(token: &str) -> Option<String> {
    let jwt = token.as_bytes();
    let dot = jwt.iter().rposition(|b| *b == b'.')?;
    let (signing_input, crypto) = (&jwt[..dot], &jwt[dot + 1..]);
    let first = signing_input.iter().position(|b| *b == b'.')?;
    let (header_seg, payload_seg) = (&signing_input[..first], &signing_input[first + 1..]);
    let header = pyjson::loads_bytes(&b64url(header_seg)?).ok()?;
    if !matches!(header, PyVal::Dict(_)) {
        return None;
    }
    let payload_bytes = b64url(payload_seg)?;
    let signature = b64url(crypto)?;
    if header.get("alg").and_then(|a| if let PyVal::Str(s) = a { Some(s.as_str()) } else { None }) != Some("HS256") {
        return None;
    }
    let mut mac = HmacSha256::new_from_slice(secret().as_bytes()).ok()?;
    mac.update(signing_input);
    mac.verify_slice(&signature).ok()?;
    let payload = pyjson::loads_bytes(&payload_bytes).ok()?;
    if !matches!(payload, PyVal::Dict(_)) {
        return None;
    }
    if let Some(exp) = payload.get("exp") {
        let exp = match exp {
            PyVal::Int(i) => i.to_i64()?,
            PyVal::Float(f) if f.is_finite() => f.trunc() as i64,
            _ => return None,
        };
        if exp <= chrono::Utc::now().timestamp() {
            return None;
        }
    }
    match payload.get("username")? {
        PyVal::None => None,
        v => pyd::str_validator(v).ok(),
    }
}

/// bcrypt's base-64 alphabet.
const BCRYPT_B64: &[u8] = b"./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/// `bcrypt.gensalt().decode()`: `$2b$12$` and 16 random bytes in bcrypt's base 64 (22 characters).
pub fn gensalt() -> String {
    let mut raw = [0u8; 16];
    getrandom::fill(&mut raw).expect("random salt");
    let mut out = String::from("$2b$12$");
    let mut bits: u32 = 0;
    let mut nbits = 0;
    for b in raw {
        bits = (bits << 8) | b as u32;
        nbits += 8;
        while nbits >= 6 {
            nbits -= 6;
            out.push(BCRYPT_B64[((bits >> nbits) & 63) as usize] as char);
        }
    }
    if nbits > 0 {
        out.push(BCRYPT_B64[((bits << (6 - nbits)) & 63) as usize] as char);
    }
    out
}

/// The bytes passlib hashes: the stored salt and the password, as UTF-8.
fn secret_bytes(salted: &str) -> &[u8] {
    salted.as_bytes()
}

/// `pwd_context.hash(salt + password)`; `None` is passlib's error for a NUL byte (an unhandled exception, 500).
pub fn hash_password(salted: &str) -> Option<String> {
    if salted.contains('\0') {
        return None;
    }
    bcrypt::hash(secret_bytes(salted), 12).ok()
}

/// `pwd_context.verify(salt + password, hashed)`; `Err` is passlib's NUL error.
pub fn verify_password(salted: &str, hashed: &str) -> Result<bool, ()> {
    if salted.contains('\0') {
        return Err(());
    }
    Ok(bcrypt::verify(secret_bytes(salted), hashed).unwrap_or(false))
}
