---
type: fix
---
`rwa pr ready`: a pack's "Not covered" line holding `$'`, `$&` or `$1` (an argon2 hash prefix, for example) is copied into the pull request body as written; it used to pull other parts of the template into the body.
