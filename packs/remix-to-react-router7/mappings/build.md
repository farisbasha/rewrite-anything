---
when: phase=plan|scaffold|port|fix, mode=web
level: must
check: review
evidence: https://remix.run/docs/en/main/guides/vite
---
# Build: the classic compiler, the Remix Vite plugin, then React Router's

The upgrade guide starts from a Remix 2 application that already builds with the Remix Vite plugin. An application still on the
classic compiler (`remix.config.js`, `remix build`, output in `build/` and `public/build/`) moves to Vite first: the Remix Vite
guide ("Migrating") and the future flags guide ("Adopt the Vite Plugin": "the Classic Compiler will be removed in the next
version of Remix"). The sample is on the classic compiler ([remix.config.js](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/remix.config.js), `"build": "remix build"`).

| id | Remix 2 | React Router 7 | Why |
|---|---|---|---|
| build.01 | `remix.config.js` with the classic compiler | `vite.config.ts` with the framework's Vite plugin (`reactRouter()` from `@react-router/dev/vite`), plus `react-router.config.ts` | Vite guide: "Replace `remix.config.js` with `vite.config.ts`"; upgrade guide step 5: "The config that was previously passed to the `remix` plugin in `vite.config.ts` is now exported from `react-router.config.ts`". |
| build.02 | `ignoredRouteFiles` in `remix.config.js` | `flatRoutes({ ignoredRouteFiles: [...] })` in `app/routes.ts` | The option leaves the compiler config; the file route conventions page: "The `ignoredRouteFiles` option allows you to specify files that should not be included as routes". The sample ignores `**/.*` and `**/*.test.{ts,tsx}`. |
| build.03 | Server bundle `build/index.js`, browser bundle `public/build/`, `remix-serve ./build/index.js` | `build/server/index.js` and `build/client/`, `react-router-serve ./build/server/index.js` | Vite guide: "the server is now compiled into `build/server` and the client is now compiled into `build/client`"; upgrade guide script table: `start` becomes `react-router-serve build/server/index.js`. Anything that copies `public/` next to the build changes too: the Vite guide's own Dockerfile example replaces `COPY ... /myapp/build` and `COPY ... /myapp/public` with `build/server` and `build/client` (the sample's [Dockerfile](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/Dockerfile) has the same two lines). |
| build.04 | `remix build`, `remix dev`, `tsc` | `react-router build`, `react-router dev`, `react-router typegen && tsc` | Upgrade guide step 3, the script table. |
| build.05 | `import { cssBundleHref } from "@remix-run/css-bundle"` and its `links` entry | Removed, with the package | Vite guide: "`@remix-run/css-bundle` is redundant when using Vite since its `cssBundleHref` export will always be `undefined`." In the sample: [root.tsx](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/app/root.tsx). |
| build.06 | `import stylesheet from "~/tailwind.css"` used as `href` in `links` | `import stylesheet from "~/tailwind.css?url"` | Vite guide: "Add `?url` to CSS imports used in `links`". Without it the import is not a URL and the page loads unstyled. |
| build.07 | Tailwind found by the classic compiler from `tailwind.config.*` | A PostCSS config with the `tailwindcss` plugin | Vite guide: "the Remix compiler didn't require a PostCSS config file when Remix's `tailwind` option was enabled". The sample already has [postcss.config.js](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/postcss.config.js) with `tailwindcss` and `autoprefixer`: keep it. |
| build.08 | `~/...` imports resolved from `tsconfig.json` `paths` by the classic compiler | `vite-tsconfig-paths` in `vite.config.ts` | Vite guide: "Vite does not provide any path aliases by default"; the sample imports `~/session.server`, `~/models/...`, `~/utils` everywhere. |
| build.09 | `<LiveReload />` in the root | Removed (keep `<Scripts />`) | Vite guide: "Remove `<LiveReload/>`, keep `<Scripts />`"; it renders nothing in production, so the proof cannot see it missing or kept. |
| build.10 | Node 18 (`"engines": {"node": ">=18.0.0"}`), `installGlobals()` | Node 20 or later, no `installGlobals` | Upgrade guide: "Minimum versions: Node 20"; future flags guide "Remove `installGlobals`". The sample's app never calls it (remix-serve did), but its test setup and two Cypress helper scripts do ([test/setup-test-env.ts](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/test/setup-test-env.ts)): remove those calls too. A Docker base image `node:18-*` moves to `node:20-*`. |
| build.11 | `tsconfig.json` without generated route types | `.react-router/types/**/*` in `include`, `rootDirs` with `./.react-router/types`, `types` with `@react-router/node` and `vite/client`; `.react-router/` in `.gitignore` | Upgrade guide step 7. |
| build.12 | A `vitest.config.ts` beside the application | Kept as it is, without the `reactRouter()` plugin | Vite guide, "Plugin usage with other Vite-based tools": "We currently recommend excluding the plugin when used with other Vite-based tools." The sample's [vitest.config.ts](https://github.com/remix-run/indie-stack/blob/82002859ab6a643d132aefc8444a9042b66f4b79/vitest.config.ts) already uses only `@vitejs/plugin-react`. |
