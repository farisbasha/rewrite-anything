# Remix Indie Stack (notes): Remix 2 to React Router 7 (framework mode)

The web proof of `remix-to-react-router7` on [remix-run/indie-stack](https://github.com/remix-run/indie-stack) at
`82002859ab6a643d132aefc8444a9042b66f4b79` (MIT, see [../LICENSE.md](../LICENSE.md)), pre-registered in
[../../proof/PREREG.md](../../proof/PREREG.md).

- `port/`: the port, started from the original's files at the pin (first commit of the port pull request) and changed by the rules
  of this pack: React Router 7.18 framework mode, its Vite plugin, `flatRoutes()`, `react-router-serve`. React, Prisma, Tailwind,
  Vite 5 and every other dependency stay at the versions of the original's lockfile. Like the original, the port keeps no
  lockfile in its folder: `port-lockfile.mjs` writes it from `package-lock.original.json` and `port-lockfile.delta.json` (resolved
  with `npm install --package-lock-only` over the original's lockfile; the script checks the result's sha256), which keeps the pack
  under 1 MB.
- `flow.json`: the 23 pre-registered states; the page clock runs from 2 March 2026 12:00 UTC.
- `build-original.sh`, `start-original.sh`, `build-port.sh`, `start-port.sh`, `reset.sh`: build both sides, start each on a fresh
  SQLite database made from the original's migration and `db/seed.sql`, and put the rows back before each capture run.
  `apply-placeholders.sh` and `placeholders/`: the same neutral pictures on both sides in place of the 13 hot-linked ones.
- `web-proof.json`: both viewports, the console check, and `home`, `login`, `notes` and `note` loaded again without JavaScript.
- `gate.sh`: the whole proof on one machine. `mutants.sh`: the pre-registered defects, one at a time, with a control row.

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/remix-to-react-router7/examples/indie-stack/gate.sh /tmp/indie-stack-work
```

Results and their runs: [../../proof/README.md](../../proof/README.md).
