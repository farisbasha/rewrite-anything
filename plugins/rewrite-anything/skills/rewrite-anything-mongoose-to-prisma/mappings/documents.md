---
when: phase=port|fix, mode=api, area=data|validation
level: must
check: rwa prove api
evidence: examples/api-mongoose-to-prisma/port/models/schema.js
---
# Mongoose documents: casts, setters, validators, hooks

Prisma checks types and nothing else. Every behaviour a Mongoose schema added on assignment and on save is code the
port writes out, with the messages copied from the Mongoose version the original ran. Sample:
`examples/api-mongoose-to-prisma/port/models/schema.js` and `document.js`, port log entries 4 to 6.

| id | Mongoose | Prisma port | Why |
|---|---|---|---|
| documents.01 | assigning a String path (`user.username = 12345`) | cast first: a number, boolean or array becomes its `toString()` (`["gilr1"]` is "gilr1"), an object with the default `toString` is a cast error | Prisma would reject the number with its own validation error, a 500 instead of a stored "12345". |
| documents.02 | a cast error | 422 `{errors: {<path>: 'Cast to String failed for value "[object Object]" at path "<path>"'}}`; the type word is the schema type (`String`, `Number`, `Date`, `Array`), the value is concatenated text | The original reports a cast error as a validation error, first error per path wins. |
| documents.03 | `[String]` paths | a single value becomes a one-element array; each element is cast; a failing element makes the whole path a `Cast to Array` error | `tagList: "single"` is stored as `["single"]`, `[1, true]` as `["1", "true"]`. |
| documents.04 | `Number` and `Date` casts | `''` and `null` are null; `"7"` is 7, `true` is 1; a date string or epoch number becomes a `Date`, a boolean or bad string is a cast error | `favoritesCount: "many"` is a 422, not a 500. |
| documents.05 | `lowercase: true` | lower-case after the String cast on every assignment, never in queries (`findOne({email})` matches the text as sent) | `Cy{{uid}}` registers as `cy...`; a login with an upper-case email fails, as in the original. |
| documents.06 | `required: [true, msg]`, `match: [re, msg]` | check in that order, stop at the first failure of a path: required fails on `undefined`, `null` and `''`; match skips `null` and `''` | Both keys can appear together (`username` and `email`). |
| documents.07 | mongoose-unique-validator | before the write, count documents with the same value (and another `_id` on an update); answer 422 with the plugin's message (`'is already taken.'`, `'is already taken'`) | Prisma's unique index answers P2002, which reaches the error handler as a 500. |
| documents.08 | `{timestamps: true}` (Mongoose 4.4) | on save: keep a `createdAt` that is set, else now; `updatedAt` = `createdAt` on insert, now on every later save even with nothing else changed | A favourite bumps the article's `updatedAt`, because the original saves the article. |
| documents.09 | `default: 0`, `[]` defaults | apply defaults when the document is built, before the request's values | `favoritesCount` 0 and `tagList: []` appear in every create answer. |
| documents.10 | `new Model(req.body.x)` | copy every schema path the body names (cast), ignore the rest | Mass assignment: a client `slug`, `favoritesCount` or `createdAt` is stored. Keep it, it is behaviour. |
| documents.11 | `pre('validate')` hooks | run them before the validators and the casts' errors; an exception is a 500 | The slug hook throws on a missing title before any 422. |
| documents.12 | reading a document | read with `findRaw` (or `aggregateRaw`) and decode extended JSON; a missing field stays missing | Prisma's typed client returns `null` for a missing field, so `toJSON` would send `"bio": null` where the original sends no key. |
| documents.13 | `doc.save()` on a loaded document | update only the paths that changed (plus `updatedAt`), with the typed client | Writing every field would turn missing fields into nulls in the stored document. |
