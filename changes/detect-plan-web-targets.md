---
type: fix
---
`rwa detect`: a web application's targets are proved in the browser (`[web]`) whatever the target is called. Targets
such as `vite`, `astro`, `react-hooks`, `vue-composition` or `react-router7` were shown as `[app]`, and `rwa init --auto`
then wrote an app-mode config by hand instead of a web flow. Backend packs (mode api) are unchanged.
