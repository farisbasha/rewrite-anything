# Port log: remix-to-react-router7

Written while preparing the pre-registration and, later, during the port. The first entries came before any port file.

## What I read

- This repository: AGENTS.md, the pack cards in harness/contrib/pack/ and pack-web.md, docs/web-proofs.md, docs/packs/WRITING-A-PACK.md,
  packs/wanted.yaml (remix-to-react-router7), the pre-registration pull requests of jquery-to-vue and class-components-to-hooks,
  packs/nuxt2-to-nuxt3 (a server-rendered upgrade with `originalServer`), the web capture driver (`src/modes/app/drivers/web/flow.ts`,
  `capture.ts`), the stack detectors (`src/core/detect/`), and open pull request #922 (React Router 7 route reading in the React
  framework adapter).
- The original at 82002859: every file of `app/`, `prisma/`, `package.json`, `remix.config.js`, `tailwind.config.ts`,
  `postcss.config.js`, `tsconfig.json`, `mocks/index.js`.
- Upstream: the React Router 7 upgrade guide for Remix (`docs/upgrading/remix.md` at `react-router@7.18.8`), the file route
  conventions and type safety pages and the error boundary how-to of the same tag, the Remix Vite guide and the Remix future flags
  guide (remix-run/remix branch v2 at 5ff6f9a1).

## Log

1. Before the port: `rwa detect` had no Remix detector (a Remix application was "React (web)"), so no pack from Remix could be
   offered. A detector came first (pull request #998), keyed on `@remix-run/*` packages so that the port, which has none, is React
   (web) again. React Router 7 route reading (`app/routes.ts`) is #922's work; this pack depends only on what `main` has. Rule:
   `per-unit.08`.
2. Before the port: the sample is on the classic compiler (`remix.config.js`, `remix build`), not on the Remix Vite plugin that the
   upgrade guide starts from; its build warns about `v3_throwAbortReason` and sets no future flag. The port therefore also carries
   the Vite migration. Rules: `build.01` to `build.09`, `pre-port.04`, `pre-port.06`.
3. Before the port: the repository has no lockfile and asks for `"@remix-run/*": "*"`; today that resolves to 2.17.5 for every
   package. Both the original's build and the record of what was tested use one committed lockfile. Rule: `pre-port.05`.
4. Before the port: the index route hot-links a stage photograph and twelve logos; the capture is not cut off from the network, so
   they would be captured. Both sides get the same neutral placeholders (`apply-placeholders.sh`), the same way jquery-to-vue
   handles its photographs. Not a rule of the pair.
5. Before the port: note ids are Prisma `cuid()`s, so the seed script of the original writes new ids every run. The capture does
   not record link targets (the page script reads roles, names, text and geometry), but the fixture rows have fixed ids anyway, so a
   deep link (`/notes/note-groceries`) can be pre-registered. Rule: `pre-port.03`.
6. Before the port: `useOptionalUser` finds the root loader's data with `useMatches()` and the id `"root"`; a route id that changes
   under `routes.ts` would sign every page out without an error. Rules: `routes.02`, `pre-port.08`.

7. Port: started from the original's files at the pin (one commit, unchanged), then the rules in order. React Router 7.18.8 (the
   newest 7.x; `@react-router/dev` 8 asks for Vite 7 and React 19, which would change more than the upgrade). The port's lockfile
   was resolved from the original's (`npm install --package-lock-only` over `package-lock.original.json`), so React 18.3.1,
   Prisma 5.22.0, Tailwind 3.4.19 and Vite 5.4.21 stay where the original is; only the `@remix-run/*` packages leave and the
   `react-router` and `@react-router/*` packages come in. Rule: `imports.04`, `pre-port.05`.
8. Port: `build.10` said the sample never calls `installGlobals`. Its application does not, but `test/setup-test-env.ts` and two
   Cypress helper scripts do, importing it from `@remix-run/node`, which the port no longer has. Rule fixed: `build.10`.
9. Port: the pack was silent on the Dockerfile. It copies `build/` and `public/` (the classic compiler's two outputs) and starts
   from `node:18`; the Vite guide's own Dockerfile example has the replacement lines. Rules: `build.03` (extended), `build.10`.
10. Port: the pack was silent on Vitest and on the msw mock of `remix dev`'s `/ping`. The separate `vitest.config.ts` stays
    without `reactRouter()` (the Vite guide recommends excluding the plugin there). The mock's handler for
    `${process.env.REMIX_DEV_HTTP_ORIGIN}/ping` was removed with `remix dev`; no guide I opened mentions that variable, so it is not
    a rule. Rule: `build.12`.
11. Port: the header comments of `entry.server.tsx` and `entry.client.tsx` point at `npx remix reveal` and Remix docs pages; the
    upgrade guide names no replacement, so the comments now say only what the files do. Not a rule.
12. Port: `react-router build` warns "Generated an empty chunk" for `healthcheck` and `logout`, the two routes without a component.
    Harmless: a route module with no default export has no browser code. Not a rule.
13. Port: React Router's built-in error page for an unknown address sends the same markup as Remix's (`<main>` with the
    `system-ui` font, `<h1>` "404 Not Found" at 24px); only the developer hint in its inline `console.log` names a different
    address (checked with `curl` against both built servers on the build machine). So the port needs no root `ErrorBoundary`
    (`routes.06`) and the planted defect `default-boundary`, conditional on one, does not exist: it is dropped by the dated
    amendment in PREREG.md.
14. Port: on `main`, `rwa detect` calls the port React (web), not Remix (no `@remix-run/*` left), and `rwa routes` reads React
    Router 7 framework mode (pull request #922): it lists routes written in `app/routes.ts` with `route()`, `index()`, `layout()`
    and `prefix()`, and for this port, which keeps `flatRoutes()` (the upgrade guide's step and `routes.01`, which keeps route
    ids), it reports "React Router flatRoutes() detected. File-based routes were not expanded." and 0 pages. That is the one gap
    of the tools here; the proof does not need it (the flow opens the pages). Rule: `routes.01` (note added).

15. Proof: the first hosted run of the port (web-proof.yml run 51293933615) passed 46 of 46 at the first try; nothing in the
    port was changed after it. In the planted-defect run (51293939063), `css-without-url` did not build: Vite 5 refuses a default
    import of a CSS file (`"default" is not exported by "app/tailwind.css"`), reproduced on the build machine. `build.06` said the
    page would load unstyled; fixed. Rule: `build.06`.
16. Proof: `resource-route-object` (`/healthcheck` returning the string `"OK"` instead of `new Response("OK")`) passed. With React
    Router 7.18.8 a resource route's string is sent as a `text/plain` body (`curl -i` on the built mutant: 200,
    `content-type: text/plain;charset=UTF-8`, `OK`), so the page is the same. `routes.03` said it would be sent as data; fixed.
    Rule: `routes.03`.
17. Proof: `active-link-lost` (the notes list's `NavLink` without `bg-white` when active) passed. The built mutant does render the
    active link without the class (checked with `curl` on the build machine), but the difference is white (#ffffff) against the
    list's gray-50 (#f9fafb): the structural check's worst colour distance was 1.88 (its tolerance is 3) and the replica check
    counted 0 differing pixels. A limit of the checks for near-white backgrounds, recorded, not changed here. Not a rule.

## Turned into rules

- per-unit.08: from entry 1
- build.01: from entry 2
- pre-port.04: from entry 2
- pre-port.06: from entry 2
- pre-port.05: from entry 3
- pre-port.03: from entry 5
- routes.02: from entry 6
- pre-port.08: from entry 6
- imports.04: from entry 7
- build.10: from entries 8 and 9
- build.03: from entry 9
- build.12: from entry 10
- routes.06: from entry 13
- routes.01: from entry 14
- build.06: from entry 15
- routes.03: from entry 16

## Not turned into rules

- Entry 4 is about this application's pictures and the proof's network, not about the pair.
- Entries 11 and 12 change nothing the application does; the `/ping` mock of entry 10 has no source I opened; entry 17 is about the checks, not the pair.
