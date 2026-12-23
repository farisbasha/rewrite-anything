# Port log: styled-components-to-tailwind

Written while you port, not after. Each time the original surprised you, the pack was silent or wrong, or a proof run
found a difference, add one entry. Then turn the entries that will happen again into rules (card
`harness/contrib/pack/3-port.md`). `rwa pack done styled-components-to-tailwind` checks this file.

## What I read

- Before the port: every file under `src/` of react-boilerplate/react-boilerplate-cra-template at `535c8544` (30 files import
  styled-components), its `package.json`, `yarn.lock`, `tsconfig.json`, `.env.local`, `.env.production`, `.babel-plugin-macrosrc.js`
  and `public/index.html`; react-scripts 5.0.1 `config/webpack.config.js` as installed from that lockfile; the upstream pages linked
  in `mappings/README.md` (styled-components docs; Tailwind CSS v3 docs from the `v3` branch of tailwindlabs/tailwindcss.com).

## Log

<!-- At least three entries. One line each is enough: what happened, the evidence (a file, a finding, a run), what you did. -->

- 1. Before the port: the original installs from its `yarn.lock` with Yarn 1.22.22 (`--frozen-lockfile --ignore-scripts`) and builds
  with react-scripts 5.0.1 under node 22 in about 100 s (Fida's Mac, M2, 23 December). `CI=false` is set for the build because
  react-scripts treats lint warnings as errors when `CI` is set; whether this original would fail without it was not tried.
  Rule: `pre-port.01`.
- 2. Before the port: react-scripts 5.0.1 brings its own `tailwindcss` (3.0.23 in the lockfile) and adds it to PostCSS only when
  `tailwind.config.js` exists at the root (`config/webpack.config.js`, "Check if Tailwind config exists"); with that file it also drops
  `postcss-normalize` from the chain (the original does not use `@import-normalize`). Rules: `build.01`, `build.05`.
- 3. Before the port: `src/index.tsx` imports `sanitize.css/sanitize.css` before the application, and `createGlobalStyle` adds body,
  paragraph and label rules after it. Tailwind's Preflight on top would reset headings and paragraphs a second time. Rules:
  `cascade.01`, `cascade.02`, `theme.06`.
- 4. Before the port: the `system` theme is decided once, when `styles/theme/utils.ts` is first imported
  (`isSystemDark = window.matchMedia('(prefers-color-scheme: dark)').matches`); the chosen theme is saved in `localStorage`
  (`selectedTheme`) and read back into the initial state. Rules: `theme.03`, `pre-port.05`.
- 5. Before the port: the radio's focus ring colour is computed from the theme at render time
  (`p.theme.primary.replace(/rgba?(\(...\))/, 'rgba$1,0.2)')`). Rule: `theme.05`.
- 6. Before the port: `FormLabel` gets a different bottom margin from each wrapper that contains it, through component selectors
  (`${FormLabel} { margin-bottom: 0.625rem }` in ThemeSwitch and LanguageSwitch, `0.25rem` with `margin-left: 0.125rem` in the
  repository form); `Title` is rendered as `h2` with `as="h2"` in Features; `LoadingIndicator` sizes itself from a `small` prop.
  Rules: `style.06`, `style.09`, `style.08`.
- 7. Before the port: the radio is drawn by the label's `::before` and `::after`, reached through `input[type='radio']:checked + label`;
  the input itself is 0 x 0 and transparent. Rules: `style.07`, `cascade.04`.
- 8. Port: the original's radio `&::after` declares `display: none;` and then `display: inline-block;` in one block, so the dot is
  always drawn, in the background colour until the radio is checked. The port draws it always (`Radio/index.tsx`). New rule: `style.13`.
- 9. Port: `createGlobalStyle` sizes every `.icon`, and the only places that write `class="icon"` are the SVG files the components
  import as React components. Moved to `@layer base`, the rule is dropped unless the SVGs are in `content` ("only be included in your
  compiled CSS if those styles are actually used", Tailwind v3 adding-custom-styles). The port's `content` lists `svg`. New rule: `build.07`.
- 10. Port: react-scripts 5.0.1 already depends on `tailwindcss@^3.0.2` (3.0.23 in the original's lockfile). The port adds 3.4.19 and
  pins it in `resolutions`; its `yarn.lock` has one copy (the range `^3.0.2` resolves to 3.4.19). Of the 1,448 lockfile entries the
  original and the port share, that is the only version that differs. New rule: `build.08`; `build.05` confirmed.
- 11. Port: the port's `package.json` drops the template's test, lint, commit and generator tools (Jest helpers, stylelint,
  plop, husky, ...) with styled-components; none of them is in the built application and the proof does not compare them
  (PREREG "Not compared"). Every runtime dependency keeps its version. Rules: `build.04`, `done-when.04`.
- 12. Port: the nav bar's background is computed from the theme at render time with alpha 0.75 (`rgba$1,0.75)`), a second case of
  `theme.05`; the port adds `--background-nav` per theme. Rule: `theme.05` confirmed.
- 13. Proof: the first complete hosted run of the port as first written,
  [51235853961](https://github.com/farisbasha/rewrite-anything/actions/runs/51235853961) (branch `sc-tailwind-port`), passed 24 of
  24: structure, replica at the noise floor (0 px) and console, 0 differing pixels in every state at both viewports. Nothing in the
  port was changed after it. A check that the run compared the Tailwind build: its built CSS has `.pl-\[1\.375rem\]` and the `--tw-*`
  variables, and no `data-styled` attribute or styled-components runtime is in the bundle.
- 14. Planted defects: the first hosted run of `mutants.sh` (51238367791) captured the port copies without the mock API (the proof's
  `capture.sh` starts it; the script called `rwa web capture` directly), so the control row failed and no row could be read.
  `mutants.sh` now starts the mock API on the port `web-proof.json` names; run 51242018971: the control passes, 11 of 14 caught.
- 15. Planted defects: `as-prop-dropped` (the Features title as `h1` instead of `h2`, same classes) passed every check although the
  element tree records the tag (`kind`); a lost `as` prop is only seen by the structure check when it changes the look. The rule
  `style.09` stays; the gap is reported to the maintainers, the judge is not changed here. Two more misses are elements below the
  first screen of `home` (DEFECTS.md).

## Turned into rules

<!-- The rule ids (as in mappings/ or checklists/) that these entries became, one per line: `routing.03: from entry 2`. -->

- pre-port.01: from entry 1
- build.01: from entry 2
- build.05: from entry 2
- cascade.01: from entry 3
- cascade.02: from entry 3
- theme.06: from entry 3
- theme.03: from entry 4
- pre-port.05: from entry 4
- theme.05: from entry 5
- style.06: from entry 6
- style.09: from entry 6
- style.08: from entry 6
- style.07: from entry 7
- cascade.04: from entry 7
- style.13: from entry 8
- build.07: from entry 9
- build.08: from entry 10

## Not turned into rules

- Entry 14 is a mistake in this proof's defect script, fixed there; entry 15 is about the judge, not the pair.
- The one-line change of the API address in `saga.ts` on both sides is setup of this proof, not a rule of the pair.
