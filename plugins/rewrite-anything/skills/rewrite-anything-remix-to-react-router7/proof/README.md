# Proof

One application, the Remix Indie Stack (MIT, pinned at 82002859), pre-registered in [PREREG.md](PREREG.md) before the port was
written: 23 states at a phone and a desktop size (46 results), four of them also with JavaScript off. The port to React Router 7
and its hosted runs come in the next pull request. The pack's status comes from the proof ledger
(`rwa ledger show remix-to-react-router7`), written only by the hosted run on `main`; nothing on this page is that run.

## Result

No proof report yet: the pre-registration comes first. The scout run of the original against itself is described in PREREG.md.

## Not covered

- Everything under "Not compared" in [PREREG.md](PREREG.md): HTTP status codes and headers, the document head, focus after an
  error, intermediate renders and request counts, development-only behaviour, deployment files, the real pictures of the index page.
- The parts of the upgrade the original does not use (`mappings/not-exercised.md` and the *docs only* rows): `defer`, fetchers,
  splat routes, custom servers, Cloudflare, `headers` exports.
