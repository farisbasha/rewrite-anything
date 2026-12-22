# Proof

Pre-registered in [PREREG.md](PREREG.md): the AngularJS RealWorld (Conduit) application (gothinkster/angularjs-realworld-example-app at
08755ca5, AngularJS 1.5.11 with ui-router 0.4), 26 states at a phone and a desktop size, ported to Vue 3.5 with Vue Router 5, Pinia and
Vite in [examples/conduit/port](../examples/conduit/port/).

Status: experimental until the report is reproduced in this project's CI (the proof ledger decides).

## Result

Hosted run on the port's branch: [web-proof.yml run 50980673668](https://github.com/farisbasha/rewrite-anything/actions/runs/50980673668)
(GitHub-hosted ubuntu, Google Chrome 159 of the image, node 22, 22 December 2026, commit d118abaa), report
[results/branch-50980673668.proof-report.v0.json](results/branch-50980673668.proof-report.v0.json). **52 of 52** results pass
(26 states, phone galaxy-a22-5g and desktop 1280): structure with no missing and no extra element, replica at 0 differing pixels
(ink match 100) and the console check, no waiver. Noise floor of the original against itself: 0 px in all 52. A run on a branch never
writes the ledger.

Ledger run from `main`: [web-proof.yml run 50987710126](https://github.com/farisbasha/rewrite-anything/actions/runs/50987710126)
(the port as merged in #886, 22 December 2026): **pass, 52 of 52**, 0 differing pixels, no waiver, attested; the report is
[results/ledger-50987710126.proof-report.v0.json](results/ledger-50987710126.proof-report.v0.json).

| State | Desktop: elements matched | Phone: elements matched | Both viewports |
|---|---|---|---|
| article | 37 | 40 | pass, 0 px |
| article-signed-in-comment | 36 | 53 | pass, 0 px |
| editor-edit-own | 16 | 16 | pass, 0 px |
| editor-filled | 16 | 16 | pass, 0 px |
| editor-invalid | 16 | 16 | pass, 0 px |
| editor-signed-out | 40 | 81 | pass, 0 px |
| favorite-signed-out | 13 | 13 | pass, 0 px |
| follow-signed-out | 13 | 13 | pass, 0 px |
| global-feed-signed-in | 46 | 88 | pass, 0 px |
| home | 40 | 81 | pass, 0 px |
| home-page-2 | 40 | 81 | pass, 0 px |
| home-signed-in | 46 | 49 | pass, 0 px |
| home-tag | 41 | 82 | pass, 0 px |
| login | 12 | 12 | pass, 0 px |
| login-invalid | 13 | 13 | pass, 0 px |
| login-signed-in | 46 | 49 | pass, 0 px |
| profile | 30 | 72 | pass, 0 px |
| profile-favorites | 30 | 34 | pass, 0 px |
| profile-favorites-signed-in | 32 | 36 | pass, 0 px |
| register | 13 | 13 | pass, 0 px |
| register-invalid | 15 | 15 | pass, 0 px |
| reload-signed-in | 17 | 17 | pass, 0 px |
| settings-filled | 17 | 17 | pass, 0 px |
| settings-signed-out | 40 | 81 | pass, 0 px |
| unknown-route | 40 | 81 | pass, 0 px |
| unknown-route-deep | 40 | 81 | pass, 0 px |

Before that (kept as it was, [PORT-LOG.md](PORT-LOG.md)): the first complete hosted run (50846478597, the port before any fix) passed
50 of 52; `home-page-2` failed at both viewports with page 1's list shown (entry 12). The fix came from the original's source (the
`a` directive's native listener), and the next hosted run (50851402518) passed 52 of 52 before the rebase that this run measures.

Planted defects: [DEFECTS.md](DEFECTS.md), **23 of 27 caught** on a hosted runner (web-mutants.yml run 50980590911). The three misses
the pre-registration expected are missed; one more, `buttons-whitespace-dropped`, was expected caught and is missed (the original's
`follow-btn.html` ends with a newline that draws the same gap).

`npm audit` on the port: 0 vulnerabilities (lockfile as committed).

## Not covered

- Everything under "Not compared" in [PREREG.md](PREREG.md): scrolling, hover and focus, deleting, following and favouriting while
  signed in, saving, publishing, sign-out, the page title, the real API, other browsers, dark mode, other versions.
- A whitespace node removed between two components when a trailing one inside the first still draws the gap (DEFECTS.md,
  `buttons-whitespace-dropped`), an error list removed instead of hidden, the article fetched after the first frame, and the article
  body inserted without escaping raw HTML: all four pass every check.
- `ngRoute`, `ng-controller` with `$scope`, custom filters, factories, `$timeout`, `ngAnimate`: the original does not use them (rows
  marked *docs only*); the second application (`angular/angular-phonecat`) is the candidate that does.
