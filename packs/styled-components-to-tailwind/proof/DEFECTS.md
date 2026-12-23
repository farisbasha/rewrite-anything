# Planted defects

Each defect went into a fresh copy of the Tailwind port, one at a time; the copy was built with the proof's own `build-port.sh`, the
states it touches were captured with the proof's own flow steps and mock API, then judged against the styled-components original
captured twice on the same runner. "Caught" = at least one of the proof's checks fails a state: structure, default pixel, strict
pixel at the noise floor, or the console check (`pageChecks.console`). The four verdicts of every row are in
[results/mutants.tsv](results/mutants.tsv). Runner: [examples/react-boilerplate-cra/mutants.sh](../examples/react-boilerplate-cra/mutants.sh).
The defects and the state each was expected to show in are the pre-registration's (PREREG.md, "Planted defects"), unchanged.

A control row comes first: the port unchanged, built and judged the same way, over all twelve states. It passes all four checks, so
a "caught" below is the defect, not the build or the data.

## Hosted run 51330500763 (the judge of `main` on 23 December)

This table is the re-run of run 51242018971 under the judge changes of 23 December 2026 (see "History" below for the earlier result).

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| preflight-on | Tailwind's Preflight left on next to `sanitize.css` | tailwind.config.js | margins and headings move on `home` | caught | |
| title-text-3xl | the `Title` size written as `text-3xl` instead of `text-[32px]` | src/app/pages/HomePage/components/Title.tsx | the masthead title 25 % shorter on `home` | caught | |
| as-prop-dropped | the Features title rendered as `h1` (the `as="h2"` lost) | src/app/pages/HomePage/Features/index.tsx | a heading of another level on `home` | caught | |
| nav-icon-margin | the nav links lose the nested `.icon { margin-right: 0.25rem }` | src/app/components/NavBar/Nav.tsx | the link texts move 4 px on `home` | caught | |
| label-margin-global | the switch's label margin (`0.625rem`) moved into `FormLabel` for every label, the repository form's own `0.25rem` lost | src/app/components/FormLabel/index.tsx, ThemeSwitch, GithubRepoForm | the repository form moves on `home` | missed | The only label that changes is the repository form's, and in `home` it is below the first screen (about 1,000 px down at 1280 x 900); the structure and pixel checks compare the first screen. No state of the flow scrolls to it. |
| odd-rows-even | the repository rows striped with `even:` instead of `odd:` | src/app/pages/HomePage/Features/GithubRepoForm/RepoItem.tsx | other rows shaded on `home` | missed | The rows start about 1,100 px down in `home`. `home-light` and `home-dark` scroll the last two rows into view, but the pre-registration put this defect on `home` only, so only `home` was captured for it. |
| radio-padding-rounded | the radio label's `padding-left: 1.375rem` rounded to `pl-5` | src/app/components/Radio/index.tsx | the radio texts move 2 px on `home-light` | caught | |
| radio-dot-no-content | the checked radio's `::after` without `content-['']` | src/app/components/Radio/index.tsx | no dot in the Light radio on `home-light` | caught | Caught by the two pixel checks only: a pseudo-element is not in the element tree. |
| dark-class-missing | the theme switch updates the state but never sets `dark` on `<html>` | src/styles/theme/ThemeProvider.tsx | a light page on `home-dark` | caught | |
| dark-variant-row | `--background-variant` missing from the dark variables | src/styles/index.css | light stripes on the dark list on `home-dark` | caught | |
| body-bg-fixed | the body background in `@layer base` fixed to the light value | src/styles/index.css | a white page behind dark text on `home-dark` | caught | |
| theme-not-restored | the theme saved in `localStorage` is not read back at load | src/styles/theme/utils.ts | a light 404 page on `not-found-dark` | caught | |
| error-text-secondary | the repository error text in the secondary text colour | src/app/pages/HomePage/Features/GithubRepoForm/index.tsx | a lighter message on `repos-not-found` | caught | Caught by the two pixel checks only: the two colours differ only in alpha (`rgba(58,52,51,1)` against `0.7`) and the structure check reported a colour difference of 0. |
| notfound-span-size | the 404 title's nested `span { font-size: 3.125rem }` lost | src/app/pages/NotFoundPage/index.tsx | a larger emoji on `not-found` | caught | |

**12 of 14 caught**, with the control passing (it passes all four checks, so the control-relative rule of #999 changes nothing:
0 defects "already failing in control"). The two misses are the flow's reach (an element below the first screen of the one state the
defect was registered on). `as-prop-dropped` was missed in run 51242018971 and is caught now: the structure check compares heading
levels since #991 and reports `"Features" is a level 2 heading in the original and a level 1 heading in the port` on `home`. Two
catches (`radio-dot-no-content`, `error-text-secondary`) come from the pixel checks only, which is why the replica check runs next
to the structure check. The other 13 rows have the same verdicts as in run 51242018971.

How it ran: the hosted workflow "Web seeded defects (hosted)", run
[51330500763](https://github.com/farisbasha/rewrite-anything/actions/runs/51330500763),
`example=packs/styled-components-to-tailwind/examples/react-boilerplate-cra`, ref `main` (`c1abf4e4`), 23 December 2026 (UTC),
GitHub-hosted ubuntu with its Google Chrome, desktop 1280 x 900.

## History

Run [51242018971](https://github.com/farisbasha/rewrite-anything/actions/runs/51242018971) (ref `sc-tailwind-port`, before the
judge changes of 23 December): **11 of 14 caught**. `as-prop-dropped` was missed there: the structure check passed the `h1` against the
original's `h2` (reported as a gap of the structure check; closed by #991). An earlier run, 51238367791, did not start the mock API for the
port copies, so its control row failed; it is not counted (PORT-LOG 14).
