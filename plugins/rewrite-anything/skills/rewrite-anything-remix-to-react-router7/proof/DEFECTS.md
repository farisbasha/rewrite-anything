# Planted defects

A proof that cannot fail proves nothing. Plant small, realistic bugs in a copy of the port, one at a time, run the proof on each and
write down what it found. Card: `harness/contrib/pack/4-prove.md`. The Result cell holds exactly `caught` or `missed` (or `error`
for a copy that did not build); a missed defect needs a reason in "Why missed". Every row is kept.

The defects were fixed in [PREREG.md](PREREG.md) before the port, each with the state expected to show it; amendment 1 dropped
`default-boundary` (the port needs no root `ErrorBoundary`), which leaves thirteen. Each went into a fresh copy of the finished port,
one at a time: [examples/indie-stack/mutants.sh](../examples/indie-stack/mutants.sh) builds the copy with `build-port.sh`, captures
the states the defect touches at both viewports with the proof's own `capture.sh` (twice each, console recorded, no-JavaScript pages
where `web-proof.json` asks) and judges them with the proof's own `compare.sh` against the original captured once, with the whole
flow, in the same job. "Caught" = at least one result of those states fails. A control row comes first: the port unchanged, all 23
states, 46 results, all pass, so a "caught" below is the defect, not the build. All rows:
[results/mutants-51293939063.tsv](results/mutants-51293939063.tsv).

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| css-without-url | the Tailwind stylesheet imported without `?url` | `app/root.tsx` | every state | error | The copy does not build: Vite 5 stops with `"default" is not exported by "app/tailwind.css"` (PORT-LOG 15). Not judged. |
| status-dropped | the log-in action returns its errors as a bare object, not `data(..., { status: 400 })` | `app/routes/login.tsx` | none (expected missed) | missed | As pre-registered: the status code is not compared, and the page drawn from the action's data is the same. |
| redirect-to-ignored | the log-in action always redirects to `/` | `app/routes/login.tsx` | login-redirect-to, notes | caught | |
| not-found-returned | the note loader returns `{ note: null }` instead of throwing the 404 | `app/routes/notes.$noteId.tsx` | note-not-found | caught | |
| boundary-dropped | the `$noteId` route loses its `ErrorBoundary` | `app/routes/notes.$noteId.tsx` | note-not-found | caught | |
| root-id-renamed | `useOptionalUser` reads the matches of `"routes/root"` | `app/utils.ts` | home-signed-in, notes | caught | |
| logout-get | the Logout form sends `method="get"` | `app/routes/notes.tsx` | logout | caught | |
| active-link-lost | the notes list's `NavLink` class ignores `isActive` | `app/routes/notes.tsx` | note | missed | The active row stays white (#ffffff) in the original and turns the list's gray-50 (#f9fafb) in the copy; that is under both checks' thresholds (structure: worst colour distance 1.88, tolerance 3; replica: 0 differing pixels). The copy was checked on the build machine to really lose the class (PORT-LOG 17). |
| list-order-flipped | the note list is ordered by last change ascending | `app/models/note.server.ts` | notes | caught | |
| empty-text-changed | "No notes yet" says "No notes" | `app/routes/notes.tsx` | notes-empty | caught | |
| save-moved | the new-note form's Save button loses `text-right` | `app/routes/notes.new.tsx` | new-note | caught | |
| resource-route-object | `/healthcheck` returns the string `"OK"`, not `new Response("OK")` | `app/routes/healthcheck.tsx` | healthcheck | missed | React Router 7.18.8 sends a resource route's string as a `text/plain` body: the copy answers 200 `OK`, the same page (checked with `curl -i`, PORT-LOG 16). Not a visible mistake; `routes.03` now says so. |
| hydrate-dropped | `entry.client.tsx` no longer hydrates | `app/entry.client.tsx` | none (expected missed) | missed | As pre-registered: without hydration the links and forms fall back to full page loads, which settle on the same pages; no console message on either side. |

**8 caught of 12 judged, 4 missed, 1 error** (`css-without-url`, which cannot be built at all). Two of the misses were predicted
(`status-dropped`, `hydrate-dropped`: what they break is not compared); `resource-route-object` turned out to be no visible
mistake in React Router 7.18.8; `active-link-lost` is a real visible change below the checks' colour thresholds.

How it ran: hosted workflow "Web seeded defects (hosted)" (GitHub ubuntu runner, Chrome of the image), run 51293939063,
23 December 2026, on branch `remix-pack-port` at 01fe867f (the port as in the proof run 51293933615). An earlier dispatch on the first
port commit, 51291063610, was cancelled before any row.

`scripts/web-proof/score-defects.mjs --keys failing` read the `-` of an empty failing column as a failing key, so it listed the four
passing rows as "already failing in control" instead of missed. Pull request #1036 (a judge change, open for review) fixes that;
with the fix the script scores this run as caught 8, missed 4, error 1, the same as the table (the control row has no failing
result: all 46 pass).
