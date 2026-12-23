# Proof

Pre-registered in [PREREG.md](PREREG.md): the RealWorld (Conduit) React + Redux application of GoThinkster (MIT, pinned at
ee72eba4), 13 class components, 25 states at a phone and a desktop size (50 results; 21 and 42 before PREREG amendments 2 and 3), ported to function components with hooks in
[examples/conduit/port](../examples/conduit/port/). Everything else (Redux, react-redux 5 `connect`, react-router 4, react-scripts
1.1.1, the lockfile) stays.

Status: computed from the ledger (`rwa pack check --ledger`), never typed here.

Ledger run from `main`: [web-proof.yml run 51208114412](https://github.com/farisbasha/rewrite-anything/actions/runs/51208114412)
(the port as merged in #948, 23 December 2026): **pass, 42 of 42**, 0 differing pixels, noise floor 0 px, no waiver, attested;
the report is [examples/web-class-components-to-hooks/results/ledger-51208114412.proof-report.v0.json](../../../examples/web-class-components-to-hooks/results/ledger-51208114412.proof-report.v0.json). The same
caveat as the branch runs applies: the 2 `editor-invalid` results compare the original's crash, not the error list (below).

## Result

| Run | Where | Result |
|---|---|---|
| 51165068397 | hosted, branch, the first complete port | 42 of 42, verdict pass |
| 51172506630 | hosted, branch, the final port (commit 0de71aff; later branch commits change only `mutants.sh` and PORT-LOG) | 42 of 42 ([report, as committed in #948](https://github.com/farisbasha/rewrite-anything/blob/cb73bf5956ef1e924f444787a656644302d961d6/packs/class-components-to-hooks/proof/results/branch-51172506630.proof-report.v0.json); removed from the pack when the ledger report replaced it, to keep the pack under 1 MB) |
| 51208114412 | hosted, `main` at cb73bf59 (#948), ledger | **42 of 42**, pass ([report](../../../examples/web-class-components-to-hooks/results/ledger-51208114412.proof-report.v0.json)) |
| 51274059046 | hosted, branch `more-states/hooks`, port unchanged, flow + 3 states (PREREG amendment 2) | 48 of 48, noise floor 0 px |
| 51280565000 | hosted, branch `more-states/hooks`, port unchanged, flow + 4 states (amendments 2 and 3) | **50 of 50**, noise floor 0 px (branch, not the ledger) |

Run 51172506630 (GitHub-hosted ubuntu, Google Chrome 159.0.8154.58, node 22): every result passes structure, replica at 0 differing
pixels and the console check, no waiver; noise floor of the original against itself 0 px in all 21 pairs. A run on a branch never
writes the ledger.

**Of the 42, the 2 `editor-invalid` results do not show what their row promises** (the API's errors for the blank fields). The
original throws on the error response (`TypeError: Cannot read properties of undefined (reading 'slug')`, from
`reducers/common.js`, which reads `action.payload.article.slug` for every `ARTICLE_SUBMITTED`, failed or not), so the error list
never appears and the Publish button stays disabled. The port keeps the reducers and throws the same error; the comparison is of
that crashed page, on both viewports. Recorded in PREREG "Amendments"; the error list of the editor is not covered.

The other 19 states were checked against their rows by opening the screenshots and element trees of this run, both viewports
(for `article-comment` the new comment is below the first viewport: it is in the element tree, and the field is empty).

The four states added by the amendments were checked the same way on runs 51274059046 and 51280565000: `settings-reopened` shows
the user's bio again (the typed one gone), `profile-to-own` still shows anna under `/@jake`, and `login-error-to-register` shows the
sign-up form without the sign-in error; `login-to-register` shows the email and password typed on the sign-in form (amendment 3:
not the empty form predicted). The ledger report above has the 21 states of the first flow until the next ledger run from `main`.

Planted defects: [DEFECTS.md](DEFECTS.md), 7 of 8 caught with the added states (4 of 8 before; the one miss differs only in an
intermediate render). Port findings and the
rules they became: [PORT-LOG.md](PORT-LOG.md).

## Not covered

- The editor's error list (above): the original crashes before drawing it.
- Everything under "Not compared" in [PREREG.md](PREREG.md): request order and intermediate renders, development-only behaviour
  (StrictMode, warnings), hover and focus, scrolling, the address bar, the document title, deleting, favouriting, following, editing
  an existing article, a successful settings save, adding a tag with Enter, other browsers, dark mode, other React versions.
- The one missed defect of [DEFECTS.md](DEFECTS.md): a first render before an effect seeds the state (an intermediate render).
- The class features the original does not use (`mappings/not-exercised.md`): their rules are backed by the React documentation only.
- Defects were planted and judged on the desktop viewport only.
