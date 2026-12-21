# Twelfth web-to-Expo sample (StayNest): the registered runs

## The verdict: run 50665267806, NO-GO, 0 of 15

[Run 50665267806](https://github.com/farisbasha/rewrite-anything/actions/runs/50665267806) on main `89616e0a` (after #778), judge `31ce69b8`
(the amendment: the registered `fb6601c0` plus the capture step's 60-minute limit), flow sha256 `5ae41fe9…`. `judge.json`: judge commit, walker equal
to the judge's snippet, workflow same as the judge's, everything outside the port and proof folders equal to the judge: all true. All 30 web trees
list Plus Jakarta Sans; both native captures have all 15 states; nothing failed to be reached. It counts. Full output: `structural.txt`.

| State | Matched | Worst position | What failed (the lane's reading, after the run) |
|---|---|---|---|
| host | 26/26 | 2.9 dp | only the top bar (below) and the "New listing" button's gradient not painted |
| settings | 34/34 | 2.2 dp | the top bar; an extra "Corner radius: 14px" label; the "Reset" button's background not painted |
| insights | 28/28 | 3.4 dp | the top bar; "₹0k", which this row first read as a label kept for screen readers: it is recharts' `aria-hidden` measurement span, a judge fault (correction 21 Dec 2026, [`proof/finora/run`](../../finora/run/README.md), kind A) |
| wishlist | 29/29 | 2.7 dp | the top bar; the hotel cards' image boxes (corners, border, height) |
| profile | 31/32 | 7.4 dp | the top bar; the avatar choices' emoji colour (#171a2b against the button default #000000, `form.14`); the role badge "host" joined into the line |
| host-new | 53/53 | 4.5 dp | the top bar; gradients; three relations in the dialog |
| trips, trips-cancel | 34/34, 41/41 | 3.3 dp | the top bar; card corners and borders; a booking id drawn from random numbers differs ("BKYZAW197C00" against "BK4XHFTN7C00") |
| map | 61/61 | 10.4 dp | the top bar; price markers on the map paired with the wrong pins (22 missing, 22 extra) |
| explore, explore-no-match, menu | 38/39 to 59/60 | 30.4 dp | the top bar; the hero's emoji row at 30 px against 15, which moves what follows |
| login, register | 18/21, 14/17 | 8.4 dp | the "✓" before each hero point joined into its text (as in the tenth sample, `text.14`) |
| register-mismatch | 28/28 | 5.4 dp | the strength-meter row's styles |

Causes by kind:
- **The top bar, in all 12 signed-in states:** the notifications count "3" is drawn as a text beside the "Notifications" button instead of inside it
  (missing on the button, extra beside it); the search field's text frame is 7 dp wide against 16; the search icon is 16 dp against 8. One component,
  one fault each, in every state.
- **CSS gradients** (`linear-gradient` on buttons and the hero) are not painted; the pack has no gradient rule.
- **A rule the port did not apply:** `text.14` (a glyph before a label in a flex row stays its own text) on the login and register heroes, the same
  shell and the same fault as the tenth sample.
- **Determinism:** a booking id made from `Math.random` differs between the sides.
- Positions elsewhere stay within 2.2 to 7.4 dp.


## First dispatch, 50459921934: no verdict (stopped before the comparison by the capture step's time limit)

[Run 50459921934](https://github.com/farisbasha/rewrite-anything/actions/runs/50459921934) on main `ec6ee9d8`, judge `fb6601c0` (as registered),
flow sha256 `5ae41fe9…`. `judge.json` (`judge-50459921934.json` here): judge commit, walker equal to the judge's snippet, workflow same as the judge's,
everything outside the port and proof folders equal to the judge: all true. Every web tree (both captures, 15 states) lists Plus Jakarta Sans.

The step "Run the port against Metro with the in-app tree, twice" stopped at its **30-minute limit**: the first native capture (`native-a`) took
18.7 minutes and has **all 15 states**; the second (`native-b`) has 9 of 15 (login to wishlist) when the limit ended the step. The compare step was
skipped, so **nothing was compared and there is no verdict**. No state failed: the port answered every state it was asked for.

Cause: the harness, not the port. Since #683 and #765 (registered in this judge) every state is captured no sooner than 6.5 s after its last action,
and these 15 states each start with a demo sign-in and a 2 s wait; two passes need about 37 minutes. The registration lists the stops that are not a
verdict (a download, the build service, the emulator); a time limit of the harness is not listed, so this is recorded as a **fault of the
registration's run budget**, disclosed here and handled like the tenth sample's install command: one amendment, one more dispatch.

Next: #778 raises the step to 60 minutes on main (a workflow change main merges). The amendment in `PREREG.md` names the new judge commit `31ce69b8`
(`fb6601c0` plus that limit only), and the run is dispatched once more; that run is the verdict.
