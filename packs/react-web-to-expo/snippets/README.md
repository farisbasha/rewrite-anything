# Snippets

Copy these into your port. The only code in this pack lives here and in `examples/`.

## Flow file for `rwa web capture` and the Android capture

Every state starts from a fresh page load with empty storage. Actions are applied in order: `tap`, `type`, `goto` (web only), `scroll` (dp from the top),
`blur` (focus off the field), `wait`. A state that cannot be reached is written down as `<state>.failed.json`; the others are still captured, and a
comparison fails it.

```json
{
  "start": "/",
  "states": [
    { "name": "home" },
    { "name": "daily", "actions": [{ "tap": "Daily practice 10 questions" }] }
  ]
}
```

`tap` matches a control by its accessible name (aria-label, else its text without `aria-hidden` parts). The
same names must exist in the port: the Android capture in `examples/shiyi-expo/gate` taps by the same string.

## Determinism for the port

`determinism.ts` mirrors the web driver:
frozen `Date`, seeded `Math.random`, and `reseed()` to call at each navigation. Install it in `index.ts` before
`registerRootComponent`, and keep it behind `EXPO_PUBLIC_RWA_SEED` and `EXPO_PUBLIC_RWA_NOW`.

## Seeded defects

[`examples/shiyi-expo/src/rwa-defects.ts`](../examples/shiyi-expo/src/rwa-defects.ts) and its uses in
`HomePage.tsx` show how to plant known defects behind `EXPO_PUBLIC_RWA_DEFECT` to test the check.

## Outline of a web capture (before you write a screen)

`node snippets/web-outline.mjs web-ref/<state>.tree.json` prints every text and control of a state with its frame and the
structure the port has to keep: `RUN` (one `Text` with nested spans), `TEXT` (a separate `Text`), `fold` (inside a `RUN`),
`CTRL` (a control with its accessible name), and which neighbours sit in a row or a stack. It reads the tree only; it
changes nothing. Rules: `mappings/text-structure.md`, `mappings/stacking.md`, `mappings/forms.md`; checklist: `checklists/fidelity.md`.

## Rules the original touches (the porter's self-check list)

`node snippets/rule-triggers.mjs <original src> [--json]` reads the original's CSS and code (never a capture) and prints a table: each
rule of this pack that a pattern in the source touches (a `linear-gradient`, a badge inside a `<button>`, `Math.random`, a glyph
before a label, a `<select>`), how often, and the first places. Save it as `RULES.md` and fill in where the port applies each rule
(`checklists/fidelity.md`, `fidelity.09`). A trigger is a hint that a rule may apply, not proof that it does.

## Capture the port on a phone or emulator

`capture-android.mjs` writes `<state>.png` and `<state>.tree.json` for every state of the flow from a port running against Metro: in Expo Go
(default) or as your own debug build (`RWA_APP_PACKAGE`, `RWA_APP_SCHEME`). With `RWA_TREE=1` it asks the in-app tree source (`docs/rn-tree.md`) for
the tree. The hosted-emulator workflow `.github/workflows/expo-dev-proof.yml` runs it without a phone (`docs/web-to-expo.md`, Hosted emulator).

## Measure how wide Chrome draws a select

`select-width.mjs` measures, in the local Chrome, how much wider a `<select>` sized by its options is than its widest option, its padding and its
border (`form.10`). Run it from a built rewrite-anything checkout: `CI=1 node packs/react-web-to-expo/snippets/select-width.mjs dist`. The
numbers it printed on Linux and macOS: `proof/platform/select-width.txt`.

## Measure how wide Chrome draws a date field

`date-width.mjs` prints the width Chrome gives an `<input type="date">` with no width of its own, for a font and padding (`form.12`):
`CI=1 node packs/react-web-to-expo/snippets/date-width.mjs dist "13.5px Inter" "9px 12px"`. Measured values: `proof/platform/date-width.txt`.

## Measure how Chrome draws a control the page does not style

`ua-controls.mjs` prints, for a bare `button`, `select`, text and date `input`, `textarea` and checkbox, the border, background, colour, padding,
font, radius and size Chrome gives it, optionally under the page's own CSS (`form.14`):
`CI=1 node packs/react-web-to-expo/snippets/ua-controls.mjs dist "button,input{font:inherit}"`. Measured values: `proof/platform/ua-controls.txt`.
Run it on Linux for a hosted run: macOS Chrome draws a select on white.
