---
when: phase=plan|port|fix, mode=web
level: must
check: review
evidence: https://remix.run/docs/en/main/start/future-flags
---
# Future flags: what each one changes in the code

Upgrade guide step 1: "Adopt all existing future flags in your Remix v2 application." React Router 7 behaves as if every v3 flag
is on, so each flag is a behaviour change the port must take on, whether or not the flags are turned on one at a time first. The
sample sets none (classic compiler, no `future` key, and its build warns about `v3_throwAbortReason`).

| id | Flag | What changes | Why |
|---|---|---|---|
| flags.01 | (all) | Turn them on in the Remix Vite plugin one at a time and run the proof after each, or port straight to React Router 7 and read every row below against the code | The future flags guide: "make a commit after each step". A flag whose behaviour the application relies on shows up as a failing state, not as a build error. |
| flags.02 | `v3_singleFetch` | `json(x)` becomes `x`; `json(x, { status, headers })` becomes `data(x, { status, headers })` (`data.*`) | Future flags guide, "Remove `json()`/`defer()` in favor of raw objects" and "you can continue doing so via the new `data` API". |
| flags.03 | `v3_singleFetch` | `abortDelay` on the server router becomes an exported `streamTimeout`, and the abort timer `streamTimeout + 1000` (`entry.02`) | Future flags guide, "Adjust your server abort delay". |
| flags.04 | `v3_singleFetch` | Loader data is no longer serialised as JSON: a `Date` arrives as a `Date`, not a string | Future flags guide, "SerializeFrom": "Single Fetch no longer serializes data to JSON". The sample's root loader returns the user with `createdAt`/`updatedAt`; nothing renders them. |
| flags.05 | `v3_routeConfig` | `app/routes.ts` decides the routes (`routes.*`) | Future flags guide: "Remix's built-in file system routing will be disabled". |
| flags.06 | `v3_throwAbortReason` | A server request aborted before its loader ends throws `request.signal.reason` | Future flags guide; only a `handleError` that matches the old message changes. The sample has none. *Docs only.* |
| flags.07 | `v3_lazyRouteDiscovery` | The browser gets the route manifest piece by piece while navigating | Future flags guide: "You shouldn't need to make any changes". *Docs only*: the proof sees only the settled pages. |
| flags.08 | `v3_fetcherPersist` | A fetcher lives until it is idle, not until its component unmounts | Future flags guide. The sample has no `useFetcher`. *Docs only.* |
| flags.09 | `v3_relativeSplatPath` | Relative links under a splat route (`dashboard.$.tsx`) need one more `..` | Future flags guide. The sample has no splat route; its relative links (`to="new"`, `to={note.id}`, `to="."` in [notes.tsx](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/routes/notes.tsx)) are under a plain layout and keep their meaning. *Docs only.* |
