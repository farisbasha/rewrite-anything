---
when: phase=port|fix, mode=web
level: must
check: review
evidence: https://reactrouter.com/upgrading/remix
---
# Entry files and the root document

| id | Remix 2 | React Router 7 | Why |
|---|---|---|---|
| entry.01 | `<RemixServer context={remixContext} url={request.url} abortDelay={ABORT_DELAY} />` in `entry.server.tsx` | `<ServerRouter context={remixContext} url={request.url} />` from `react-router` | Upgrade guide step 8. The sample's [entry.server.tsx](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/entry.server.tsx) renders bots with `onAllReady` and browsers with `onShellReady`: keep both branches and `isbot`. |
| entry.02 | `const ABORT_DELAY = 5_000`, `setTimeout(abort, ABORT_DELAY)` | `export const streamTimeout = 5_000`, `setTimeout(abort, streamTimeout + 1000)` | Future flags guide, single fetch: "change that to use the new `streamTimeout` API". |
| entry.03 | `<RemixBrowser />` in `entry.client.tsx` | `<HydratedRouter />` from `react-router/dom` | Upgrade guide step 8. Keep `startTransition` and `StrictMode` as they are. |
| entry.04 | `Meta`, `Links`, `Scripts`, `ScrollRestoration`, `Outlet` in `root.tsx` | The same components from `react-router`; `LiveReload` removed (`build.09`) | The root document is the application's own HTML: same `<html className>`, `<meta>` tags and order. |
| entry.05 | A root `loader` read by other routes through `useMatches` | Unchanged | The root route keeps its id (`routes.02`). |
