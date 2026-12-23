---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://reactrouter.com/upgrading/remix
---
# Packages and imports

Upgrade guide step 2: "Most of the "shared" APIs that used to be re-exported through the runtime-specific packages ... have all
been collapsed into `react-router` in v7", and "The only APIs you should be importing from the runtime-specific packages in v7 are
APIs that are specific to that runtime, such as `createFileSessionStorage` for Node".

| id | Remix 2 | React Router 7 | Why |
|---|---|---|---|
| imports.01 | `@remix-run/react` (`Form`, `Link`, `NavLink`, `Outlet`, `Meta`, `Links`, `Scripts`, `ScrollRestoration`, `useLoaderData`, `useActionData`, `useMatches`, `useSearchParams`, `useRouteError`, `isRouteErrorResponse`) | `react-router` | The package table of step 2. |
| imports.02 | `redirect`, `json`, `createCookieSessionStorage` and the types (`LoaderFunctionArgs`, `ActionFunctionArgs`, `MetaFunction`, `LinksFunction`) from `@remix-run/node` | `react-router` (`json` becomes `data` or a plain object, `data.01`) | Shared APIs, not runtime-specific: step 2's `redirect` example. The sample's [session.server.ts](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/session.server.ts) builds its cookie session with `createCookieSessionStorage`. |
| imports.03 | `createReadableStreamFromReadable`, `EntryContext` type from `@remix-run/node` in `entry.server` | `createReadableStreamFromReadable` from `@react-router/node` (a Node API), `EntryContext` from `react-router` | Step 2: only runtime-specific APIs stay in the runtime package. |
| imports.04 | `@remix-run/dev`, `@remix-run/serve`, `@remix-run/node` in package.json | `@react-router/dev`, `@react-router/serve`, `@react-router/node`, `react-router`, `@react-router/fs-routes` for flat routes | Step 2's table; step 4 for `fs-routes`. Remove every `@remix-run/*` package: `rwa detect` still calls a folder with one left "Remix". |
| imports.05 | `@remix-run/css-bundle` | Removed (`build.05`) | Vite guide. |
| imports.06 | `isbot`, `tiny-invariant`, `bcryptjs`, Prisma, React 18 | Unchanged | Not part of Remix; the upgrade guide asks only for "React 18, React DOM 18" at least. A version bump of anything else is a second migration the proof would mix in. |
