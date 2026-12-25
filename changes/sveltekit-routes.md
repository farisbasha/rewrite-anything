---
type: feature
---
`rwa routes` reads SvelteKit projects: `src/routes` pages (groups, `[[optional]]`, `[id=matcher]`, `[...rest]`, layout
chains with `@` resets, prerender/ssr options, load and form actions, script-only pages) and `+server` endpoints with
their verbs, so `--openapi` and `--requests` work for a SvelteKit backend. Routes that SvelteKit would reject as
conflicting, page options that are not literals, `extensions` / mdsvex and a non-string `kit.files.routes` are warnings
with their line. Plan gap checks no longer report `user-[id]` or `[[lang]]` routes as unmapped.
