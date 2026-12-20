# Licences of the proof material

- The Angular original (fetched at build time, not copied): https://github.com/realworld-apps/angular-realworld-example-app (formerly
  gothinkster/angular-realworld-example-app), MIT, (c) 2023 Thinkster, pinned at commit a7a19c511b0b25aab1d929a4c0fe6ba55aaeff5c.
- `conduit/mock-api/fixtures/*.json`: the fixtures of mutoe/vue3-realworld-example-app, MIT, (c) 2021 Dongsen (see
  `packs/vue-to-react/examples/LICENSE.md`). `conduit/mock-api/server.mjs` is the mock of `packs/angularjs-to-angular`.
- `conduit/port/public/styles.css`, `conduit/port/public/assets/default-avatar.svg`, `conduit/port/public/favicon.ico`: byte copies of
  the original's stylesheet, avatar and favicon (the `realworld` submodule, https://github.com/realworld-apps/realworld, MIT, (c) 2021
  Thinkster, at the commit the Angular app pins: 4248dbe042138a357578c15a655a38c12abba353; the favicon from the app's `src/`). The
  Conduit logo is not stored: `conduit/port/scripts/fetch-assets.mjs` fetches it at that commit during the build and checks its sha256.
- `conduit/port/src/`: a port of the Angular app written for this pack, derived from it, so MIT with the same notice:

MIT License. Copyright (c) 2023 Thinkster. Copyright (c) 2026 rewrite-anything contributors.
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions: the above copyright notice and this permission notice
shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY
OF ANY KIND, EXPRESS OR IMPLIED.
