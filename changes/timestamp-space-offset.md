---
type: fix
---
`rwa prove api` reads a timestamp with one space before its offset (`2026-12-24 18:24:32.776 +00:00`, how Sequelize writes SQLite dates) as a timestamp: its value is masked and its shape, space included, is compared. Before, two runs of the same server differed on every such value.
