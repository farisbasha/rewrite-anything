---
when: phase=port|fix, mode=api
level: should
check: review
evidence: examples/api-typeorm-to-prisma/port/src/users/infrastructure/persistence/relational/repositories/user.repository.ts
---
# Per unit

- per-unit.01 Read the original unit and everything it calls.
- per-unit.02 Port the logic (formatters, derived values), not only the look.
- per-unit.03 Run the check for this unit and fix one cause per iteration.
- per-unit.04 Note every rule you used in `MAPPING.md`.
- per-unit.05 For each `save()`, write down what the answer is (the saved object plus the `RETURNING` values, nullable
  columns set to `null` only after a write) and whether an UPDATE is sent at all.
- per-unit.06 For each `find`, list the eager relations, the soft-delete conditions (also inside joins) and whether
  `skip`/`take` turn it into two queries; keep the same query shapes so PostgreSQL returns rows in the same order.
