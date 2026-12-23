---
type: change
---
The knex sort-order Source-mutant rules also flip the first sort key in both directions (`order-knex-ascending` adds ascending to descending), and a flip of a later key is skipped when an earlier key is a server-set timestamp, because that mutant is equivalent and can never be caught (issue 1001). This changes the mutant plan of django-to-express; its Source mutants report is regenerated.
