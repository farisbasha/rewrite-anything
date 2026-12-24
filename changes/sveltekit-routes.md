---
type: feature
---
`rwa routes` reads SvelteKit projects: `src/routes` pages (groups, `[[optional]]`, `[id=matcher]`, `[...rest]`, layout
chains with `@` resets, prerender/ssr options, load and form actions) and `+server` endpoints with their verbs, so
`--openapi` and `--requests` work for a SvelteKit backend.
