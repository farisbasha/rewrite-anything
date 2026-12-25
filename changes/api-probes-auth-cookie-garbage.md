---
type: fix
---
API probes: `auth-garbage` on a `Cookie` now keeps every cookie name and makes each value malformed. Before, a cookie with several pairs kept its first pair as if it were a scheme and dropped the rest (#1206). Schemes are matched in any case, so `bearer x` becomes `Token x` and not `Bearer x`, which only changed the case. Any RFC 9110 token, such as `AWS4-HMAC-SHA256`, counts as a scheme. Proofs that send a cookie get different `auth-garbage` probe content, with the same probe ids.
