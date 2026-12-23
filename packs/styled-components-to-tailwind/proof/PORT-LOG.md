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

## Not turned into rules

- The one-line change of the API address in `saga.ts` on both sides is setup of this proof, not a rule of the pair.
