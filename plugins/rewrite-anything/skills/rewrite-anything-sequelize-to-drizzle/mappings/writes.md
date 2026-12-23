---
when: phase=port|fix, mode=api, area=data
level: must
check: rwa prove api
evidence: examples/api-sequelize-to-drizzle/port/controllers/articles.js
---
# Sequelize writes to Drizzle

Same rows written, in the same order, with the same partial results. Sample:
`examples/api-sequelize-to-drizzle/port/controllers/{users,user,articles,comments,favorites,profiles}.js`.

| id | Sequelize | Drizzle port | Why |
|---|---|---|---|
| write.01 | `Model.create({...})` with `timestamps` | pass `createdAt` and `updatedAt` as one JavaScript `new Date()`; never `defaultNow()` | Sequelize stamps milliseconds; Postgres `now()` has microseconds (`timestamps-default-now`, caught only by the database comparison). |
| write.02 | `instance.save()` after setting attributes | update only the attributes that changed, plus `updatedAt: new Date()`; send nothing when nothing changed | Drizzle has no automatic `updatedAt` (`user-updatedat-not-bumped`); an UPDATE of unchanged values moves `updatedAt`. |
| write.03 | the instance read without an attribute (`exclude: ["email"]`), then that attribute set | it counts as changed every time | Sequelize compares with the value it loaded, which is none. |
| write.04 | `create` / `save` with an array or object in a STRING or TEXT attribute | throw `string violation: <attr> cannot be an array or an object` (joined with `,\n`, in attribute order) before the query | Sequelize validates before it writes; the pg driver would store the array as text. |
| write.05 | `create({ a, b: undefined })` | leave undefined keys out (Drizzle does) | Sequelize writes only defined attributes. |
| write.06 | `article.addTagList(tag)`, `addUser`, `addFollower` | select the pair first, insert only when it is missing | A second add is a no-op in the original; a plain insert hits the primary key (`favorite-without-lookup`). `onConflictDoNothing()` gives the same rows. |
| write.07 | `removeUser`, `removeFollower` | `delete ... where a = ? and b in (?)` | Deleting a missing pair is not an error. |
| write.08 | no `sequelize.transaction()` around a multi-step write | no `db.transaction()` either | The original leaves an article without tags or author when the tag loop throws; later lists show it (`rollback-on-tag-failure`). |
| write.09 | `article.setAuthor(user)` (not awaited in the original) | an UPDATE of `userId` and `updatedAt` after the insert | It moves `updatedAt` once more; awaiting it changes no answer. |

Calibrated: Sequelize 6.37, Drizzle ORM 0.45.4, pg 8.23, Postgres 17.
