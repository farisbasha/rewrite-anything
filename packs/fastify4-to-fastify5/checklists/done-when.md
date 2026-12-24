---
when: phase=prove|signoff, mode=api
level: must
check: G18
evidence: https://fastify.dev/docs/latest/Guides/Migration-Guide-V5/
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 The upgraded server starts: no plugin version mismatch, no schema refused (`plugins.01`, `request.05`).
- done-when.05 The corpus has, for every route that reads them, a path followed by `;` and a query, a `DELETE` with a JSON content type and no body, and a request that sets each cookie; every response's security headers are compared; they pass.
- done-when.06 `package.json` changes `fastify` and the plugins of `plugins.01` only, and the lock file changes only their trees.
