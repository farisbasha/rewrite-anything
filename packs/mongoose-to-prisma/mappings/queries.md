---
when: phase=port|fix, mode=api, area=data|query
level: must
check: rwa prove api
evidence: examples/api-mongoose-to-prisma/port/routes/api/articles.js
---
# Mongoose queries to Prisma

Same documents, same order, same page. Sample: `examples/api-mongoose-to-prisma/port/routes/api/articles.js`,
`models/Article.js` and `models/Comment.js`, port log entries 7 and 8.

| id | Mongoose | Prisma port | Why |
|---|---|---|---|
| query.01 | `.populate('author')` | load the referenced documents with one `$in` query for the whole page and attach them | Dropping it leaves an id where the answer needs a profile. |
| query.02 | nested `populate({path: 'comments', populate: {path: 'author'}, options: {sort: {createdAt: 'desc'}}})` | query the comments by the ids the parent holds, sorted as the option says, then their authors | The order follows the `sort` option, not the array; comments missing from the array are not listed. |
| query.03 | `.limit(Number(x)).skip(Number(y))` (Mongoose 4 / driver 2.1) | compute the page as the old driver and server did: `NaN` is 0, fractions cut toward zero, limit 0 means none, a negative limit means its absolute value, a negative skip is the server's 500 "Skip value must be non-negative, but received: -1" | Prisma's `take: -2` reads two rows from the end. |
| query.04 | `.sort({createdAt: 'desc'})` | `sort: {createdAt: -1}` in the same query | Without it MongoDB returns natural order. |
| query.05 | a query with no `.sort()` | no `orderBy` either | The feed is in natural (insertion) order; an added sort changes the answer. |
| query.06 | `Model.find().distinct('field')` on MongoDB 3.4 | if the original's server was 3.4: documents in natural order, each document's values in BSON order (strings as UTF-8 bytes), a value kept the first time it is seen | Newer servers return `distinct` sorted; the original's list is in neither order. |
| query.07 | `findOne({username: value})` with a non-string value | cast the value as Mongoose casts a query value (an array becomes "a,b"; an object is a 500 "Cast to string failed ...") | Express's query parser gives arrays for `?a[]=x`. |
| query.08 | `findById(id)` with a string that is not an ObjectId | check it as Mongoose 4.4 did (bson 0.4 `createFromHexString`): any 24-character string is an id, a pair that is not hex is byte 0; anything else, 12-character strings included, is the 500 `Cast to ObjectId failed for value "<id>" at path "_id"` | Prisma would send the invalid id and fail with its own error text. |
| query.09 | `Model.count(filter)` | the same filter object as the page query (`aggregateRaw` with `$count`, or `count` with an equivalent `where`) | Counting with a different filter breaks `articlesCount`. |
| query.10 | `{tagList: {$in: [tag]}}` | cast the tag to a String first (`?tag[]=x` is "x") | The cast changes what matches. |
| query.11 | an author filter whose user does not exist | no author filter at all | The original lists every article for `?author=nobody`; keep it. |

Calibrated: MongoDB 3.4.24 (original) and 8.0.40 (port), mongodb driver 2.1.10, Prisma 6.19.3.
