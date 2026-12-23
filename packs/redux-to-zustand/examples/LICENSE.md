# Licences of the proof material

- The Redux original (fetched at build time, not copied): https://github.com/react-boilerplate/react-boilerplate-cra-template,
  MIT, (c) 2019 Maximilian Stoiber (`LICENSE` at the pin), pinned at commit 535c85448e4fba15a3099dcd079fabf554050329.
- `react-boilerplate-cra/port/`: the Zustand port of that application, derived from it, under the same MIT licence and notice. Its
  images and icons are not copied: `fetch-assets.sh` fetches them from the original at the pin and checks them by sha256.
- `react-boilerplate-cra/mock-api/`: ours. It answers the one GitHub REST API request the original makes
  (`GET /users/:username/repos`, read in the original's `saga.ts`); its data (`fixtures.json`: invented repository names and star
  counts) is invented for this proof. The six repositories of the initial username are the same as in
  `packs/styled-components-to-tailwind/examples/react-boilerplate-cra/mock-api/fixtures.json` (this repository's own).
- `react-boilerplate-cra/offline/inter-v21-latin.woff2`: Inter, SIL Open Font License 1.1, The Inter Project Authors
  (https://github.com/rsms/inter); `inter.css` is the latin part of the Google Fonts stylesheet the original links. Both are the
  files of `packs/styled-components-to-tailwind/examples/react-boilerplate-cra/offline/`, byte for byte.
