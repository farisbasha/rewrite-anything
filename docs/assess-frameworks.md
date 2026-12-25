# Framework discovery: `rwa routes` and `rwa assess` for web apps

`rwa routes` reads a Next.js, Nuxt, SvelteKit or React web project (`rwa assess` covers Next.js and React web) and lists what is in it: pages, API routes
(per HTTP verb), server actions, middleware, data layer, auth, caching, environment variables and uploads.
Everything is **static analysis**: files are read, nothing is installed, built or run, and no project code
is executed. Every item carries `file:line` evidence, and the output is deterministic (sorted, relative
paths, no timestamps), so it is safe to diff and to commit.

```
rwa assess [dir] [--json|--md] [--svg card.svg]   portability card (adds routes, backend/front end split, rewrite paths)
rwa routes [dir]                                  the discovery as text
rwa routes [dir] --json                           the full discovery (schema rewrite-anything/routes@0)
rwa routes [dir] --openapi                        OpenAPI 3.0 skeleton of the API routes
rwa routes [dir] --requests                       a { "kind": "requests" } corpus entry for API mode
rwa routes [dir] --framework nextjs|nuxt|sveltekit|react-web   skip auto-detection
```

## What is detected

| | Next.js (`nextjs`) | React web (`react-web`: Vite, CRA, other) |
| --- | --- | --- |
| Pages | App Router `app/**/page`, route groups `(x)`, dynamic `[x]`, `[...x]`, `[[...x]]`, `[locale]` i18n, layouts per page, `loading`/`error`, `not-found`; Pages Router `pages/**` with SSR/SSG (`getServerSideProps`, `getStaticProps`) | react-router `createBrowserRouter`/`createHashRouter`/`useRoutes` object routes (nested `children`, `index`, `lazy`, `Component`, `element`, loaders and actions), JSX `<Route>` trees (react-router and wouter), TanStack Router file routes (`createFileRoute('/x')`) |
| API | App Router `route.ts` verbs (`export function GET`, `export const POST = ...`, `export { handler as GET }`, `export const { GET, POST } = handlers`); Pages Router `pages/api/**` verbs from `req.method` checks, `switch`, `includes()`, next-connect chains | none (a front end calls an API: `clientApiCalls` lists the literal URLs it fetches) |
| Server side | `"use server"` actions (file level and inline), `middleware.ts` / `proxy.ts` with `matcher`, `runtime = 'edge'`, server vs client components (`"use client"`) | n/a |
| Cross-cutting | Prisma (schema models, provider), Drizzle (tables), Supabase (tables), Mongoose, TypeORM, GraphQL, tRPC, Redis, SQL clients; next-auth / Auth.js, Clerk, Supabase auth, Lucia, Auth0, Firebase auth, JWT; `revalidatePath`/`revalidateTag`/`unstable_cache`, fetch cache options, segment config; `process.env.X` and `.env.example`; multipart / `formData()` / formidable / multer uploads; heavy web packages (maps, editors, charts, 3D, PDF, media) | data layer clients, auth, env (`import.meta.env`, `REACT_APP_`), uploads, heavy web packages, literal `fetch`/`axios` URLs |

### SvelteKit (`sveltekit`)

Detected from `@sveltejs/kit` in `package.json`. Routes come from `src/routes` (or a plain-string `kit.files.routes` in
`svelte.config.js`; anything else is a warning with its line and `src/routes` is read). The routes folder is read in full: folders that
other readers skip (`.well-known`, `build`, `ios`, `e2e`, ...) are URLs there. Only non-`+` test files are left out.

| | What is read |
| --- | --- |
| Pages | every `+page.svelte`, and a `+page.ts` / `+page.server.ts` without one (tag `no-component`: actions or a redirect in `load`); `(group)` folders are dropped from the URL; `[x+nn]` / `[u+nnnn]` escapes are decoded (`[x+3a]-[x+29]` is `:-)`; `[ ] % # ? /` stay percent-encoded); `[slug]` (dynamic), `[...rest]` (`optional-catch-all`: in SvelteKit it also matches zero segments), `[[lang]]` (`optional`), `[id=integer]` (param with `matcher: "integer"`, tag `param-matcher`), matchers on optional and rest params too; a `[lang]`/`[locale]` first segment marks `locale` |
| Layouts | `+layout.svelte` of every parent folder, `(group)` folders included, outermost first; `+page@x.svelte` and `+layout@x.svelte` resets (`@` = root layout) cut the chain; a reset naming no parent folder is a warning (SvelteKit fails the build on it); tag `error-boundary` when an `+error.svelte` on that same chain applies |
| Rendering | `ssr` by default; `export const prerender = true` or `'auto'` in the page or a layout that applies gives `ssg`; `export const ssr = false` gives `client`; `csr = false` adds tag `no-csr`. Options come from every layout folder on the chain, also one with only a `+layout.ts` / `+layout.server.ts`. The nearest file wins. A value that is not a literal (`prerender = !dev`) is a warning at its line and the page's rendering is `unknown` |
| Data | `dataFns`: `load` (`+page.ts`), `server-load` (`+page.server.ts`), `actions` (form actions; they are not in `--openapi` / `--requests`, which list `+server` endpoints only) |
| API | `+server.ts`/`.js`: verbs from `export function GET`, `export const POST = ...`, `export { handler as PUT }`; commented-out exports do not count. `export const fallback` alone gives `ANY` (`methodsDetected: false`, tag `fallback`); next to named verbs it adds tags `fallback` and `fallback-other-verbs` (other verbs reach it, they are not listed). A `+server` next to a `+page.svelte` gets tag `content-negotiation` |
| Server side | `src/hooks.server.ts`/`.js`/`.mjs` `handle` is listed as middleware (every request, matcher empty); `export const config = { runtime: 'edge' }` as a runtime hint |
| Cross-cutting | the shared scanners (data layer, auth, uploads, heavy packages; literal `fetch` URLs in front-end code, so not in `+server`, `.server` modules or `$lib/server`) plus `$env/static/private\|public` imports and `env.X` on an `$env/dynamic/*` import (also `env as e`); `prerender` and `setHeaders({ 'cache-control' })` under caching; Paraglide / `svelte-i18n` / `sveltekit-i18n` as i18n |
| Warnings | two routes SvelteKit refuses to build together, compared the way SvelteKit does: groups removed, pages and `+server` files in one namespace, a matcher keeps routes apart (`[id=integer]` and `[slug]` are fine), a `[[x]]` that is not last also gives the route without it (`[[lang]]/about` conflicts with `about`); `extensions` in `svelte.config` or an `mdsvex` dependency (other page files are not read) |

Not read: `hooks.ts` reroute, `kit.files.hooks`, `src/params` matcher bodies, server-only `handleFetch`, `entries()` for
prerendered dynamic pages, `trailingSlash`, and mdsvex pages (`+page.svx`, `+page.md`). `rwa assess` has no SvelteKit
rewrite paths yet.

**In the exports** (`--openapi`, `--requests`), a route with `[[x]]` segments gives one path with each optional segment and
one without (`/[[lang]]/about` is `/{lang}/about` and `/about`; up to 4 optional segments). `[[...x]]` (Next.js) stays one
path. OpenAPI extensions: `x-rwa-source` (file:line), path params `x-rwa-catch-all`, `x-rwa-optional`, `x-rwa-matcher`,
operations `x-rwa-methods-unknown`, `x-rwa-auth-hint`, `x-rwa-tags`, and a top-level `x-rwa-collisions` list when two
routes give the same path and verb (the first is kept; `--requests` skips the second and says so).

### Nuxt 3 and 4 (`nuxt`)

Detected from `nuxt` (major 3 or later) or `nuxt3` in `package.json`; Nuxt 2 stays with the `nuxt2` detector and is
not read (`--framework nuxt` on a Nuxt 2 app lists nothing and says so). Folders: `pages/` (or `app/pages/` in the Nuxt 4 layout, or a plain-string `srcDir`), and for server routes
the root `server/` first on Nuxt 4 (its `serverDir` is `<rootDir>/server`), `<srcDir>/server` first on Nuxt 3; when both
exist, a warning names the one not read. Both folders are read in full (`.well-known`, `build`, `e2e` are URLs there), minus what Nuxt
ignores by default: `*.test.*`, `*.spec.*`, `*.stories.*`, `*.d.ts`, folders such as `.output` and `.vercel`, and its
`ignorePrefix` rule `-*.*`: a file or folder whose name starts with `-` and has a dot (`-draft.vue`, `-wip.get.ts`). A
`-partials/` folder has no dot, so its pages are URLs.

| | What is read |
| --- | --- |
| Pages | `pages/**/*.vue` (`.tsx`, `.jsx` too); `index` is the folder route; `[id]`, `[...slug]` (`optional-catch-all`: Vue Router's `/:slug(.*)*` also matches zero segments), `[[opt]]` (`optional`; the exports give the path with and without it), mixed segments (`user-[id]`); `(group)` folders dropped; `-*.*` names ignored (see above); `x.client.vue` gives `client` and tag `client-only`, `x.server.vue` tag `server-component` |
| Nesting | `users.vue` next to `users/` wraps its children (listed in their `layouts`); with a `users/index.vue` the index is the `/users` page, without one `users.vue` is |
| Layouts | `app.vue`, then `layouts/default.vue` or the literal `definePageMeta({ layout: 'x' })` (`layout: false` gives tag `no-layout`), then parent pages. Layout names are Nuxt's: kebab-case, folders joined (`layouts/desktop/Wide.vue` is `desktop-wide`); a named layout with no file is a warning and tag `layout-unknown` |
| definePageMeta | literal `path` replaces the file route (vue-router syntax, `:id`, `:lang?`, `:rest(.*)*`; tag `custom-path`); a literal `alias` (string or array) lists the same page at each other path (tag `alias`); `redirect` gives tag `redirect`. A `path`, `layout`, `alias` or `redirect` that is not a literal is a **warning** with `file:line`; the file route is kept and no layout is listed (tag `layout-unknown`): never a guess |
| Rendering | `ssr` by default; top-level `ssr: false` makes every page `client`. Literal `routeRules` in `nuxt.config` (`prerender: true` gives `ssg`, `ssr: false` gives `client`; patterns: exact, `*` or `:x` for one segment, `/x/**` for x and below; any other shape, such as `/:lang/**` or `**` in the middle, is a warning per pattern and its rules are not applied) are merged the way Nitro does: every matching rule counts, and each key comes from the most specific rule that sets it. A top-level `ssr`, or a rule's `ssr` / `prerender`, that is not a literal is a warning with its line and the pages it applies to get rendering `unknown`. Without `pages/` (or with `pages: false`) `app.vue` renders every URL and is listed as `/` (tag `app-vue-only`) |
| Data | `dataFns`: `useFetch`, `useAsyncData`, `useLazyFetch`, `useLazyAsyncData`, `$fetch` called in the page's `<script>` |
| API | `server/api/**` (under `/api`) and `server/routes/**` (no prefix); the verb comes from Nitro's lowercase file suffix (`users.get.ts`, `[id].delete.ts`; `users.GET.ts` is the route `/users.GET`). An environment suffix after it (`.dev`, `.prod`, `.prerender`) is dropped from the route and gives tag `env-dev` and so on; `x.get.dev.ts` and `x.get.prod.ts` are not a duplicate here, but they give the same path and verb in the exports: the
OpenAPI doc keeps the first and lists the pair under `x-rwa-collisions`, and `--requests` skips the second and says so. A file with no verb suffix reads `assertMethod` (the one call that restricts the verbs); otherwise it is `ANY` (`methodsDetected: false`), with tag `method-branches` when it branches on `isMethod` / `event.method` (it still answers every verb). A bare `[...]` is a catch-all param named `_` (server catch-alls stay `catch-all`). One entry per file, so `users.get.ts` and `users.post.ts` are two entries for one route; the OpenAPI export merges them |
| Cross-cutting | the shared scanners plus `requireUserSession`/`getUserSession` and `authorization` headers as auth hints, `readMultipartFormData` as upload, `defineCachedEventHandler` (tag `cached`), `useFetch('/x')` client calls, `NUXT_PUBLIC_*` as public env, `@nuxtjs/i18n` |
| Server side | `server/middleware/*` is listed as middleware (every request, matcher empty) |
| Warnings | two page files with the same route shape (`posts/[id].vue` and `posts/[slug].vue`); the same verb, route and environment from two server files; non-literal `definePageMeta`, `ssr` and `routeRules` values; a routeRules entry that is not a quoted pattern; a named layout with no file; `extends` in `nuxt.config` and a `layers/` folder (their pages, layouts and server routes are not read); `pages: false` and an `app.vue` without pages; a `pages:extend` hook |

Not read (out of scope): modules, layers (a warning says they are there), route middleware, Nitro plugins, routes added
in a `pages:extend` hook (a warning says the hook is there), `server/routes` with `.d.ts`, and `nitro.prerender.routes`. `rwa assess` has no Nuxt
rewrite paths yet.

`rwa assess` turns that into:

- counts: pages, API routes and operations (route x verb), server actions, server-rendered vs client pages,
  components with and without `"use client"`;
- the route list (also in `--json` as `web.routes`);
- a backend vs front end split, effort estimates per side in the same style as the rest of the card;
- **rewrite paths** with the pack that covers each (or "no pack yet") and the command that checks the result
  (`rwa prove api` for the backend, `rwa web capture` / `rwa web compare` for the front end).

**Honesty about packs.** `react-web-to-expo` exists (experimental, one sample app). `nextjs-api-to-express` and
`nextjs-to-expo` are listed as packs only when they exist in this repository's pack index; until then the card says
"no pack yet". `proven` is `false` for every web path: it turns true only with a committed, CI-reproduced proof report.
The effort numbers are counts times constants (see the note printed with them), not measurements.

## Backend stacks `rwa assess` names

Besides Next.js and React web, `rwa assess` names a backend from its manifest and reports its framework, version and the packs
that start from it. The detection is gated by the manifest (`package.json`, `pom.xml`, `build.gradle`, `build.gradle.kts`); a
few source files are read for evidence, and nothing is installed, built or run.

| Stack | Manifest evidence | Reported as | Packs that start from it |
| --- | --- | --- | --- |
| Fastify | `fastify` in `package.json` | `Fastify 5.1.0` | none yet for Fastify 5 (an upgrade pack for Fastify 4 is planned) |
| Hono | `hono` in `package.json` | `Hono 4.6.0` | none yet |
| Koa | `koa` in `package.json` | `Koa 2.15.0` | none yet for Koa 3 (an upgrade pack for Koa 2 is planned) |
| Spring Boot (Maven) | `spring-boot-starter-parent` in `pom.xml` | `Spring Boot 3.4.0` | `spring-to-nestjs`, `spring-to-axum`, `spring-to-fastapi`, `spring-to-go`, `spring-to-ktor` |
| Spring Boot (Gradle, Groovy or Kotlin) | `org.springframework.boot` plugin | `Spring Boot 3.3.5` | the same Spring packs |

For a stack with no pack the card says "No estimate for this stack yet (detection and counts only)" and the next step is to request one.

When one `package.json` lists several Node frameworks, NestJS replaces Express and Fastify when both are listed
(its detector supersedes them). Among the rest the manifests give the same confidence, so the detector registry's order
decides: Express, Fastify, Hono, Koa. The first is reported; the others are kept in the stack's `also` list (sorted by
name). Source entry files do not change the order between Node frameworks.

## Limits (read before trusting a count)

- A route is found by file layout or by reading a literal route table. Routes built in a loop, spread from another
  module (`...moreRoutes`), generated at run time, or defined by a plugin are not seen. When a router array cannot be
  read the output says so in `warnings`.
- Verbs of a `pages/api` handler come from `req.method` comparisons. A handler that never looks at the method is
  reported as `ANY` with `methodsDetected: false` (an OpenAPI skeleton emits one operation for it: POST for GraphQL/tRPC, else GET).
  A handler that checks only `OPTIONS` is treated the same way (that is a CORS preflight).
- Server vs client component is the **file directive** (`"use client"` at the top), not the import graph: in the App Router
  an unmarked file imported by a client component runs on the client too. The count says "without directive" for that reason.
- `authHint` means the handler reads a session, token or `Authorization` header. It is a hint, not proof the route is protected.
- Parallel route slots (`@slot`) and intercepting routes (`(.)x`) are not listed as pages (they are not URLs); a warning counts them.
- A React app without a router (views switched by state) lists the files under `src/pages|screens|views|routes` as screens,
  marked `heuristic` with an unknown route (`?Name`).
- TypeScript path aliases other than `@/` and `~/` are not resolved, so `componentFile` may be empty.
- Files over 400 KB, and anything under `node_modules`, `.next`, `dist`, `build`, test and story files, are skipped.
- React Router 7 Framework Mode reads `app/routes.ts`. `flatRoutes()` is reported as a warning and is not expanded.
## Use the discovery as an API corpus (importer)

`rwa routes --requests` prints a corpus source you can paste into `rewrite-anything.api.json`
(see [api-mode.md](api-mode.md)):

```
rwa routes . --requests            # { "kind": "requests", "requests": [ { "id": "get-api-articles", ... } ] }
rwa routes . --openapi > openapi.json   # then { "kind": "openapi", "path": "openapi.json" }
```

- Path parameters become `{{name}}` variables. Define them under `chain.vars` (the command prints the list on stderr)
  or capture them from an earlier request.
- Multipart upload routes and auth-library handlers (`/api/auth/[...nextauth]`) are skipped and reported on stderr:
  a `requests` entry carries JSON bodies only, and a login flow needs to be written by hand.
- Bodies are empty (`{}`): static analysis does not know the schema. Fill in realistic bodies, or import a Bruno/Postman
  collection instead and use this list to check nothing is missing.
- The same code is the template for other importers: `src/core/frameworks/export.ts` (`discoveryToRequests`,
  `discoveryToOpenApi`) takes a `Discovery` and returns plain data. Copy one to add Bruno, Postman or k6 output.

## How to add a framework adapter

An adapter is one file implementing `FrameworkAdapter` (`src/core/frameworks/types.ts`, interface version
`FRAMEWORK_ADAPTER_API = 1`). It does not touch `assess` or the CLI.

Checklist:

1. Copy `templates/framework-adapter/adapter.ts.tpl` to `src/core/frameworks/<id>.ts` (id: lowercase, e.g. `remix`, `nuxt`).
2. `detect(dir)`: manifest files only (`package.json` dependency, config file). Return the version and evidence, or `undefined`.
3. `discover(dir)`: build a `Discovery` from `emptyDiscovery(...)`; use `listFiles`, `loadSources` (`Src.text` has comments
   blanked and the same offsets, `Src.lineAt(offset)` gives the line), `matchBracket`/`splitTop` for literal tables, and the
   shared scanners in `common.ts` (env, uploads, auth, data layer, caching, heavy packages). End with `return finish(d)`.
4. Every page, API route, server action and capability needs `file:line` evidence that points at a real line.
   Never execute, import or `require` project code. Only read files.
5. Register it in `ADAPTERS` in `src/core/frameworks/index.ts` (more specific adapters first), and map the detector's
   framework id to it in `ROUTE_READERS` (same file). Without that line only `--framework <id>` reaches it: `rwa routes`
   auto-detection (`pickAdapter`) and the plan gap check (`planGaps` in `src/core/harness/gaps.ts`, which `rwa next` and
   `rwa validate` show) look the reader up there.
   If your router does not fit an existing `router` value or `Param.kind`, add one literal to the union in `types.ts`
   with a comment (additions keep `FRAMEWORK_ADAPTER_API = 1`; removing or renaming one is a version bump). Route params use
   the shared `bracketParams` in `util.ts`, which the OpenAPI and requests exports also use.
6. Add a small fixture under `test/fixtures/frameworks/<name>/` that exercises every construct you claim (and one tricky case:
   comments, a lone apostrophe in JSX, a dynamic route you cannot read), then add a line to `FIXTURES` in `test/frameworks.test.ts`.
   The conformance tests then check for you: determinism, relative paths only, every evidence line exists, counts match lists.
7. Add one test for each construct (copy the style of the Next.js ones) and run it in one command:

   ```
   npm run build && node --test dist/test/frameworks.test.js
   ```
8. If `rwa assess` should recommend rewrite paths for it, add a branch in `src/core/assess/web.ts` (counts, effort basis,
   `paths` with the pack ids that are expected). Say "no pack yet" until the pack exists.
9. Document what is and is not detected in this page (the table and the limits), and add a line to the `CHANGELOG.md`.

Keep adapters small and boring: regular expressions and bracket matching beat a half-working parser, and "not detected,
here is a warning" beats a wrong count.
