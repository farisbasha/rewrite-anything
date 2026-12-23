---
type: change
---
The knex sort-order Source-mutant rules flip the first sort key in both directions (`order-knex`, `order-knex-ascending`) and plant a later key as a separate rule (`order-knex-later-key`); the sort-order class plants 4 sites (issue 1001). This changes the mutant plan of django-to-express; its Source mutants report is regenerated, and its later-key flip is documented as equivalent in the notes.
