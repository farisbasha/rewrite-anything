# Proof

One application, a multi-page jQuery job board (the same original, pin, mock, placeholders and flow as `jquery-to-react`'s first
application), pre-registered in [PREREG.md](PREREG.md) before the port was written. The pack's status comes from the proof ledger
(`rwa ledger show jquery-to-vue`), written only by the hosted run on `main`; nothing on this page is that run.

## Hosted previews (pull request branch, not the ledger)

GitHub-hosted ubuntu, Chrome 159.0.8154.58, node 22, Vue 3.5.48, Vite 6.4.6, judge and port at the branch. A preview never writes the
ledger. The whole port was written first and compared once, as the pre-registration requires; nothing was changed after the first run.

| Run | Port | Result |
|---|---|---|
| 51159815564 | as first written | **36 of 36** (structure, replica at the noise floor, console), noise floor 0 px; the port's own phone captures were taken twice (PORT-LOG 14) |
| 51165974717 | the same port, again | **36 of 36**, noise floor 0 px, no retry |

[results/preview-51159815564.proof-report.v0.json](results/preview-51159815564.proof-report.v0.json) is the report of the first run.

## Ledger run from `main`

Showcase run: [web-proof.yml run 51199550215](https://github.com/farisbasha/rewrite-anything/actions/runs/51199550215), dispatched on
`main` (judge and port at `83187eec6873`, port tree `67fafc91d3`, 22 December 2026): **pass, 36 of 36** (structure, replica and
console), noise floor 0 px, 0 differing pixels, no waivers, attested. The report is
[proof-report.v0.json](proof-report.v0.json). An earlier ledger entry, run
51185885626 (judge and port at `22ebbcecbc`), also passed; the report above is the newest.

| | phone 384 x 762 | desktop 1280 x 900 |
|---|---|---|
| states passing structure, replica and console | 18 of 18 | 18 of 18 |
| worst pixel difference | 0 px | 0 px |
| noise floor (original against itself) | 0 px | 0 px |

## Planted defects

[DEFECTS.md](DEFECTS.md): **11 of 16 caught** (hosted run 51165982593), 7 of them behaviour, with an unchanged control copy that
passes. The 5 misses are explained there: four change nothing the flow's states show, and one (`out-in-fades`) is a fade timing
difference that ends before the capture (`fade.10`).

## Not covered

From the pre-registration: the content of the three carousel photographs (replaced by placeholders on both sides), messages shown
with `alert()`, the carousel's automatic slide every 5 seconds, the frames in the middle of a fade, scrolling, hover and focus
styles, other browsers, the real json-server, a modal, a date picker, a jQuery plugin other than the carousel, Pinia. Learned while
porting:

- `$.getJSON`, `.serialize()`, a wrapped plugin with `onBeforeUnmount` and Pinia are rules without a sample (`ajax.07`,
  `state.03`, `plugins.05` to `plugins.07`, `state.05`, `state.06`);
- a fade's timing (`fade.03`, `fade.04`): no state is captured while a fade runs (DEFECTS `out-in-fades`);
- markup inside API text (`dom.16`): the original renders it as HTML, the port as text; the fixtures have none;
- the carousel's keyboard and touch controls are not ported and not compared;
- planted defects at desktop size only; a non-admin sign-in, the detail page after a write and a dashboard load after logout are
  not in the flow (four of the misses).

## Hardest patterns

Asked often: which jQuery pattern is hardest to port, plugins or modals? This pack has one application, the job board, and it has
no modal and no DataTables-style plugin; its only plugin is Bootstrap's carousel. So the answer here comes from what was hard in
that port ([port log](PORT-LOG.md)). For a modal and a pagination plugin, see the second application of
[jquery-to-react](../../jquery-to-react/proof/README.md).

- **Fades.** The dashboard runs `fadeOut` and `fadeIn` in one handler, so both run at once for 400 ms; Vue's `mode="out-in"` runs
  them one after the other (entry 4, rule `fade.04`). The port uses `<Transition :css="false">` with JavaScript hooks (entry 12).
  The planted defect `out-in-fades` was missed: both versions end before the flow captures, and no state is captured during a fade
  (entry 16, [DEFECTS](DEFECTS.md)).
- **Whitespace.** The links in the navigation are separated by line breaks only; Vue's default compiler drops that whitespace and
  the links would touch (entry 2, rule `dom.03`). The planted defect `whitespace-condensed` was caught.
- **The wrapped plugin.** Bootstrap's carousel leaves `class=""` on an indicator that lost `active` and nothing on one that never had
  it; a `:class` binding writes `class=""` on all of them, so the indicators use `v-bind` with an object that leaves the key out
  (entry 8, rule `dom.20`).
- **Mounting and hydration.** `app.mount` replaces everything inside its container, so the template holds all of `<body>` (entry 3).
  Vue rewrites `value` on inputs while hydrating, which repaints a button label after the first paint; the submit inputs take
  `value` only from the server render (entries 9 and 10, rule `dom.21`).

Rules for a wrapped plugin with `onBeforeUnmount` have no sample in this proof (see "Not covered" above).
