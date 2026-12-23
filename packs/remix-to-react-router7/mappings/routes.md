---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://reactrouter.com/how-to/file-route-conventions
---
# Routes

| id | Remix 2 | React Router 7 | Why |
|---|---|---|---|
| routes.01 | Flat file routes found by the compiler in `app/routes/` (`_index.tsx`, `notes.tsx`, `notes.$noteId.tsx`, `notes._index.tsx`, `notes.new.tsx`) | `app/routes.ts`: `export default flatRoutes() satisfies RouteConfig` (`@react-router/fs-routes`), the files kept under the same names | Upgrade guide step 4. Same names give the same nesting (the `notes` layout and its three children) and the same route ids (`routes/notes.$noteId`), so code that finds a route by id keeps working. `rwa routes` lists the routes of an `app/routes.ts` written with `route()`, `index()`, `layout()` and `prefix()`; for `flatRoutes()` it warns that file routes were not expanded. |
| routes.02 | `useMatches().find((r) => r.id === "root")` (the sample's `useMatchesData("root")` in [utils.ts](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/utils.ts)) | Unchanged: the root route's id is still `root` | Route ids come from the file path relative to `app/`; check every id string the code compares with. |
| routes.03 | A resource route: a module with a `loader` and no default export ([healthcheck.tsx](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/routes/healthcheck.tsx)), returning `new Response("OK")` | The same module, still returning a `Response` | A resource route answers with what its loader returns. Keep the `Response` where the status or headers matter (the sample's `ERROR` branch returns status 500). A bare string is also sent as the body: with React Router 7.18.8, `return "OK"` answers 200 `text/plain` `OK` (planted defect `resource-route-object`, PORT-LOG 16), so it is not a visible mistake. |
| routes.04 | A route file with only an `action` and a `loader` that redirects ([logout.tsx](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/routes/logout.tsx)) | Unchanged | No component, no change. |
| routes.05 | Route modules exporting `meta`, `links`, `ErrorBoundary` | The same exports; `Route.MetaFunction`, `Route.LinksFunction`, `Route.ErrorBoundaryProps` from the generated types once typegen is on (`data.06`) | Type safety page: "React Router generates types for each route". |
| routes.06 | No root `ErrorBoundary`: an unknown address renders Remix's built-in root error page | Check what React Router's built-in page renders for the same 404 before relying on it; if it differs, the port adds a root `ErrorBoundary` that draws what the original draws | The built-in page is framework code, not the application's; the state `unknown-route` compares it. |
