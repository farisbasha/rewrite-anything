# PORT-LOG: Finora to Expo

The port of the thirteenth sample (`packs/react-web-to-expo/proof/finora/PREREG.md`), made with `packs/react-web-to-expo` only.
No number in the port was taken from a capture, a screenshot, an element tree's rectangles or a judge's output (the one
exception in the other direction: I sampled pixel colours of the port's own launch screenshots to see whether the scrim covered
the header; the fix's values, z 30/40/50, come from the source's classes); the web-ref screenshots and
trees were opened for structure only (which elements, which names, which states). No other example port of this pack was opened.

## Files read

Pack: `SKILL.md`, `AGENTS.md`, `pack.yaml`; `checklists/pre-port.md`, `per-unit.md`, `fidelity.md`, `done-when.md`; every file in
`mappings/` (`README.md`, `accessibility.md`, `bootstrap-pages.md`, `determinism.md`, `forms.md`, `layout-and-text.md`,
`routing.md`, `stacking.md`, `tailwind.md`, `text-structure.md`); `snippets/README.md`, `determinism.ts`, `rwa-rn-tree.ts`,
`web-outline.mjs`, `rule-triggers.mjs` (run), `capture-android.mjs` (the launch and tap parts). `proof/finora/PREREG.md`,
`flow.json`, `ci.json`.

Repository: `AGENTS.md`, `harness/contrib/pack-app.md`, `docs/rn-tree.md`, `.github/workflows/port-launch.yml` (read only),
`scripts/expo-dev-proof.sh`, `src/modes/app/drivers/android/flow-target.ts`, `launch-check.ts`. For the SDK 58 versions and the
`app.json` / `tsconfig.json` shape: `examples/streaks-expo/package.json`, `app.json`, `tsconfig.json` and
`examples/nextjs-realworld-expo/package.json` (top-level repository examples, not ports of this pack; no number taken).

Original (`/Users/basha/rwa-local/expogate7/s13/src`): `LICENSE`, `package.json`, `package-lock.json` (the lucide-react pin),
`index.html`, every file under `src/` (`main.tsx`, `App.tsx`, `index.css`, `types/`, `constants/`, `data/demoData.ts`,
`services/storage.ts`, `context/`, `utils/`, `pages/`, `components/{ui,layout,dashboard,transactions,budgets,goals,analytics,recurring,settings}`).
The original's built CSS `web/src/dist/assets/index-B-8huxY7.css` for the Tailwind 4 theme (tw.01): spacing, text sizes and
line heights, radii, tracking, leading, preflight.

Structure only: `web-ref` outlines (through `snippets/web-outline.mjs`) and screenshots of dashboard, menu, add-invalid,
analytics and settings: the names of controls, their roles and declared states, which texts are visually hidden.

Also: `/Users/basha/rwa-local/expogate7/s13/check.sh` and `launch.sh`.

Launch results (the port only): run 50695029996: `opens.md`, the screenshots of dashboard, menu, add-invalid,
transactions, transactions-no-match, budgets-create, budgets-delete, analytics, recurring, settings (opened); run 50697595781:
`opens.md`, `metro.log` (grep for errors), the screenshots of budgets-create, add, budgets (opened), every state screenshot
pixel-sampled at one point, `root.png` compared with `state-dashboard.png` (the same file).

Out of scope by mistake: one `grep -rn` over `packs/react-web-to-expo` for "package.json / app.json" printed matching lines from
other folders under `proof/` (grocery, staynest, expenseflow, fitpulse: search and registration prose about `package.json`
pre-filters). Nothing in them is about the port and nothing was used.

## Commands run

- `node packs/react-web-to-expo/snippets/web-outline.mjs <web-ref tree>` (structure of the states listed above).
- `node packs/react-web-to-expo/snippets/rule-triggers.mjs /Users/basha/rwa-local/expogate7/s13/src > RULES.md`.
- `cmp packs/react-web-to-expo/snippets/rwa-rn-tree.ts src/rwa-rn-tree.ts` (same).
- Not on the list I was given, logged here: `npm view` (registry metadata only, nothing installed in the repository) for
  `expo@58.1.3` dependencies (expo-font ~58.0.12), `lucide-react-native@1.94.0` / `@1.31.0` (licence ISC, peer react-native-svg),
  `@expo-google-fonts/inter@0.4.3` (licence "MIT AND OFL-1.1"), `@react-native-async-storage/async-storage@2.2.0`,
  `expo-router@58.1.1` peers; `python3` and `sed` for file edits and for filling `RULES.md`; `cat`, `grep`, `ls`, `cp`, `mkdir`.
- Typecheck. `/Users/basha/rwa-local/expogate7/s13/check.sh` as given fails before installing:
  `git archive HEAD packs/react-web-to-expo/examples/finora-expo | tar -x --strip-components=3` keeps the `finora-expo/` folder,
  so `shasum $C/package.json` finds no file (`set -e` exits; nothing was typechecked). I did not edit the script. I ran a copy,
  `/Users/basha/rwa-local/expogate7/tmp/check4.sh`, that differs only in `--strip-components=4` (same lock, same folder, same
  `npm install --ignore-scripts` and `npx tsc --noEmit`). First run: 13 error lines (refs typed `View` in RN 0.88, where `View` is
  a function component: now `HostInstance`; the button size table typed `typeof TEXT.sm`). Second run (416b3a64): `TSC-OK`. Third run (bb883408, after the stacking fix): `TSC-OK`.
- Launch: `/Users/basha/rwa-local/expogate7/s13/launch.sh` twice, one at a time; results in `proof/finora/LAUNCH.md`.
- On the launch results: `python3` with PIL to sample pixel colours of the screenshots and to compare `root.png` with
  `state-dashboard.png`; `grep -ciE "FATAL|ReactNativeJS.*Error|Something went wrong" metro.log` (0).
- `rmdir src/state` (an empty folder of the port).
- `node dist/src/cli.js pack check packs/react-web-to-expo`, `node dist/src/cli.js agents sync`, `git`.

## Pack rules applied

Every rule the original's source touches is in `RULES.md` with the port's place or why it does not apply (fidelity.09). In short:
determinism.01/.02/.03/.06/.07/.08/.09/.10 (snippet installed in `index.ts` before the router; reseed per navigation; a fresh
start; hand-written en-IN formats; ids without crypto; the 4500 ms toast); routing.01/.06/.10/.12 (one file per route, the
`*` redirect, one shell around `Slot`); a11y.02/.06/.07/.08/.09/.10; form.05/.07/.09/.11/.13; stack.09/.10; text.07/.08/.14;
layout.05/.09; tw.01 (tokens from the built CSS in `src/theme.tsx`). pre-port.07: the web features out of scope are listed in
`MAPPING.md`.

## Where the pack had no rule, and what I did

1. **Charts.** recharts has no React Native counterpart and the pack no chart rule. `src/ui/charts.tsx` draws the area, bar and
   donut charts with react-native-svg from the source's props (heights 256/224/192/160, radii, `maxBarSize`, colours, ticks as
   recharts computes them, monotone curve). Each chart is one Svg, an image in the in-app tree, as the web's svg is.
2. **The recharts measurement span** (hidden `₹0` / `₹15K` texts in the web tree) is a library artefact: not reproduced.
3. **Radio buttons.** The theme options are `role="radio"` with `aria-checked`. The web tree lists them as buttons with a
   checked state; the walker maps a React Native `radio` to `checkbox`. I kept role button with `checked` (a11y.09 for the state).
4. **Progress bars.** `role="progressbar"` with `aria-label`: the walker has no progressbar role, and a View with a label and no
   mapped role is listed as a `label` node. The label is an `accessibilityHint`, the value an `accessibilityValue`.
5. **Labels on containers.** `aria-label` on a `nav`, a `section`, a `radiogroup` or a `role="group"` ("Chart time range",
   "Transaction type", "Theme") is not put on the View: it would be listed as an extra label.
6. **Portals and dropdowns.** Dialogs are `createPortal` to `document.body`; the month list and the search panel are absolute
   boxes outside their parent. On Android a child outside its parent's bounds gets no touches, so all of them go through
   `src/ui/Portal.tsx` (a host at the root, after the app in tree order), dropdowns at an anchor measured with `measureInWindow`.
7. **`Slot`, not `Stack`.** react-router renders one route; `Slot` mounts one. `router.navigate` instead of `push`; the Android
   back button has no route history (the web's has one).
8. **Fonts.** Inter from Google Fonts in `index.html` → `@expo-google-fonts/inter` (licence MIT AND OFL-1.1), four weights.
   Nothing is drawn until the fonts are loaded or failed.
9. **Icons.** lucide-react → lucide-react-native at the same version, 1.31.0 (ISC, checked). Each icon in a View hidden from
   accessibility.
10. **Storage.** `localStorage` → AsyncStorage (async): a load before the first screen, writes fire and forget.
11. **en-IN.** Number grouping (12,34,567), compact K / L / Cr, `Sept` for September, `AED ` with a no-break space: written by
    hand from the en-IN rules as I know them; `Sept` and AED are not seen in any registered state, so not checked.
12. **Selects and dates.** form.13 for selects (an options sheet of my own). Date fields are TextInputs with the ISO value, as
    the web tree lists them; no date picker.
13. **Import / export.** No file picker without a new native module: Import CSV keeps its name as a label and does nothing.
    Export hands the CSV text to the system share sheet (React Native `Share`); the toast is the source's. The import report
    dialog draws the three counts only: the original's "Failed rows" list (`result.failed > 0`) and `handleImport` are not
    ported, since no file can be chosen and no state reaches the dialog.
14. **Validation.** `PREREG.md` describes add-invalid as "the two messages"; the original's `validate()` on an empty Add
    Transaction form gives three (amount, category, description). The port follows the source: three messages. In the launch
    screenshot two are in the first viewport and the third is under the scroll, below the Description field.
15. **CSS margin collapse.** A PageHeader's `mb-6` inside a `space-y-6` parent collapses to 24: `PageHeader flush` drops the margin
    where the parent's gap gives it.
16. **Not drawn:** `backdrop-blur` (header, scrim), `ring-*` (box-shadow), hover and focus styles, transitions.
17. **List heights.** The month list's `max-h-64` (MonthSelector.tsx:78) is not applied: the port's list takes its full
    height (no registered state opens it). The search results keep `max-h-80` (320 dp) and dialogs `max-h-[92vh]` (92 %).
18. **Highlight ring** of a transaction opened from search (`ring-2 ring-brand`): drawn as the card's border colour, the width
    unchanged so the layout stays.

## Launches

See `proof/finora/LAUNCH.md` for the last table and its run id; fixes between launches are listed below.

1. Run 50695029996 (commit a3c64c5f): every route opens and all 12 states are reached. Screenshots read: with a dialog open
   (add, add-invalid, budgets-create, budgets-delete) the header was not dimmed by the scrim. Cause: the header carries
   `zIndex: 30` (the web's `sticky z-30`) and the overlays of `src/ui/Portal.tsx` carried none, so the header was drawn over
   them. Fix: each overlay takes the original's z (Modal `z-50` by default, the search panel `z-40`, the month list `z-30`, later
   than the header in the tree). No pack rule covers z-index between a sticky header and a portal; stack.09 is the nearest.
   Also checked in the screenshots: add-invalid shows the three messages; transactions-no-match shows "Showing 0 of 159" and
   the empty state; the drawer, budgets dialogs, analytics, recurring and settings draw. The Rent rows' shirt icon is the
   original's fallback for a category that is not in the list (`categories.ts`).
2. Run 50697595781 (commit bb883408): every route opens and all 12 states are reached. With a dialog open the header is now
   under the scrim (add, add-invalid, budgets-create, budgets-delete); the other states unchanged; no error in the log. This is
   the table in `proof/finora/LAUNCH.md`.
