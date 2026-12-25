---
type: feature
---
`rwa routes` reads Nuxt 3 and 4 projects: `pages/` (index, `[id]`, `[...slug]`, `[[opt]]`, groups, nested parent pages,
layouts, literal `definePageMeta` path and alias, `routeRules` merged the way Nitro merges them) and `server/api` /
`server/routes` endpoints with the verb and environment from Nitro's file suffixes, so `--openapi` and `--requests` work
for a Nuxt backend. What it cannot read as a literal (an `ssr` expression, a computed alias, layers) is a warning with
its line, never a guess.
