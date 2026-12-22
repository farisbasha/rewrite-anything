---
when: phase=port|fix, mode=api, area=auth
level: must
check: review
evidence: examples/api-fastapi-to-axum/port/src/auth.rs
---
# The original's token and passwords in Rust

| id | The original | Rust | Why |
|---|---|---|---|
| auth.01 | `Authorization` (surrounding blanks removed by h11) split on one space must give exactly `Token` and the token; else 403 `unsupported authorization type`; missing or empty: 403 `authentication required` where required, anonymous where optional | compare the split by hand; never accept `Bearer` | `fapi/36-44`. |
| auth.02 | A bad token or an unknown user is 403 `could not validate credentials`, on public routes too | no fallback to anonymous once a header is there | `fapi/43`. |
| auth.03 | PyJWT 2.4: HS256, header `{"alg":"HS256","typ":"JWT"}`, payload `{"username", "exp", "sub": "access"}` in that order, `json.dumps` with `ensure_ascii`; decoding is base64url with the padding added back, lenient like `binascii` | build the JSON text by hand; HMAC-SHA256 | The token text is compared byte for byte. |
| auth.04 | passlib bcrypt (cost 12) of the stored salt (`bcrypt.gensalt()` text, 29 characters) followed by the password; a NUL byte raises (500) | `bcrypt` crate over the same bytes | bcrypt reads 72 bytes: with the salt in front only the password's first 43 bytes count (`fapi/21`, the planted `salt-not-prefixed` in DEFECTS.md). |

Calibrated: PyJWT 2.4.0, passlib 1.7.4, bcrypt 3.2.0.
