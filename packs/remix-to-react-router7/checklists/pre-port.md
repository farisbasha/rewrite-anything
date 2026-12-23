---
when: phase=plan|scaffold, mode=web
level: should
check: review
evidence: packs/remix-to-react-router7/examples/indie-stack/build-original.sh
---
# Before the port

- pre-port.01 The original builds and runs on this machine.
- pre-port.02 Tests of the original pass, or the failing ones are listed.
- pre-port.03 The same seed data is available to both sides: one database file per side, put back before every capture run when the flow writes (a sign-up, a saved or deleted row).
- pre-port.04 Find the compiler: `remix.config.*` and `remix build` is the classic compiler (move to Vite first, `build.01` to `build.08`); a `vite.config.*` importing `@remix-run/dev` is the Remix Vite plugin. `rwa detect` names it (`remix-classic` or `remix-vite`).
- pre-port.05 Read the locked `@remix-run/*` version (`npm ls @remix-run/react`); a range of `*` or no lockfile means the version is whatever installs today. Pin it with a lockfile before the original is captured.
- pre-port.06 List the `future` flags already on (none on the classic compiler) and, per flag of `mappings/flags.md`, the places in the code it touches: `json(` and `defer(` calls, `abortDelay`, splat routes, `useFetcher`, `handleError`.
- pre-port.07 List every route file of `app/routes/` and what it exports (`loader`, `action`, default component, `ErrorBoundary`, `meta`, `links`, `headers`); a module with a loader and no component is a resource route (`routes.03`).
- pre-port.08 Grep the strings that name routes: `useMatches`, `useRouteLoaderData`, route ids (`"root"`, `"routes/..."`), `Link to` values; they must keep their meaning under `routes.ts` (`routes.02`).
- pre-port.09 Keep every dependency that is not Remix at its locked version (`imports.06`): this pair moves the framework, nothing else.
