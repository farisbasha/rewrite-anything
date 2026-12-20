---
when: phase=port|fix, mode=web
level: should
check: review
evidence: https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/frontend/src/main.jsx
---
# Routes, params, route state and navigation

Written before the port from the React Router 7 documentation (https://reactrouter.com/api/components/Outlet,
https://reactrouter.com/api/hooks/useLocation), the SvelteKit documentation (https://svelte.dev/docs/kit/routing,
https://svelte.dev/docs/kit/configuration, https://svelte.dev/docs/kit/shallow-routing) and the pinned sample. The port confirms or
corrects each row; changes are logged in [PORT-LOG.md](../proof/PORT-LOG.md).

| id | React | Svelte | Why |
|---|---|---|---|
| routing.01 | `<HashRouter>` | `kit.router.type: 'hash'` with `adapter-static` and a `fallback` page | The addresses stay `/#/...`, so links, bookmarks and the flow's addresses are the original's. SvelteKit then turns off SSR and prerendering ("SSR and prerendering are disabled"); links must start with `#/`. |
| routing.02 | A pathless layout route (`<Route element={<App />}>` with `<Outlet />`) | A route group `src/routes/(app)/+layout.svelte` that renders `{@render children()}` where `<Outlet />` was | A group adds no path segment, like a pathless route. |
| routing.03 | `<Route path="*">` outside the layout route | `src/routes/[...rest]/+page.svelte` outside the group, so the group's layout does not wrap it | The original's not-found page has no header or footer; a `+error.svelte` page renders inside the root layout. |
| routing.04 | `path="article/:slug"` with `useParams()` | `src/routes/(app)/article/[slug]/+page.svelte`, read `page.params.slug` from `$app/state` | `page` is reactive: a component that reads the param in a `$derived` or `$effect` follows a change of slug on the same route, as `useParams` does. |
| routing.05 | A parent route with an index child and a named child (`profile/:username` + index + `favorites`) | `profile/[username]/+layout.svelte` for the parent's markup, `+page.svelte` for the index child, `favorites/+page.svelte` | The parent's markup stays mounted across the two children, as with `<Outlet />`. |
| routing.06 | `navigate(to)`, `navigate(to, { replace: true })` | `goto('#' + to)`, `goto('#' + to, { replace: true })` (SvelteKit 3; `replaceState: true` in SvelteKit 2) | With the hash router the target of `goto` is the hash address; a bare path leaves the hash and loads the fallback page. |
| routing.07 | `<Link to={url} state={obj}>` and `useLocation().state` | An `<a href="#{url}">` whose click handler calls `goto('#' + url, { state: obj })` and `preventDefault`; read `page.state` | SvelteKit drops the state on a full reload unless `persistState` is set; React Router keeps it in `history.state`. Write which one the port needs. |
| routing.08 | `<NavLink end className={({ isActive }) => ...}>` | Compare the current hash path (`page.url.hash`) with the link's path exactly and set `class:active` | `end` means an exact match: "/" is not active on "/editor". |
