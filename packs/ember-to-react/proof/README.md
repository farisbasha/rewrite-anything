# Proof

The first application, the Ember API documentation viewer (ember-learn/ember-api-docs at e750dd04, Ember 6.7 with Ember Data 4.12),
pre-registered in [PREREG.md](PREREG.md), ported to React 19 in [examples/api-docs/port](../examples/api-docs/port/).

Status: experimental until the report is reproduced in this project's CI (the proof ledger decides).

## Result

Local run, macOS, Chrome 159, 21 December 2026: [results/local-run.proof-report.v0.json](results/local-run.proof-report.v0.json)
([summary](results/local-run.txt)). **50 of 50** results pass (25 states, phone 384 x 762 and desktop 1280 x 900): structure, replica
at 0 px and the console check. Noise floor of the original against itself: 0 px in all 50. The original of that run is the build of
`build-original.sh` from hosted run 50430322226, served from its folder; the port was built by `build-port.sh`.

Before that (kept as it was, [PORT-LOG.md](PORT-LOG.md)): the first complete local run at desktop passed 16 of 25 replica and 10 of
25 structure (every state after a link hit React Router's error page, entry 4; text runs split into several nodes, entry 5; the sponsor
icons parsed as XML, entry 6); the second 23 of 25 (entries 7 and 8).

Hosted preview on the port's branch ([web-proof.yml run 50664025784](https://github.com/farisbasha/rewrite-anything/actions/runs/50664025784),
GitHub-hosted ubuntu, Chrome of the image, both viewports, 20 December 2026): **50 of 50**. A run on a branch never writes the ledger.

Ledger runs from `main`: [web-proof.yml run 50668919231](https://github.com/farisbasha/rewrite-anything/actions/runs/50668919231)
(the port as merged in #789) and [run 50674701725](https://github.com/farisbasha/rewrite-anything/actions/runs/50674701725) (with the
sanitiser of #802), both **pass, 50 of 50**, attested; the second report is
[results/ledger-50674701725.proof-report.v0.json](results/ledger-50674701725.proof-report.v0.json). Planted defects: [DEFECTS.md](DEFECTS.md), 18 of 19 caught on a hosted runner (run 50664028964).

## Known issue: showdown 2.1.0

`npm audit` on the port lists GHSA-22g5-r2x5-97cx for `showdown` (stored cross-site scripting through table header ids, medium),
no fixed release. The port keeps 2.1.0, the original's version, because the proof compares the HTML it writes (`tpl.09`), and passes
that HTML through DOMPurify before inserting it (`tpl.12`), which closes the injection path. With the sanitiser the hosted proof on its
branch ([web-proof.yml run 50669117650](https://github.com/farisbasha/rewrite-anything/actions/runs/50669117650)) still passes
**50 of 50**.

## Not covered

- Hover and focus styles, scrolling and the scroll-to-top button, the header's navigation dropdowns, the search results (Algolia), the
  address hash and anchor scrolling, the document title and `<head>` tags, analytics, FastBoot and prember output.
- Link targets (`href`): the planted `github-tag-suffix` defect shows it, every check passes it. The address bar after a transition is
  read by hand in `page.json`, not judged.
- Ember's sticky query parameters (a filter remembered per class when you come back to it) are not ported: the flow never returns to
  a class it left.
- The live api.emberjs.com data and other versions than the three of the data, Ember Data writes, other browsers, dark mode.
