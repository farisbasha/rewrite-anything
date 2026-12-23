# Proof

One application so far: the React Boilerplate CRA template (styled-components 5.3.5 in Create React App 5), pre-registered in
[PREREG.md](PREREG.md) (its first section says in which order the draft, the port draft and the A/A run came). The pack's status
comes from the proof ledger (`rwa ledger show styled-components-to-tailwind`), written only by the hosted run on `main`; nothing on
this page is that run.

## Hosted preview (pull request branch, not the ledger)

GitHub-hosted ubuntu (image 20261214.36.1), Google Chrome 159.0.8154.58, node 22.24.0, Tailwind CSS 3.4.19, React 18.2.0,
react-scripts 5.0.1, judge and port at the branch (`0c3cafd3`, port tree `434630b9`). A preview never writes the ledger. The whole
port was written first and compared once, as the pre-registration requires; nothing was changed after the first run.

| Run | Port | Result |
|---|---|---|
| [51235853961](https://github.com/farisbasha/rewrite-anything/actions/runs/51235853961) | as first written | **24 of 24** (structure, replica at the noise floor, console), noise floor 0 px, 0 differing pixels |

| | phone 384 x 762 | desktop 1280 x 900 |
|---|---|---|
| states passing structure, replica and console | 12 of 12 | 12 of 12 |
| worst pixel difference | 0 px | 0 px |
| noise floor (original against itself) | 0 px | 0 px |

[results/preview-51235853961.proof-report.v0.json](results/preview-51235853961.proof-report.v0.json) is the report of that run.

## Ledger run from `main`

[web-proof.yml run 51248397939](https://github.com/farisbasha/rewrite-anything/actions/runs/51248397939), dispatched on `main`
(judge and port at `d9c2d81f`, port tree `434630b9`, the same tree as the preview, 23 December 2026): **pass, 24 of 24** (structure,
replica and console), noise floor 0 px, 0 differing pixels, no waivers; recorded in the proof ledger by prove-publish run
51250690105. The report is [results/ledger-51248397939.proof-report.v0.json](results/ledger-51248397939.proof-report.v0.json).

## Planted defects

[DEFECTS.md](DEFECTS.md): **12 of 14 caught** (hosted run 51330500763, the judge of `main` on 23 December), with an unchanged control
copy that passes. The 2 misses are explained there: elements below the first screen of the one state their defect was registered on.
Run 51242018971 caught 11 of 14: the heading level (`h1` for `h2`) was not compared by the structure check until #991.

## Not covered

From the pre-registration:

- hover, focus and active styles (the radio's hover border and focus ring, the links' opacity), CSS animations (the loading
  indicator's spin and dash; animations are switched off in captures);
- the system theme in a dark browser (the capture browser answers light) and a change of the system theme after load;
- the documentation and GitHub links' targets, the document title and meta tags, the favicon and manifest;
- the dev server, the original's Jest tests and its generators (`internals/`), the real GitHub API, other browsers.

Learned while porting:

- the structure and replica checks compare the first screen of each state only (13 matched elements in `home` at desktop size, of
  the 108 in its element tree): in `home` the repository list, the feature titles and the radios are below it, so they are judged only
  in the states whose flow scrolls to them (`home-dark`, `home-light`, `home-de` click a radio label, which scrolls it into view);
- `docs.*` rows (server rendering with `ServerStyleSheet`, transient props, style objects, a `media` helper in use, Tailwind 4) have no
  sample here.
