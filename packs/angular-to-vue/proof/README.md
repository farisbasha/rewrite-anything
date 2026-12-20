# Proof

Pre-registered in [PREREG.md](PREREG.md): the Angular RealWorld (Conduit) application (realworld-apps/angular-realworld-example-app at
a7a19c51, Angular 21.2), 26 states at a phone and a desktop size, ported to Vue 3.5 with Vue Router, Pinia and Vite in
[examples/conduit/port](../examples/conduit/port/).

Status: experimental until the report is reproduced in this project's CI (the proof ledger decides).

## Result

Hosted run on the port's branch: [web-proof.yml run 50678803633](https://github.com/farisbasha/rewrite-anything/actions/runs/50678803633)
(GitHub-hosted ubuntu, Chrome 159 of the image, node 22, 20 December 2026), report
[results/branch-50678803633.proof-report.v0.json](results/branch-50678803633.proof-report.v0.json). **52 of 52** results pass
(26 states, phone galaxy-a22-5g and desktop 1280): structure with no missing and no extra element, replica at 0 differing pixels
(ink match 100) and the console check, no waiver. Noise floor of the original against itself: 0 px in all 52. A run on a branch never
writes the ledger.

Ledger run from `main`: [web-proof.yml run 50684252762](https://github.com/farisbasha/rewrite-anything/actions/runs/50684252762)
(the port as merged in #818, 20 December 2026): **pass, 52 of 52**, 0 differing pixels, no waiver, attested; the report is
[results/ledger-50684252762.proof-report.v0.json](results/ledger-50684252762.proof-report.v0.json).

| State | Desktop: elements matched | Phone: elements matched | Both viewports |
|---|---|---|---|
| article | 32 | 24 | pass, 0 px |
| article-signed-in-comment | 37 | 25 | pass, 0 px |
| editor-filled | 17 | 17 | pass, 0 px |
| editor-invalid | 17 | 17 | pass, 0 px |
| editor-signed-out | 13 | 13 | pass, 0 px |
| favorite-signed-out | 14 | 14 | pass, 0 px |
| feed-signed-out | 13 | 13 | pass, 0 px |
| follow-signed-out | 13 | 13 | pass, 0 px |
| home | 39 | 23 | pass, 0 px |
| home-page-2 | 39 | 23 | pass, 0 px |
| home-signed-in | 46 | 31 | pass, 0 px |
| home-tag | 40 | 25 | pass, 0 px |
| login | 13 | 13 | pass, 0 px |
| login-bad-email | 14 | 14 | pass, 0 px |
| login-invalid | 14 | 14 | pass, 0 px |
| login-signed-in | 10 | 10 | pass, 0 px |
| profile | 31 | 26 | pass, 0 px |
| profile-favorites | 31 | 26 | pass, 0 px |
| profile-own-signed-in | 33 | 27 | pass, 0 px |
| register | 14 | 14 | pass, 0 px |
| register-blank-password | 15 | 15 | pass, 0 px |
| reload-signed-in | 18 | 14 | pass, 0 px |
| settings-filled | 18 | 14 | pass, 0 px |
| settings-signed-out | 13 | 13 | pass, 0 px |
| unknown-route | 8 | 8 | pass, 0 px |
| your-feed | 46 | 31 | pass, 0 px |

Before that (kept as it was, [PORT-LOG.md](PORT-LOG.md)): the hosted precheck run 50673440274 measured the original alone (entry 4);
the first local structure comparison at desktop ([results/first-local-run-desktop.txt](results/first-local-run-desktop.txt), macOS
port against an ubuntu capture, so colour findings of text are font rasterisation) found the Home link drawn active on
`login-signed-in` (entry 7), fixed before the hosted run; entry 8 (the auth page reused between `/login` and `/register`) was
found by reading, outside the flow.

Planted defects: [DEFECTS.md](DEFECTS.md), 20 of 22 caught on a hosted runner (web-mutants.yml run 50678824976); the two misses are
the two the pre-registration expected to miss.

`npm audit` on the port: 0 vulnerabilities (marked 17.0.6, the original's locked version, with DOMPurify).

## Not covered

- Everything under "Not compared" in [PREREG.md](PREREG.md): scrolling, hover and focus, deleting, following and favouriting while
  signed in, saving, editing an existing article, sign-out, the expired-token sign-out, the "unavailable" auth state, the real API,
  other browsers, dark mode, other versions.
- Route resolvers, `NgModule`s and class-based guards: the original does not use them (rules `routing.12`, `routing.13` are from the
  documentation only).
- Two planted defects pass every check (DEFECTS.md): a kept space before projected content that HTML collapses, and the article body
  inserted without the sanitiser, which the fixture body cannot show.
- The address bar after a navigation is not judged; the flow reaches each state by the same taps on both sides.
