# Port log: html-to-react

Written while porting, not after. Each time the original surprised me, the pack was silent or wrong, or a proof run found a
difference, one entry. Card: `harness/contrib/pack/3-port.md`.

## What I read

- `harness/contrib/pack.md` and its step cards, `harness/contrib/pack-web.md`, `docs/web-proofs.md`.
- `packs/jquery-to-react` and `packs/backbone-to-react` (the closest web pairs: no build step on the original side).
- The original at `7abac751`: `index.html`, the 15 files of `pages/`, `assets/js/*.js`, the three stylesheets.

## Log

1. Before the port (pre-registration): a 43-state flow ran past the hosted judge job's 45-minute limit (run 50659611992,
   cancelled while comparing; about 11 s per capture on these long pages with large photographs). Cut to 29 states before the
   pre-registration was committed. Kept as a planning rule for big static sites.
2. Before the port: on the phone the first flow clicked the logo instead of the hamburger (`.hamburger, .navbar__logo`: the
   capture clicks the first visible match in document order, and the logo comes first). Fixed to `.hamburger, .hero h1` (an
   element after the hamburger that is harmless on the desktop) before the pre-registration. Evidence: run 50659611992,
   `menu-open` address `/index.html` on both viewports.
3. Before the port: a click on a submit button does not scroll the page, so on the phone the error messages under a form below
   the fold were never in the captured viewport (and the structure check reads only the viewport). Every submit became
   `press: Enter` in a field: the field is focused and scrolled into view, the form submits as a person's Enter does.
4. Before the port: the capture waits for the page's own timeouts of up to 5 s, so the success message that form-validation.js
   hides after 5000 ms is already gone in `contact-sent` and `admissions-sent` (run 50670713572). Recorded in PREREG.md as a
   predicted miss (`success-message-missing`).
5. Diffing the copies (pre-port.02) with an HTML5 parser: 2 header variants (the home page's has no ARIA roles and carries
   `aria-expanded="false"` and white space between the hamburger lines) and 4 footer texts (home, about, list pages, detail
   pages). One `Layout` with props (`src/site/Layout.tsx`). A first quick parser that counted depth by tags put the gallery's
   footer inside `<main>`; parse5 (the browser's algorithm) does not. Every conversion since uses parse5.
6. `pages/404.html` links only `style.css` and `animations.css` (no `responsive.css`) and loads no script: no theme attribute,
   no icons, no scroll-to-top button. In a single-page application every stylesheet of the shell applies to every route: the
   404 route disables the `responsive.css` link and removes `data-theme` in a layout effect (`src/App.tsx`).
7. Lucide 0.424.0 names `check-circle` only as an alias of `CircleCheck`; the vendored script resolves aliases, so the port maps
   the alias to `CircleCheck` (`src/site/Icon.tsx`). `createIcons` keeps every attribute of the `<i>` and puts
   `lucide lucide-<name>` before its classes.
8. React renders into `<body>` (`createRoot(document.body)`) with the module script in `<head>`, so `header`, the overlay, the
   drawer, `main` and `footer` stay children of `<body>` as in the page files (layout.03).
9. A native GET form whose fields have no `name` (the footer newsletter on pages without the validation script) loads
   `blog.html?`; React Router drops a lone `?` from the address, so the port shows `/pages/blog.html`. Not visible on the page.
10. First local run, desktop, macOS Chrome (one machine, not a proof): 28 of 29 states pass both checks at 0 px; `menu-escape`
    was not captured on either side (a CDP timeout while the Mac was at load 16; the hosted runs captured it).
11. First hosted run (run 50678571856, `failOn: none`): 56 of 58 results pass, all at 0 px. `blog-newsletter` failed on both
    viewports: the structure check found the "Scroll to top" button in the port and not in the original, the pixel check
    11391 px (desktop) and 1361 px (phone), all of it the button. The original reloads `blog.html` and starts a new document at
    the top, so the button is hidden; the port's `useScrollY` read `window.scrollY` while rendering the new route, before
    `App`'s layout effect scrolled to the top, and kept the footer's offset. The macOS run passed this state: whether a scroll
    event arrives after the reset is a race. Fix: the state starts at 0 and reads the offset in its effect
    (`src/site/Layout.tsx`).
12. Second hosted run (run 50684441189, `failOn: any`, the port after entry 11): 58 of 58 results pass. The phone's noise floor
    was 3 px in this run (the two original captures differed on all three attempts; the measured floor was 3 px); `contact-short` on the phone
    differed by 3 px and passed within it. Every other result 0 px. The capture job took 26 min 49 s against 8 min 41 s in
    run 50678571856 with the same flow (the hosted runner, not the port), 3 minutes under the job's 30-minute limit; the judge
    27 min 54 s of its 45. A ledger run on a slow runner can time out: the answer is a rerun, never fewer states after the
    pre-registration.
13. The first planted-defect run (50678885684) was started on the port before entry 11 and cancelled after two hours: its
    control row includes `blog-newsletter`, so its verdicts would describe a port that is not the one submitted. Rerun on the
    final port.

## Turned into rules

- pre-port.07: from entry 1
- pre-port.05: from entry 2 (already written; the entry is its first evidence)
- pre-port.08: from entry 3
- pre-port.02: from entry 5 (confirmed)
- layout.07: from entry 6
- layout.08: from entry 5
- asset.03: from entry 7 (confirmed)
- layout.03: from entry 8 (confirmed)
- state.11: from entry 11

## Not turned into rules

- Entry 4: a property of the capture (it waits for short timers), recorded in PREREG.md; no port rule can show a message the
  capture never sees.
- Entry 9: the lone `?` is a React Router detail with no visible effect; noted for a future flow that compares addresses.
- Entry 10: a local machine's load, not the port.
- Entry 12: runner speed; the time budget is already pre-port.07.
- Entry 13: the order of runs, not the port.
