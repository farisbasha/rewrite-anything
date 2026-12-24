# Planted defects

The 22 defects (W1 to W12 for the pages, A1 to A10 for the endpoints) were written in [PREREG.md](PREREG.md) before the port. Each goes
into a copy of the finished port, one at a time, with the unchanged port as a control. Endpoints: `scripts/api-proof/mutants.mjs` with
[rig/mutants.json](../../../examples/api-nextjs-pages-to-app-router/rig/mutants.json), `--noise-runs 0`, probes and access matrix on.
Pages: [examples/saas-starter-kit/mutants.sh](../examples/saas-starter-kit/mutants.sh), both viewports, the proof's own capture and
compare scripts.

## Endpoints

Two hosted runs, both counted as they came:

- **50219293228** (branch, before amendment 3): baseline clean. Caught A1, A4, A5, A7, A8, A9; missed A10 (predicted) and A2 (setup:
  team creation failed on both sides, amendment 3); A3 and A6 not planted (the build's lint failed on an unused import; patches fixed).
- **50258991795** (`main`, after #623): the baseline is **not clean**: the unchanged port already differs on `Vary` (221 results,
  `api.12`, open) and, in this run, on the charset of 12 405 answers (fixed later in #626). The runner therefore marks every defect
  caught; a defect counts below only when the run names a finding that the defect itself causes.

## Pages

Hosted run **50279223706** ("Web seeded defects (hosted)", `main`, 18 Dec 2026). The control (the unchanged port over the eight
states the defects touch, `dashboard-redirect` left out because it fails for the unchanged port, `check.01`) passes. An earlier run
(50220571718) is not counted: its control included `dashboard-redirect` and its state column read the wrong field.

## Results

| Id | Defect | Where | Expected finding | Result | Why missed |
|---|---|---|---|---|---|
| A1 | members route without `POST`: Next's own empty 405 | app/api/teams/[slug]/members/route.ts | 405 body and content type | caught | |
| A2 | `POST /api/teams` answers 201 | app/api/teams/route.ts | teams/create status | caught | |
| A3 | team route without `throwIfNoTeamAccess` | app/api/teams/[slug]/route.ts | Cara reads `acme` | missed | Run 50258991795 names only a cookie and `Vary` difference for it: not attributable while the baseline differs; run 50219293228 could not plant it. Undecided, counted as missed. |
| A4 | `DELETE` members without the role check | same | Bob removes Ada | caught | Caught in run 50219293228 (clean baseline); in 50258991795 masked by `Vary`. |
| A5 | `memberId` read from the body | same | 422 on the query-string request | caught | |
| A6 | invitation mail not sent | app/api/teams/[slug]/invitations/route.ts | mail sink | caught | Run 50258991795: `POST /api/teams/acme/invitations` 204 against 500: the original's invitation fails while sending the mail in this setup, the port without the send does not. Caught, not by the mail sink. |
| A7 | bcrypt cost 10 | lib/auth.ts | `users.password` cost | caught | |
| A8 | guard redirects with 308 | middleware.ts | guard status | caught | |
| A9 | broken JSON escapes the handler | lib/route.ts | `body-bad-json` probes: 500 against 400 | caught | |
| A10 | session lasts one day | lib/nextAuth.ts | none (predicted) | missed | Run 50219293228: missed as pre-registered (the cookie comparison reads whether `Expires` is present, not its date). Run 50258991795 names a session-cookie attribute difference, which the baseline may share; not attributable. |
| W1 | landing rendered only after mount | app/home-page.tsx | `landing` without JavaScript | caught | |
| W2 | `data-theme="boxyhq"` dropped from `<html>` | app/layout.tsx | every state | missed | `tailwind.config.js` defines the daisyUI themes `corporate` and `black` only, so `boxyhq` selects no theme on either side: the attribute changes nothing that is drawn, and the element tree does not record attributes of `<html>`. |
| W3 | `h-full` dropped from `<html>` and `<body>` | app/layout.tsx | shell and auth layout states | caught | Only `team-members` on the phone. |
| W4 | `useTeam` reads `params.teamSlug` | hooks/useTeam.ts | team pages | caught | |
| W5 | `newTeam` search parameter ignored | components/team/Teams.tsx | `teams-new-modal` | caught | |
| W6 | billing page renders when payments are off | app/(account)/teams/[slug]/billing/page.tsx | `billing-off` | caught | |
| W7 | server access check of the audit log looser | app/(account)/teams/[slug]/audit-logs/page.tsx | `audit-logs-member-denied` | caught | |
| W8 | `<Toaster />` dropped | app/providers.tsx | toast states | caught | |
| W9 | translations missing | lib/i18n.ts | every state | caught | |
| W10 | `/en/...` no longer rewritten | middleware.ts | `login-en-prefix` | missed | Without the rewrite the middleware does not recognise `/en/auth/login` as a public path and sends the visitor to `/auth/login`: the same sign-in page. The capture compares the settled page, not the address it ends on. |
| W11 | login stops reading `?error=` | app/auth/login/login-page.tsx | none (predicted) | missed | No state opens the page with `?error=`, as pre-registered. |
| W12 | login page title is the landing page's | app/auth/login/page.tsx | none (predicted) | missed | The document title is not drawn and not compared, as pre-registered. |

Endpoints: 8 of 10 caught with defect-specific evidence (A4 from the clean-baseline run), A3 and A10 counted as missed.
Pages: 8 of 12 caught; 2 of the 4 misses were predicted.

How it ran: GitHub-hosted ubuntu runners (Docker, Chrome of the image), 18 Dec 2026; endpoints with `--noise-runs 0`.

## Pages re-run on `main` after the judge changes of 23 December

The judge changed on 23 December 2026 in four ways that touch a planted-defect table: a defect counts as caught only through failures beyond
the control run (#999, new label "already failing in control"), link names come from the image's `alt` (#971), a form field's current
value is compared when one side is empty (#972), and heading levels are compared (#991). The 12 page defects were run again with the judge
of `main` (`ab4af7be`), the same port and defects, twice: hosted runs
[51372499859](https://github.com/farisbasha/rewrite-anything/actions/runs/51372499859) and
[51402142528](https://github.com/farisbasha/rewrite-anything/actions/runs/51402142528) (23 December 2026, UTC). The two runs agree on every
row. The control (the port unchanged, over the eight states the defects touch) passes in both, so nothing is "already failing in control".

**6 of 12 caught, 6 missed** (18 December: 8 of 12 caught, 4 missed). Two rows differ from the table above:

| Id | 18 December | Both runs on 23 December | What is known |
|---|---|---|---|
| W3 | caught (only `team-members` on the phone) | **missed** | No commit changed it: the 18 December catch does not reproduce. See "Why W3 and W8 changed" below. |
| W8 | caught | **missed** | The capture's wait for the page's own timeouts (#683, 18 December evening): the 4 s toast is gone on both sides. Confirmed by runs, see below. |

W1, W4, W5, W6, W7 and W9 are caught as before (W1, W4 to W7, W9 at both viewports); W2, W10, W11 and W12 are missed as before, for the reasons in
the table.

### Why W3 and W8 changed (24 December)

Diagnostic runs of `web-mutants.yml` on throwaway branches (never merged), each running only the control, W3 and W8 with this example's
own `mutants.sh` at one commit, and printing every finding of the judge files to the run log:

| Commit | What it is | Run | W3 | W8 | Control |
|---|---|---|---|---|---|
| `3f19a580` | the commit of the 18 December run (50279223706) | [51450640993](https://github.com/farisbasha/rewrite-anything/actions/runs/51450640993) | missed | caught, 6 of 6 | pass |
| `c9c00806` | last commit before #683 | [51450647132](https://github.com/farisbasha/rewrite-anything/actions/runs/51450647132) | missed | caught, 6 of 6 | pass |
| `883ead2a` | after #683 and #701 | [51450653099](https://github.com/farisbasha/rewrite-anything/actions/runs/51450653099) | missed | **missed** | pass |
| `5d4fe59b` | 21 December, before the port's dependency updates | [51450660588](https://github.com/farisbasha/rewrite-anything/actions/runs/51450660588) | missed | missed | pass |
| `ea090371` | after #943 and #1003 (port), before the judge changes of 23 December | [51450666374](https://github.com/farisbasha/rewrite-anything/actions/runs/51450666374) | missed | missed | pass |
| `main` (`24776e60`) | 23 December, after the judge changes | [51450671559](https://github.com/farisbasha/rewrite-anything/actions/runs/51450671559) | missed | missed | pass |
| `main`, only `TIMER_WAIT_MS` set to 0 | today's port, flow and judge without the timer wait | [51450677019](https://github.com/farisbasha/rewrite-anything/actions/runs/51450677019) | missed | caught, 6 of 6 | pass |

- **W8** flips between `c9c00806` and `883ead2a`, the two commits of the capture's timer wait (#683, refined in #701), and comes back with
  only that wait turned off. Its findings when caught: `text "Changes saved successfully." is in the original but not in the port` (and
  "Invitation sent!", "An user with this email already exists."), with the toast's two boxes, on all three states at both viewports.
  The toaster's `duration: 4000` is under the 5 s a capture now waits for, so the toast is gone on both sides. Not a comparator, the port
  or the flow. #683 waits because a native capture cannot be taken inside such a timer; this pair is web on both sides. A flow option to
  capture inside the page's timeouts is proposed as a separate judge change (#1101, open); this table stays as it is until that is decided
  and taken up by a dated amendment of the pre-registration.
- **W3** is missed at every commit, including the 18 December one, so no judge, capture or port change explains the difference: the 18
  December catch (one state, `team-members`, on the phone, in one run) does not reproduce and is not counted as evidence. A further run at
  `main` put W3 over all seven states of the auth layout and the shell (`login`, `join`, `forgot-password`, `invitation-unknown`,
  `team-members`, `account`, `not-found`; [51456337649](https://github.com/farisbasha/rewrite-anything/actions/runs/51456337649)): no
  state differs from the control at either viewport (the only failing state, `not-found` on the desktop, fails the same way in the control
  of that run: a subset of the flow against the original's full run). No finding of the judge differs with `h-full` dropped from `<html>` and
  `<body>` in these states at 412 and 1280 px wide. Why nothing moves is not known: the port's `styles/globals.css` gives only `#__next`
  `h-full`, so the height chain does break, and the auth layout centres with `min-h-full`. The 18 December run's findings were not kept,
  so what tripped its one catch is not known either. No state is added for it.

## Endpoints re-run on `main` after the judge changes of 23 December

The unchanged port's run is not clean here (the `Vary` header of the known difference, `api.12`), which is the case #999 is about: the table
above counted each defect by hand ("a defect counts only when the run names a finding that the defect itself causes"); the runner now does it
(`sharedWithControl`, `beyondControlIds`). The 10 endpoint defects were run again with the judge of `main` (`ab4af7be`):
[hosted run 51402100230](https://github.com/farisbasha/rewrite-anything/actions/runs/51402100230) (`api-mutants.yml`, the workflow's default
arguments `--no-probes --noise-runs 0`; the registered run above used `--noise-runs 0` with probes on), results in
[examples/api-nextjs-pages-to-app-router/results/mutants-2026-12-23.json](../../../examples/api-nextjs-pages-to-app-router/results/mutants-2026-12-23.json).
The unchanged port gave 65 findings in this run (the runner exits 2).

| Id | 18 December (by hand) | 23 December (runner) | Findings beyond the unchanged port's 65 |
|---|---|---|---|
| A1 | caught | caught | 2 |
| A2 | caught | caught | 1 |
| A3 | missed (not attributable, undecided) | **caught** | 10 |
| A4 | caught | caught | 1 |
| A5 | caught | caught | 1 |
| A6 | caught | caught | 4 |
| A7 | caught | caught | 1 |
| A8 | caught | caught | 12 |
| A9 | caught (`body-bad-json` probes) | **already failing in control** | 0 |
| A10 | missed (pre-registered) | **caught** | 43 |

**9 of 10 caught, 1 already failing in control, 0 missed** (18 December: 8 of 10 caught, A3 and A10 counted as missed). Read each change for what it is:

- A9: this run used `--no-probes`, and A9's evidence on 18 December was the probes (`body-bad-json`: 500 against 400). Without probes the defect adds no
  finding to the 65, so the runner calls it already failing in control. That is a property of the arguments, not a new fact about the proof: with
  probes on (the run below) A9 is caught again by the same probe, 12 findings beyond the unchanged port's.
- A3: now caught, with 10 findings beyond the unchanged port's; the 18 December run could not attribute the findings it had to the defect because of the unclean baseline.
- A10 (the session lasts one day): pre-registered as a miss because the cookie comparison read only whether `Expires` is present; the
  comparison has read the lifetime since #467 (see issue 467 and the pages-api API run 50390352004 in `proof/README.md`), so it is caught now, 43 findings beyond.

### With probes on, like the registered run

The same 10 defects, same port and judge of 23 December, with the registered arguments (`--noise-runs 0`, probes and access matrix on):
[hosted run 51426015863](https://github.com/farisbasha/rewrite-anything/actions/runs/51426015863), results in
[examples/api-nextjs-pages-to-app-router/results/mutants-probes-2026-12-23.json](../../../examples/api-nextjs-pages-to-app-router/results/mutants-probes-2026-12-23.json).
The unchanged port gave 235 findings (the probes add requests, so the known `Vary` difference shows on more of them; the runner exits 2,
which is why the workflow job is red).

| Id | Findings beyond the unchanged port's 235 | Result |
|---|---|---|
| A1 | 11 | caught |
| A2 | 1 | caught |
| A3 | 34 | caught |
| A4 | 1 | caught |
| A5 | 2 | caught |
| A6 | 4 | caught |
| A7 | 1 | caught |
| A8 | 186 | caught |
| A9 | 12 | caught (`PUT /api/password (body is not valid JSON) returns 500 on app-router; pages-router returns 400`) |
| A10 | 111 | caught |

**10 of 10 caught, 0 already failing in control, 0 missed.** A9's "already failing in control" in the run above came only from `--no-probes`
hiding its evidence.

