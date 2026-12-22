# Pre-registration: jquery-to-vue

Written 23 December 2026, **before any line of the Vue port exists**. Nothing was captured for this file: the original, its pin,
the mock, the photo placeholders and the 18 states are the ones `jquery-to-react` pre-registered and proved for the same
application (`packs/jquery-to-react/proof/PREREG.md`), copied byte for byte so both pairs are judged on the same reference. The
React port of that pack was read (it shows what the original renders); no Vue file was written.

## Application

- Repository: https://github.com/an-apluss/job-listing
- Commit: fc2b91ef239bc589ccde86f3fb6d8ea33b95a7ad
- Licence: MIT, `LICENSE` at that commit (copyright 2019 Anuoluwapo Akinseye)
- What it is and who uses it: a multi-page job board written with jQuery 3.4 and Bootstrap 4 against json-server: a public list of
  jobs, a detail page, sign-in, sign-up and an admin dashboard that creates, updates and deletes jobs with `$.ajax`, switching
  panels with `fadeIn` and `fadeOut`. A small learning project (no public deployment); chosen because `$.ajax` against a REST API,
  string-built DOM, fades and page-to-page navigation are the most common shape of jQuery code still in production, and because
  the same original already has a ledger proof for React, so a Vue result can be read next to it.
- Size: 5 pages, about 880 lines of HTML, jQuery and CSS; 7 kinds of request; 18 states compared.
- Candidates you looked at and why you did not use them: the candidates of `packs/jquery-to-react/proof/PREREG.md` (the same list,
  the same reasons); tastejs/todomvc jQuery, the wanted catalogue's sample (MIT; one page, no request, no fade, no form submit: it
  would leave the AJAX, form and fade rules of this pack unproven); asrinivas61/EmpAdmin_JqueryAjax (MIT; the React pack's second
  application, kept for a second application of this pair, contrib.pack.28).

**This application has no modal, no date picker, no `$.getJSON`, no `.serialize()` and no plugin besides the Bootstrap carousel.**
The pack's rules for those stay *docs only* until an application has them.

## Proof kind and setup

- Kind: web (card `harness/contrib/pack-web.md`)
- Setup: the files of `public/` served as they are; an offline mock of json-server on `http://localhost:3000`, the address the
  application calls ([mock-api/server.mjs](../examples/job-listing/mock-api/server.mjs)), answering from invented fixtures in
  json-server's shapes. The mock keeps what the flow writes; `reset.sh` puts it back before every capture run, and the states that
  write come last in the flow.
- **No photograph of a person is captured.** The three carousel photos are replaced, on both sides, by the pinned neutral pictures
  of [placeholders/](../examples/job-listing/placeholders) (same file name, pixel size and format). Layout, size and position of
  the pictures are still compared; only the photo content is not.
- Clock: `"clock": "running"`, starting 2 March 2026 09:00 UTC: jQuery's `fadeIn` and `fadeOut` time themselves with `Date.now()`
  and never end under a frozen clock.
- Driver: an action that loads another page is followed to that page. Typing uses real key events (`keys`) where the flow fills a
  form, and `select` for the two selects.
- Headless Chrome on GitHub-hosted ubuntu (no local capture on this pair: the machine that writes it has no browser budget), phone
  384 x 762 and desktop 1280 x 900, light.
- Target: Vue 3 single-file components built with Vite, one entry per page as the original has, TypeScript.

## What will be compared

[examples/job-listing/flow.json](../examples/job-listing/flow.json), 18 states, 36 results.

| Id | Request or state | How it is reached | Why it matters |
|---|---|---|---|
| home | home | 0 scripted step(s) | job cards built by $.ajax and string templates, descriptions cut to 90 characters, the Bootstrap carousel's first slide |
| carousel-next | carousel-next | 2 scripted step(s) | the carousel's next arrow: the second slide |
| single | single | start /single.html?id=2, 0 scripted step(s) | a deep link with ?id=2: the job's detail page built from GET /jobs |
| single-from-home | single-from-home | 2 scripted step(s) | View on the second card: a page load to single.html?id=2 |
| signin | signin | start /signin.html, 0 scripted step(s) | the sign-in page |
| signup | signup | start /signup.html, 0 scripted step(s) | the sign-up page |
| signin-empty-submit | signin-empty-submit | start /signin.html, 2 scripted step(s) | Signin pressed with both fields empty: the browser's required-field message, no request |
| dashboard-signed-out | dashboard-signed-out | start /dashboard.html, 1 scripted step(s) | a direct load of the dashboard without a stored user: sent to the sign-in page |
| dashboard | dashboard | start /signin.html, 4 scripted step(s) | sign-in form filled and sent: GET /users, the admin is stored, the dashboard lists the jobs |
| create-open | create-open | start /signin.html, 6 scripted step(s) | Create Job: the table fades out, the form fades in |
| create-empty-submit | create-empty-submit | start /signin.html, 8 scripted step(s) | Create Job pressed on the empty form: the browser's required-field message |
| create-filled | create-filled | start /signin.html, 13 scripted step(s) | every field typed key by key, two selects chosen |
| signup-not-admin | signup-not-admin | start /signup.html, 6 scripted step(s) | sign-up form filled and sent: POST /users, the new user is stored, the dashboard sends a non-admin back to sign-in |
| create-done | create-done | start /signin.html, 15 scripted step(s) | the filled form sent: POST /jobs, the form fades out, the table is reloaded with the new job, the success message |
| edit-open | edit-open | start /signin.html, 6 scripted step(s) | Update on job 2: the edit form fades in, filled by GET /jobs/2 (the selected option's text is overwritten, as the original does) |
| edit-done | edit-done | start /signin.html, 9 scripted step(s) | the title changed and the form sent: PATCH /jobs/2, the table reloaded, the success message |
| delete-done | delete-done | start /signin.html, 6 scripted step(s) | Delete on job 3: DELETE /jobs/3, the row removed, the success message |
| logout | logout | start /signin.html, 6 scripted step(s) | Logout: the stored user removed, the sign-in page |

## Pass criteria

- Every state at both viewports (36 results) passes structure at the default same-browser tolerances, replica at the original's own
  noise floor and the console check (`pageChecks.console`); no waiver, no ignore rule, no hand-typed tolerance; a state that is not
  captured fails.
- Noise: measured by the hosted run itself (the original captured twice). The same original measured 0 px against itself in every
  hosted run of `jquery-to-react`; a non-zero floor here is reported, not tuned away.
- At least ten planted defects, most of them behaviour (a request with the wrong encoding, a fade that does not happen, a list not
  emptied, a page that does not redirect, the original's select bug fixed by mistake), each caught or missed with a reason, plus an
  unchanged control copy that must pass, scored by a hosted web-mutants run.
- The proof that counts is the hosted run on `main`. The application passes with 36 of 36; otherwise it is recorded as failed.

Rules for the port: written from this pack's files, the application's source and the DOM the built original renders (as recorded
in the React pack's port log and port). The whole port is written before anything is compared; the numbers of the first complete
hosted preview are kept as they are. Every place where the pack was wrong or silent is logged in `PORT-LOG.md`. No change to a
comparator, a tolerance, the flow, the mock or this state list after the port starts, except as a dated amendment below.

## Not compared

The content of the three carousel photographs (replaced by placeholders), messages shown with `alert()` (wrong password, an
existing user name, a short password), the carousel's automatic slide every 5 seconds, the frames in the middle of a fade (only
the end state is captured), scrolling, hover and focus styles, other browsers, the real json-server, a modal, a date picker, a
jQuery plugin other than the carousel, Pinia (the application keeps no state shared between components on one page).

## Amendments

<!-- Empty until the port starts. Each change after that: date, what changed, why. Never change a criterion to fit a result. -->
