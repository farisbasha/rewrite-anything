# API proof: saas-starter-kit, pages moved to the App Router, API routes kept in `pages/api`

The second application entry of [packs/nextjs-pages-to-app-router](../../packs/nextjs-pages-to-app-router) (`app:
saas-starter-kit-pages-api`), pre-registered in
[PREREG-pages-api.md](../../packs/nextjs-pages-to-app-router/proof/PREREG-pages-api.md) before any of this folder existed.
The original is the same as the first path's: [boxyhq/saas-starter-kit](https://github.com/boxyhq/saas-starter-kit) at `abc9b686`
(Apache-2.0), built unchanged from its pin ([pins.env](pins.env), [rig/Dockerfile.old](rig/Dockerfile.old)).

The port in [port/](port) is the path many teams take first: the pages, layouts and server components of the first path
([examples/api-nextjs-pages-to-app-router/port](../api-nextjs-pages-to-app-router/port)) with `app/api` and `lib/route.ts` removed,
and the original's 42 API routes in `port/pages/api`, unchanged, with the server modules they call in the original's request/response
form (`lib/nextAuth.ts`, `lib/session.ts`, `models/user.ts`, `models/team.ts`, `lib/server-common.ts`, `lib/guards/team-sso.ts`). The
one new server file is `lib/session-app.ts`: the three server components that read the session call the original `getSession`
through it, with a request built from `next/headers` (a separate file, because a module that `pages/api` loads may not import
`next/headers`).

Why this path exists: Next.js sets `Vary: rsc, next-router-*` on every App Router response, route handlers included, and a handler
can only add to it; an API route in `pages/api` never gets it (issue [#638](https://github.com/farisbasha/rewrite-anything/issues/638)).

## What it compares

The same as the first path, byte for byte except names: [saas-starter-kit.api.json](saas-starter-kit.api.json) (requests, probes,
access matrix, seven logical tables, the SMTP sink, `Set-Cookie` attributes, one noise run), the seed
[rig/seed.sql](rig/seed.sql), the rig with its own container and image names (`rwa-npapi-*`). Planted defects PA1 to PA10:
[rig/mutants.json](rig/mutants.json). The pages are proven by the web proof in
[packs/nextjs-pages-to-app-router/examples/saas-starter-kit-pages-api](../../packs/nextjs-pages-to-app-router/examples/saas-starter-kit-pages-api).

## Reproduce

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-nextjs-pages-to-app-router-pages-api out
node scripts/api-proof/mutants.mjs examples/api-nextjs-pages-to-app-router-pages-api   # PA1 to PA10
```

Needs Docker; a first run builds two images of about 3.4 GB each.

## Validation library

The original validates request bodies with zod 3; the port runs zod 4.6.7 (zod 3 has an open advisory with no 3.x fix). The
schemas in `port/lib/zod` are the original's, and `port/lib/zod/messages.ts` keeps zod 3's behaviour where the answers depend on
it: zod 3's default wording ("Required", "Expected object, received null", "Invalid input"), zod 3's union rule (the first option
that got past its type checks names the error), checks skipped after a type error, zod 3's email pattern and a URL check that does
not trim. A differential run of both libraries over 160,445 inputs to the 26 schemas gave the same `Validation Error` message,
parsed value and form field errors for every input. `port/lib/zod/zod3-answers.json` keeps 2,047 of those answers from the
original, and `cd port && npm ci && node lib/zod/check-zod3-answers.mjs` checks the port against them (2,047 of 2,047 on zod 4.6.7).

## Result

See [packs/nextjs-pages-to-app-router/proof/README.md](../../packs/nextjs-pages-to-app-router/proof/README.md), section "Second path".
