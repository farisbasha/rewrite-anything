# Thirteenth sample: pre-registration (run once)

Written 21 December 2026, **before the port exists and before any native (Android) capture**. The web original was built and loaded in headless
Chrome only to check the requirements below and to choose the states. Nothing was ported, and the port is not dry-run.

Why a thirteenth sample: the twelfth (StayNest) was NO-GO, 0 of 15, and shares the tenth sample's author and shell. The coordinator asked for a
sample **from a different author and app shell than samples 10 and 12**; requirement 10 of the search makes that mechanical. Since the twelfth run
the pack has `a11y.11`, `layout.18`, `determinism.10` and the porter's self-check list (`snippets/rule-triggers.mjs`, `fidelity.09`, #817).

## Judge

**The run is judged by rewrite-anything commit `23499e1cd5038fc158b70922a1ec049e6500f090`** (`judge_ref` of `expo-dev-proof.yml`), `main` on
21 Dec 2026. Only the port folder (`packs/react-web-to-expo/examples/finora-expo`) and this folder come from the run's own ref. The run counts only if
its `judge.json` shows `judgeCommit` equal to the commit above, `walkerEqualsJudgeSnippet: true`, `workflowSameAsJudge: true` and `flowSha256`
equal to `f00e07d4156d01c6a8e9dca020344a5bc505d2f46891df0ee3b741bf25104d2f`.

**What the check does differently from the twelfth run's judge (`31ce69b8`):** a relation finding needs a relative shift above the position
tolerance (#758); the in-app walker takes an Android `expo-linear-gradient` fill and a control's covering first child (`Pressable > View`) as the
painted box, and a gradient in the port where the original paints one flat colour is a finding (#816); and #820 (another lane) measures a native
port's frames through Chromium's rounding as for a WebView original. Each was reviewed and merged before this registration.

## Sample

- [nayra-singh/finora](https://github.com/nayra-singh/finora) ("Finora") pinned at `074df543870076e6b3a8fdd662b242285c8ffff6`, MIT (`LICENSE`,
  "MIT License, Copyright (c) 2026 Nayra", checked at the pin). React 19, react-router-dom 7 (`HashRouter`), Vite 8, TypeScript, Tailwind 4,
  recharts (SVG), lucide-react, Inter from `@fontsource-variable/inter` (bundled, no third-party font host). Demo data seeded in code on first load
  (its own seeded `mulberry32`) and kept in `localStorage`; no network call. 6,391 lines of ts, tsx and css. No images (only `public/favicon.svg`).
  No `alert`/`confirm`. **Lockfile at the pin**: the registered install is `npm ci`.
- Routes (hash): `/`, `/transactions`, `/budgets`, `/analytics`, `/recurring`, `/settings` (six, plus a catch-all). Every state starts at `/` and
  navigates by the app's own menu, as a user does; a hash route is not opened by a deep link on either side.
- **How it was chosen:** [`SEARCH.md`](SEARCH.md), criteria committed before the search (`d9e0eb51`, kept on branch `expogate7/s13-criteria`); the first that meets requirements 1 to 10 in
  the fixed ordering. **Another author and another app shell than samples 10 and 12** (requirement 10: author not of samples 1 to 12; none of the
  shell's `auth.jsx`, `toast.jsx`, `store.jsx`, `Layout.jsx`; TypeScript, Tailwind and a hash router against their JavaScript, plain CSS and browser
  router). The lane ran the search and has read the earlier samples' records: not held out.
- Requirement 4 details, read at the pin: visible validation messages ("Enter a valid amount greater than zero.", "Choose a category." in the Add
  Transaction dialog); in-page dialogs (Add Transaction, Create Budget, the delete confirmation); lists (transactions, budgets, recurring); pages longer
  than the screen; a closed off-canvas menu.
- Requirement 9, on the web side (headless Chrome on macOS, `--device android-emulator-34`, 384 x 808 dp, with this lane's build of the judge
  commit `23499e1c`): all 12 states reached; every page exactly 384 dp wide (`doc.w`); captures `pa` and `pb` identical
  (`rwa web compare`: 12 of 12 at 0.0 dp, 0 %, dE 0); every tree lists Inter Variable 100 to 900. The registered run captures on hosted Linux.
- Strings that name companies as data (a recurring "Spotify" and "Netflix" payment, "UPI") are text, not brand marks (requirement 6 is about marks
  and photos).

## States (12)

Every state starts from a fresh load with empty storage at `/` (the dashboard). The exact script is [`flow.json`](flow.json).

| State | Reached by |
|---|---|
| dashboard | load |
| menu | tap "Open navigation menu" |
| add | tap "Add Transaction": the dialog |
| add-invalid | tap "Add Transaction", then the dialog's "Add Transaction" with the form empty: the two messages |
| transactions | menu, "Transactions" |
| transactions-no-match | menu, "Transactions", type "zzzz" into the search field, blur |
| budgets | menu, "Budgets" |
| budgets-create | menu, "Budgets", "Create Budget": the dialog |
| budgets-delete | menu, "Budgets", "Delete Food budget": the confirmation |
| analytics | menu, "Analytics" (recharts) |
| recurring | menu, "Recurring" |
| settings | menu, "Settings" |

`ci.json` (added with the port, as written here; the repository's tests need the port folder it names):

```json
{
  "web": { "repo": "https://github.com/nayra-singh/finora", "sha": "074df543870076e6b3a8fdd662b242285c8ffff6",
           "install": "npm ci --ignore-scripts --no-audit --no-fund", "build": "npx vite build", "dist": "dist", "device": "android-emulator-34" },
  "flow": "packs/react-web-to-expo/proof/finora/flow.json",
  "port": "packs/react-web-to-expo/examples/finora-expo",
  "androidPackage": "dev.rewriteanything.finora", "scheme": "finora-expo",
  "device": { "width": 1080, "height": 2408, "density": 450 },
  "fieldNames": {
    "input[placeholder='Description, category, method, notes…']": "Search"
  }
}
```

## The run

- A fresh porter (`claude -p` with commit attribution switched off, started from a prompt that names this folder, the pack and the original; it is not shown
  the captures of the original beyond what `rwa web capture` gives it, and the "no copying the answer" rule applies) ports the 12 states, runs the
  pack's rule list (`fidelity.09`), and runs the launch step (`port-launch.yml`) before the registered run. Its log and `LAUNCH.md` are committed with
  the port; a no-copy audit (`audit.py` as for the twelfth) runs before the port is merged.
- **One** registered dispatch of `expo-dev-proof.yml` with `judge_ref` = the commit above and `sample` = this folder's `ci.json`. GO is 12 of 12
  PASS with the noise floor; anything else is NO-GO and is recorded as it is. A run that ends without a verdict (an infrastructure fault before the
  compare) is recorded and repeated once with the same commit, as for the twelfth.
