---
type: feature
---
A web flow action can take `"changes": true`: the capture then also writes each state the page settles in during that action (a toast shown, a spinner gone, a list updated) to `changes/<state>.<n>.png` and `.tree.json`, pausing the page's timeouts and intervals while it captures, so transient states can be compared with `rwa web compare` folder against folder. Off by default; captures of flows without it do not change. An action with an unknown key is now refused.
