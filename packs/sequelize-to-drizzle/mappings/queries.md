---
when: phase=port|fix, mode=api, area=data|query
level: must
check: rwa prove api
evidence: examples/api-sequelize-to-drizzle/port/db/articles.js
---
# Sequelize reads to Drizzle

Same rows, same order, same errors. Sample: `examples/api-sequelize-to-drizzle/port/db/articles.js`,
`port/db/index.js`, `port/controllers/*.js`.

| id | Sequelize | Drizzle port | Why |
|---|---|---|---|
| query.01 | `include: [{ model: User, as: "author" }]` | write the join out (`leftJoin`, or the include's SQL) and attach the row as `author` | Drizzle has no eager loading in the query builder; seeded defect `author-include-dropped`. |
| query.02 | `attributes: { exclude: ["email"] }` on an include | select the columns the include selected, never the whole table | An extra column leaks into the answer; seeded defect `email-exclude-lost`. |
| query.03 | a getter with no `order` (`getTagList()`, `getComments()`, `Tag.findAll()`) | no `orderBy` either, and the same join shape | Postgres returns the join's order, which an added ORDER BY can change: the comments came back reversed (`comments-ordered-desc`, caught); the tags' join already came back in name order on this data, so `tags-ordered-by-name` changed nothing (missed). |
| query.04 | `findOne` / `findAll` with a hasMany or belongsToMany include and a `limit` | the SQL Sequelize sends: articles limited in a subquery, the includes joined outside; with `limit` 0 or `NaN` the LIMIT on the joined rows | The tag order of a single article and which articles a page holds come from that shape. Here it is the port's one place with raw `sql` (three queries). |
| query.05 | `findAndCountAll` with includes | `count("Article"."id")` over the same joins: one per article-tag row | `articlesCount` is not the number of articles; seeded defect `count-distinct`. |
| query.06 | `limit: parseInt(x)`, `offset: o * l` | write `LIMIT` and `OFFSET` inline as Sequelize's `escape()` does (`LIMIT NaN`, `OFFSET -3`) | Postgres' answer to `NaN` is the original's 500; `.limit()` binds a bigint parameter and fails with another text (`limit-offset-bound`). |
| query.07 | `where: { email: value }` with a value from the body, the token or the query string | Sequelize's rendering, inline: `undefined` throws `WHERE parameter "email" has invalid "undefined" value`, `null` is `IS NULL`, an array `IN (...)` (`IN (NULL)` when empty), an object `Invalid value <inspect>`, a number or boolean unquoted, a string quoted with `''` | A number compared with a varchar fails in Postgres in the original (`operator does not exist`); a bound parameter would match nothing instead (`where-values-bound`). |
| query.08 | `findByPk(req.params.id)` | the id as a quoted string literal | Postgres reads or refuses it: `invalid input syntax for type integer`, `out of range for type integer`. |
| query.09 | `user.getFavorites(options)` on a user that `findOne` did not find | keep the original's crash text, `Cannot read properties of null (reading 'getFavorites')` | The 500 body is the API. |

Calibrated: Sequelize 6.37, Drizzle ORM 0.45.4, pg 8.23, Postgres 17.
