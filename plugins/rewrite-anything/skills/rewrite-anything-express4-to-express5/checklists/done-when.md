---
when: phase=prove|signoff, mode=api
level: must
check: G18
evidence: https://expressjs.com/en/guide/migrating-5.html
---
# Done when

- done-when.01 Every unit in scope passes its check on a fresh run.
- done-when.02 You wrote down what the check does not cover and tested that another way.
- done-when.03 The report is saved next to the port.
- done-when.04 The upgraded service starts: no route string throws (`routing.01` to `routing.03`).
- done-when.05 The corpus has a request without a body, one with a nested query key (`a[b]=`), one with a repeated key and one form post for every route that reads them, and they pass.
- done-when.06 `package.json` changes `express` only, and the lock file changes only Express's own tree.
