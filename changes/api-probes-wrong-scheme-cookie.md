---
type: fix
---
API probes: `auth-wrong-scheme` is no longer made for a credential with no scheme word, such as a `Cookie` or a bare token. It sent the original request again, took a `maxPerRequest` slot from a real probe, and its detail ("cookie uses the scheme Bearer") named a change that was not made. Proofs that send a cookie get fewer probes of this kind and room for the next kinds (#1189).
