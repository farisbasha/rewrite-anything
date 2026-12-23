# API proof: saas-starter-kit, Next.js Pages Router to App Router

The original is [boxyhq/saas-starter-kit](https://github.com/boxyhq/saas-starter-kit) at `abc9b686` (Apache-2.0), built unchanged from
its pin ([pins.env](pins.env), [rig/Dockerfile.old](rig/Dockerfile.old)). The port in [port/](port) is the same application moved to the
App Router: route handlers under `port/app/api`, server pages and layouts under `port/app`, React 19. Pack:
[packs/nextjs-pages-to-app-router](../../packs/nextjs-pages-to-app-router); the web proof of the same port is
[packs/nextjs-pages-to-app-router/examples/saas-starter-kit](../../packs/nextjs-pages-to-app-router/examples/saas-starter-kit).

## What it compares

[saas-starter-kit.api.json](saas-starter-kit.api.json): 71 requests in 13 groups (health, NextAuth sign-in with the CSRF cookie, the
middleware guard, teams, members, invitations, API keys, permissions, account, join, forgot password, unknown routes), generated probes,
the access matrix as Ada (owner), Bob (member) and Cara (no team), seven logical tables, the SMTP sink and `Set-Cookie` attributes, one
noise run. Both sides listen on 4002 inside their containers, so the redirect URLs they write are the same; the seed is
[rig/seed.sql](rig/seed.sql).

## Reproduce

```bash
npm ci && npm run build
scripts/api-proof/run.sh examples/api-nextjs-pages-to-app-router out
node scripts/api-proof/mutants.mjs examples/api-nextjs-pages-to-app-router   # planted defects A1 to A10 (rig/mutants.json)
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

See [packs/nextjs-pages-to-app-router/proof/README.md](../../packs/nextjs-pages-to-app-router/proof/README.md).
