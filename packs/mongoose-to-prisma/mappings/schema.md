---
when: phase=scaffold|port|fix, mode=api, area=data
level: should
check: review
evidence: examples/api-mongoose-to-prisma/port/prisma/schema.prisma
---
# Mongoose schemas to a Prisma schema on the same MongoDB

The port keeps the original's collections and documents: a Mongoose application can be moved to Prisma model by model
while both read the same data. Sample: the RealWorld backend (`examples/api-mongoose-to-prisma`), port log entries 2, 3 and 6.

| id | Mongoose | Prisma | Why |
|---|---|---|---|
| schema.01 | `mongoose.model('User', UserSchema)` | `model User { ... @@map("users") }`: the lower-case plural Mongoose gave the collection | Prisma would read an empty `User` collection. |
| schema.02 | `_id` (auto ObjectId) | `id String @id @default(auto()) @map("_id") @db.ObjectId`; refs and arrays of refs `String @db.ObjectId` / `String[] @db.ObjectId` | Without `@db.ObjectId` Prisma stores strings and no query on the old ids matches. |
| schema.03 | every path without `required` | optional (`String?`), even when the application always sets it | Old documents miss fields; a required Prisma field fails the whole read. |
| schema.04 | `Number` | `Float?`, not `Int` | Mongoose stores whatever double it got (`favoritesCount: 2.5`); an `Int` field rejects the write or the read. |
| schema.05 | `unique: true` (+ `index: true`) | `@unique`, created with `prisma db push` before the server listens | Mongoose built its indexes at start (`autoIndex`); without the index, a race inserts duplicates. |
| schema.06 | `{timestamps: true}` | `createdAt DateTime?` and `updatedAt DateTime?`, set by the application (documents.08), no `@default(now())`/`@updatedAt` | The hook's rules differ from Prisma's: a client `createdAt` is kept, `updatedAt` equals `createdAt` on insert. |
| schema.07 | the `__v` version key | `v Int? @map("__v")`, written as 0 on insert | Other readers of the collection keep working; nothing in the API reads it. |
| schema.08 | Prisma 7 | stay on Prisma 6.19 for MongoDB (7 has no MongoDB connector, 8's is early access) | Prisma's MongoDB connector page says MongoDB is not yet supported in Prisma ORM 7 and points to 6.19. Pin `prisma` and `@prisma/client` to an exact 6.19 version: since 22 Dec 2026 `npm i prisma` installs Prisma 8, where MongoDB is Early Access (`@prisma/orm-mongo` 8.0.1-ea.0, [8.0.1 release notes](https://github.com/prisma/orm/releases/tag/v8.0.1)). |
| schema.09 | a standalone `mongod` | a replica set (one member is enough: `--replSet rs0` and `rs.initiate`); MongoDB 4.2 or newer | The Prisma MongoDB connector refuses a standalone server. |
| schema.10 | Mongoose 4.x on MongoDB 3.4 or older | test the original on its old server and the port on the new one; read every answer the server writes (error texts, `distinct` order) as the original's | Mongoose 4 sends `$pushAll`, removed in MongoDB 3.6: on 4.4 every push answers 500. |

Calibrated: Prisma 6.19.3, MongoDB 3.4.24 (original) and 8.0.40 (port), Mongoose 4.4.10.
