---
type: feature
---
Plan approval shows what the plan does not map yet. At the approval step `rwa next` lists, under `NOT MAPPED YET`
(`not_mapped` in `--json`), the notes of `rwa detect`, the warnings of the route readers (for example React Router
`flatRoutes()` routes that were not expanded), files a reader could not read, routes a reader found that
`discovery.json` does not list, the open questions of `discovery.json` and what the plan puts out of scope, and says that
approving the plan accepts them. `rwa validate` prints the list after a clean `plan.json`, `rwa approve plan` prints it
and the `plan-approved` event records it. The Next.js and React web route readers now warn about files and folders
they could not read instead of skipping them silently.
