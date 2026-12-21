# MAPPING: Finora (React 19 + Vite + react-router HashRouter + Tailwind 4) to Expo Router

Original: <https://github.com/nayra-singh/finora> at `074df543870076e6b3a8fdd662b242285c8ffff6` (MIT, `LICENSE-original`).
Port: Expo SDK 58, React Native 0.88, expo-router with `Slot`. Every number below comes from the original's source or its built
CSS (`dist/assets/index-*.css` of the registered `npx vite build`), never from a capture. Rule ids are the pack's
(`packs/react-web-to-expo/mappings/`); the per-rule places are in `RULES.md`.

## Structure

| Original | Port | Rule |
| --- | --- | --- |
| `main.tsx` + `App.tsx` (HashRouter, `<Routes>`) | `index.ts` (determinism first, then `expo-router/entry`), `app/_layout.tsx` | determinism.01, routing.01 |
| `AppShell.tsx` (header, desktop sidebar `hidden lg:block`, drawer `{mobileNavOpen && …}`) | `app/_layout.tsx` `AppShell`, `MobileDrawer` mounted only while open | routing.12, a11y.10 |
| `Route path="/"` … `"/settings"` | `app/index.tsx`, `transactions.tsx`, `budgets.tsx`, `analytics.tsx`, `recurring.tsx`, `settings.tsx` | routing.01 |
| `Route path="*"` → `<Navigate to="/" replace/>` | `app/+not-found.tsx` `<Redirect href="/"/>` | routing.06 |
| `navigate()`, `<Link>`, `<NavLink>` | `router.navigate(path)`; active look from `usePathname()`, no state | routing.10, routing.12, a11y.07 |
| `FinanceProvider` + `localStorage` (`services/storage.ts`) | same reducer; AsyncStorage, loaded once, nothing drawn before it is loaded | determinism.03, determinism.06 |
| `crypto.randomUUID()` (`utils/id.ts`) | counter + `Date.now()` | determinism.08 |
| `Intl.NumberFormat('en-IN')`, `toLocaleDateString('en-IN')` | written out by hand in `src/utils/currency.ts`, `src/utils/dates.ts` | determinism.07 |
| `createPortal(…, document.body)` dialogs | `src/ui/Portal.tsx` host at the root, overlays after the app in tree order | stack.09 |
| `Modal.tsx` (`max-h-[92vh]`, `flex-1 overflow-y-auto` body, footer below) | `src/ui/Modal.tsx`: bottom sheet, `maxHeight: '92%'`, ScrollView body, footer below | form.11 |
| `<select>` (`ui/Select.tsx`, `w-full`) | `src/ui/forms.tsx` `Select`: TextInput showing the option label, an options sheet on press | form.05, form.13 |
| `<input type="date">` | a TextInput holding the ISO value (as the web tree lists it); no date picker | form.05 |
| recharts `AreaChart`, `BarChart`, `PieChart` | `src/ui/charts.tsx` drawn with react-native-svg (one image each) | none (PORT-LOG.md) |
| lucide-react icons | lucide-react-native 1.31.0 (the original's lock pins lucide-react 1.31.0) | a11y.02 |
| Inter from Google Fonts (`index.html`) | `@expo-google-fonts/inter`, weights 400/500/600/700 | none (PORT-LOG.md) |

## Mismatches handled (fidelity.08)

| Where | Web | Port | Rule |
| --- | --- | --- | --- |
| Every button with an icon | name = text only | `accessibilityLabel` = the web's name, icons `aria-hidden` | a11y.02 |
| Week / Month / Year, Expense / Income | `aria-pressed` | `selected` true or false | a11y.08 |
| Month button, header search | `aria-expanded` | `expanded` | a11y.09 |
| Next month at the current month, Delete everything until RESET | `disabled` | `disabled` | a11y.09 |
| Theme options (`role="radio"`, `aria-checked`) | listed as buttons with `checked` | role button, `checked` | a11y.09 (role: PORT-LOG.md) |
| Import CSV file input (`sr-only`) | a hidden textbox named `Import CSVBring transactions back from a file` | 1 dp accessible View with that label | a11y.06 |
| Budgets section titles | `uppercase tracking-wide` | source string + `textTransform`, `letterSpacing` 0.025 em | text.07, text.08 |
| Titles, stat values, brand | `tracking-tight` | `letterSpacing` -0.025 em in dp | text.08 |
| Text sizes | `--text-*` with `--text-*--line-height` | `TEXT` in `src/theme.tsx` (12/16, 14/20, 16/24, 18/28, 20/28, 24/32, 36/40, 48/48) | tw.01 |
| Placeholders | `placeholder:text-ink-muted` | `placeholderTextColor` ink-muted | form.07 |
| Validation | `FieldError` under the field after submit | same strings, same condition, same place | form.09 |
| Header | `sticky top-0 h-16 border-b` | 64 dp under the top inset, outside the page ScrollView | stack.10 |
| Card shadow | `shadow-card` | `elevation: 1` (not compared) | layout.05 |
| Toast | removed after 4500 ms | same | determinism.09 |
| Search footer | `<kbd>↑</kbd> <kbd>↓</kbd> Navigate` in an inline span | one Text `↑ ↓ Navigate` | text.14, layout.09 |

## Web features out of scope (pre-port.07)

- Import CSV: there is no file picker without a new native module; the control's name is kept (a11y.06), choosing a file does nothing.
  The import report dialog draws the three counts only (the "Failed rows" list is not ported); no state reaches it.
- Export CSV: the browser download becomes the system share sheet with the same CSV text; the toast is the same.
- Keyboard shortcuts (Ctrl/Cmd+K for search, arrow keys and Enter in the results, Escape) are dropped; the Android back button
  closes a dialog and the search panel as Escape does.
- recharts tooltips (hover) and the recharts measurement span (the hidden `₹0` / `₹15K` labels in the web tree) are not reproduced.
- `backdrop-blur` on the header and the dialog scrim, `ring-*` focus and selection rings (box-shadow): not drawn.
- The desktop layout (`lg:` sidebar, `md:` transactions table): not drawn at 384 dp, as on the web.
- The native option sheet of a select and the date picker are not compared (form.05).
