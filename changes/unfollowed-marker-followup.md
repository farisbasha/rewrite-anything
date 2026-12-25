---
type: fix
---
A flow action with `"changes": true` on a page that redraws on every frame no longer hangs the capture (a CDP timeout after 30 s): the wait after the action used the page's own `setTimeout`, which stays paused until a change is captured, and on such a page none ever is. It now uses the real timer, so the capture warns and writes the `never-settled` marker as documented. Also: the `changes/<state>.unfollowed.json` marker suffix is one export shared by the web capture and the judge, and the docs list the cases the marker does not catch.
