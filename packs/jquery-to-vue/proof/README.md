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
[results/ledger-51199550215.proof-report.v0.json](results/ledger-51199550215.proof-report.v0.json). An earlier ledger entry, run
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
