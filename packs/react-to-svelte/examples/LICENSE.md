# Licences of the proof material

- The React original (fetched at build time, not copied): https://github.com/TonyMckes/conduit-realworld-example-app, MIT,
  (c) 2021 RealWorld, pinned at commit 5e127d8569b300e0a21dc2c20ea680da4967b1aa
  (https://github.com/TonyMckes/conduit-realworld-example-app/blob/5e127d8569b300e0a21dc2c20ea680da4967b1aa/LICENSE). Its
  dependencies, installed from its own lockfile at build time, keep their licences (`markdown-to-jsx`, `react-paginate`, `axios`,
  React: MIT).
- `conduit/build-original.sh`: the script of `packs/react-vite-to-nextjs/examples/conduit`, reused for the same original.
- `conduit/mock-api/`: written for this pack. It follows the routes, messages and paging rule of the original's `backend/` (MIT, the
  same repository and pin); the users, articles, comments and pictures are made up. MIT, like the repository.
