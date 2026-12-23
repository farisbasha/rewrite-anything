---
when: phase=plan|port, mode=web
level: should
check: review
evidence: https://reactrouter.com/upgrading/remix
---
# Parts of the upgrade the sample does not use

*Docs only.* Every row is backed by the upgrade guide, the Remix Vite guide or the future flags guide, not by a port.

| id | Remix 2 | React Router 7 | Why |
|---|---|---|---|
| docs.01 | Remix's v1 nested route convention (`@remix-run/v1-route-convention`) | `remixRoutesOptionAdapter(createRoutesFromFolders)` in `routes.ts` | Upgrade guide step 4, option 2. |
| docs.02 | The `routes` option of the Remix plugin (config routes) | `remixRoutesOptionAdapter` with the same function, and the option removed from `vite.config.ts` | Upgrade guide step 4, option 3: "Be sure to also remove the `routes` option". |
| docs.03 | A custom server (Express, `@remix-run/express`) and `AppLoadContext` | `@react-router/express`; augment `AppLoadContext` and the args types until loaders use `Route.LoaderArgs` | Upgrade guide step 9; "If you were using `remix-serve` you can skip this step". |
| docs.04 | Cloudflare (`@remix-run/cloudflare`, `createWorkersKVSessionStorage`) | `@react-router/cloudflare` | Upgrade guide step 2. |
| docs.05 | `useFetcher`, `useFetchers` | Unchanged API, `v3_fetcherPersist` lifetime (`flags.08`) | Future flags guide. |
| docs.06 | `defer`, `<Await>` | Plain objects holding promises (`data.07`) | Future flags guide. |
| docs.07 | `SerializeFrom<typeof loader>` | A local type or the generated `Route` types | Future flags guide, "SerializeFrom": "This type is deprecated and will be removed in React Router v7". |
| docs.08 | `json(x, { headers })` for cache headers on data requests | `data(x, { headers })` plus a route `headers` export | Future flags guide: "you will need a `headers` export to apply those headers to Single Fetch data requests". |
| docs.09 | `@remix-run/eslint-config` | A plain ESLint config | Future flags guide, Deprecations: "will not be included in React Router v7". |
| docs.10 | The codemod `npx codemod remix/2/react-router/upgrade` | Run it on a clean tree, then read every changed file against this pack | Upgrade guide step 2: "Be sure to commit any pending changes before running the codemod". |
