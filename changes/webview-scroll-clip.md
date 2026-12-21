---
type: change
---
Frame check: a WebView original's nodes are clipped to the scroll containers its own capture marks scrollable, as an
Android View is clipped to its ancestors (the rule of the scroll-viewport clip, now for WebView originals). Chromium
reported a row half under a tab bar at its full height. Native originals, and captures that mark no scroll container,
are unchanged.
