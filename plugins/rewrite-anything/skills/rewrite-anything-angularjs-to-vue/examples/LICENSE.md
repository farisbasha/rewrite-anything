# Licences of the proof material

- The AngularJS original (fetched at build time, not copied): https://github.com/gothinkster/angularjs-realworld-example-app, MIT,
  (c) 2022 Thinkster, pinned at commit 08755ca543e13cb26bc7086d0596ad58567a6f78.
- `conduit/assets/main.css`: the stylesheet the original links, https://demo.productionready.io/main.css, which answers 404 now. This
  is the copy the web archive kept (snapshots 20220420223328 and 20241231224000, byte-identical, sha256
  173e454a97320144c76aa911116c5b4fc634fa0b4dd9471d32803da3a795cf45), the same file as in `packs/angularjs-to-react`. Bootstrap
  4.0.0-alpha.2 (MIT, (c) 2011-2016 Twitter, Inc., notice kept in the file) and the Conduit theme of Thinkster (MIT). Not ours; the
  original and the port need it byte for byte.
- `conduit/package-lock.original.json`: a lockfile for the original's own `package.json` (see `../proof/PREREG.md`), data only.
- `conduit/mock-api/fixtures/*.json`: the fixtures of mutoe/vue3-realworld-example-app, MIT, (c) 2021 Dongsen (see
  `packs/vue-to-react/examples/LICENSE.md`).
- `conduit/port/`: a port of the AngularJS app written for this pack, derived from it, so MIT with the same notice. It stores no
  file of the original; `main.css` is copied from `conduit/assets/` at build time (`port/scripts/copy-assets.mjs`, sha256 checked).

MIT License. Copyright (c) 2022 Thinkster. Copyright (c) 2026 rewrite-anything contributors.
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions: the above copyright notice and this permission notice
shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY
OF ANY KIND, EXPRESS OR IMPLIED.
