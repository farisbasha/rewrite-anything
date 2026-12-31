---
type: feature
---
Web flows: `"steps": { "ms": 25, "count": 24, "read": ["#results"] }` on an action moves the page's timers and clock step by step after it and records in `<state>.steps.json` at which step the text of each element first changed, so a debounce, throttle or delay that moved can be seen. It is recorded only: no comparison reads it yet.
