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

## Turned into rules

- per-unit.08: from entry 1
- build.01: from entry 2
- pre-port.04: from entry 2
- pre-port.06: from entry 2
- pre-port.05: from entry 3
- pre-port.03: from entry 5
- routes.02: from entry 6
- pre-port.08: from entry 6

## Not turned into rules

- Entry 4 is about this application's pictures and the proof's network, not about the pair.
