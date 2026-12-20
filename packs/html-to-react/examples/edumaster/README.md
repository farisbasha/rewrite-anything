# EduMaster: hand-written HTML, CSS and JavaScript to React 19 with React Router

A multi-page education site ([muhammad-usman-web-dev/edumaster-multi-page](https://github.com/muhammad-usman-web-dev/edumaster-multi-page)
at 7abac751, MIT): 17 page files, one stylesheet set, vanilla scripts for the drawer menu, the theme switch, scroll reveals,
counters, the course filter and search, card links, the FAQ and the form validation. Pre-registered in
[PREREG.md](../../proof/PREREG.md) before the port was written. The pack's status comes from the proof ledger, written only by the
hosted run on `main`; nothing on this page is that run.

| File | What it does |
|---|---|
| build-original.sh | copies the site at the pinned commit (`index.html`, `pages/`, `assets/`, `Images/`) |
| build-port.sh | builds [port/](port/) (`npm ci`, `npm run build`) and copies the original's photographs next to it |
| port/ | the React port: Vite 6, React 19, React Router 7, one route per page file at the same address, the same three stylesheets |
| flow.json | the 29 pre-registered states, on a phone (384 px) and a desktop (1280 px) |
| web-proof.json, gate.sh | the hosted proof's settings and the local run |
| mutants.sh | the planted-defect runner (20 defects and an unchanged control copy) |

## What is compared

The 29 states of [flow.json](flow.json), each from a fresh load of its own address, on both viewports: page loads, the scrolled
home page (solid navbar, reveals, counters, scroll-to-top), the hero search into `courses.html?search=`, the drawer opened and
closed with Escape on the phone, the theme switch and its persistence to the next page, the course filter, search and deep link,
card clicks to the detail pages, the FAQ, the newsletter forms (validated and native), the admissions and contact forms (empty,
blur, too short, the browser's own email check, sent) and the 404 page. Each result is the structure check (the element tree of
the viewport) and the pixel check against the noise floor (the original against itself: 0 px), plus the console. Fonts come from
Google Fonts on both sides; the photographs are the original's files on both sides.

## How the port was made

The page files' markup between header and footer was converted element by element with an HTML5 parser (parse5; the pack's
[html-to-jsx snippet](../../snippets/html-to-jsx.mjs) is the general form of that converter); the copies of the header and footer became one `Layout` with props; every
script became state and effects (`src/site/`); the stylesheets are unchanged in `public/assets/css/`. React renders into `<body>`
so the page's top-level elements keep their parents. [PORT-LOG.md](../../proof/PORT-LOG.md) lists every finding.

| Run | Where | Port | Result |
|---|---|---|---|
| local | macOS Chrome, desktop only (not a proof) | as first written | 28 of 29 at 0 px; `menu-escape` not captured (machine load) |
| 50678571856 | hosted, branch, `failOn: none` | as first written | **56 of 58**; `blog-newsletter` failed on both viewports: the scroll-to-top button stayed visible after the native form reloaded the page (PORT-LOG 11) |
| 50684441189 | hosted, branch, `failOn: any` | + the scroll offset read after the route's scroll reset (`state.11`) | **58 of 58**: structure, pixels and console; noise floor 0 px on the desktop, 3 px on the phone (the original against itself), `contact-short` on the phone at 3 px |

The ledger entry is the run on `main` after the merge (`rwa ledger show html-to-react`).

## Planted defects

[DEFECTS.md](../../proof/DEFECTS.md): DEFECTS_SUMMARY

## Not covered

Everything under "Not compared" in [PREREG.md](../../proof/PREREG.md): `pricing.html` and the other 13 states dropped to fit the
hosted judge's time limit, hover and focus styles, smooth scrolling, the theme that follows `prefers-color-scheme`, the back
button and history entries, the two forms' success messages (hidden again by their 5 s timer before the capture), the document
title and meta description, other browsers. Learned while porting:

- the address after a native GET form with no named fields: the original loads `blog.html?`, React Router shows `blog.html`
  (PORT-LOG 9; no state compares addresses);
- a page file reloaded by the browser starts a new document; the port keeps one document, so any state read from `window` during
  render can carry over from the previous route (PORT-LOG 11; only the scroll offset is reached by a state).

## Reproduce it

```bash
npm ci && npm run build
RWA=$PWD/dist/src/cli.js packs/html-to-react/examples/edumaster/gate.sh /tmp/edumaster-work
```

`node scripts/web-proof/check.mjs packs/html-to-react/examples/edumaster` validates the folder.
