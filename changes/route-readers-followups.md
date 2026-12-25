---
type: fix
---
`rwa routes` on Nuxt: a `routeRules` pattern the reader does not match (`/:lang/**`, `**` in the middle) is a warning
instead of being skipped silently, and Nuxt 4 reads the root `server/` folder before `app/server` (a warning names the
one not read). Plan gap checks keep `items:batchGet` and `items:batchDelete` apart instead of reading `:batchGet` as a
parameter.
