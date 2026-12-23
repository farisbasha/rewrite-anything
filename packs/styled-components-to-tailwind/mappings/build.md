---
when: phase=scaffold|port, mode=web, area=build
level: must
check: review
evidence: https://v3.tailwindcss.com/docs/content-configuration
---
# Build and packages

The pair changes how styles are written, not the bundler: keep the original's toolchain and lockfile and add Tailwind to it.
Upstream: [Tailwind installation with PostCSS](https://v3.tailwindcss.com/docs/installation/using-postcss), [content configuration](https://v3.tailwindcss.com/docs/content-configuration),
react-scripts 5.0.1 `config/webpack.config.js` ("Check if Tailwind config exists": `fs.existsSync(path.join(paths.appPath, 'tailwind.config.js'))`).

| id | styled-components | Tailwind CSS | Why |
|---|---|---|---|
| build.01 | Create React App 5 (react-scripts 5) | `tailwindcss@3` as a dev dependency and a `tailwind.config.js` at the root; react-scripts adds the PostCSS plugin itself | react-scripts 5 checks for exactly `tailwind.config.js`; a `.ts`, `.cjs` or `.mjs` config is ignored and no utility is generated. |
| build.02 | Styles inside `.ts`/`.tsx` files | `content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html']` | Tailwind generates only classes it finds in `content`; a component outside the globs renders unstyled. |
| build.03 | `import styled from 'styled-components/macro'` and `.babel-plugin-macrosrc.js` with a `styledComponents` key | Remove the import, the macro config key and `babel-plugin-styled-components` settings | The macro runs babel-plugin-styled-components at build time (here only `displayName` outside production); it has nothing to do once no file imports styled-components. |
| build.04 | `styled-components`, `@types/styled-components`, `jest-styled-components`, `stylelint-processor-styled-components` in package.json; a `styled.d.ts` that types `DefaultTheme` | Remove each one with the code that used it, in the same change | A left-over dependency keeps the runtime in the bundle when one file still imports it; search the code before removing. |
| build.05 | Every other dependency at its locked version | Unchanged lockfile entries; add only Tailwind (and its peer `autoprefixer` only when the toolchain lacks one) | A version bump of React or the router is a second migration and makes a difference impossible to attribute. |
| build.06 | Tests that snapshot styled-components class names or use `toHaveStyleRule` | Assert classes or computed styles; update snapshots once, after the port is captured and compared | `toHaveStyleRule` reads the styled-components sheet, which no longer exists. |
| build.07 | Global rules for a class that only appears in markup outside the scripts (`.icon` in `createGlobalStyle`, set by `class="icon"` inside SVG files imported as components) | Add those files to `content` (`./src/**/*.{js,jsx,ts,tsx,svg}`) when the rule moves to `@layer base` | Tailwind v3 keeps custom CSS in `@layer base`, `components` and `utilities` "only ... if those styles are actually used in your HTML" ([removing unused custom CSS](https://v3.tailwindcss.com/docs/adding-custom-styles#removing-unused-custom-css)); the class name is only in the SVG, so without the glob the icons lose their size. Seen in the React Boilerplate port (`tailwind.config.js`, PORT-LOG 9). |
| build.08 | react-scripts 5 depends on `tailwindcss@^3.0.2` itself | Add `tailwindcss@3.4.x` as a dev dependency and pin it in `resolutions` (Yarn 1) or `overrides` (npm), then check the lockfile has one copy | react-scripts requires `tailwindcss` from its own dependency; two copies mean the build may use the older one. In the port's `yarn.lock` the range `^3.0.2` resolves to 3.4.19 (PORT-LOG 10). |
