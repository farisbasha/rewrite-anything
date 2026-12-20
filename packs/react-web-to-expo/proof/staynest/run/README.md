# Twelfth web-to-Expo sample (StayNest): the registered runs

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

Next (not done here): #778 raises the step to 60 minutes (a workflow change main merges). The amendment in `PREREG.md` will then name the new judge
commit and what it changes against `fb6601c0`, and the run is dispatched once more; that run is the verdict.
