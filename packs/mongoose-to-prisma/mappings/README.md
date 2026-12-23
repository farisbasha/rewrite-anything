# Mappings and their evidence

Every mapping in this pack points at evidence: the sample port, its proof runs, its port log or an upstream page. The
sample: [gothinkster/node-express-realworld-example-app](https://github.com/gothinkster/node-express-realworld-example-app)
at ba04b70c (Express 4.13, Mongoose 4.4.10, ISC) ported to Prisma 6.19.3 on MongoDB in
[examples/api-mongoose-to-prisma](../../../examples/api-mongoose-to-prisma), with its [port log](../proof/PORT-LOG.md).

| Mapping | What it covers | Evidence |
|---|---|---|
| [schema.md](schema.md) | Collections, ObjectIds, optional fields, Number, unique indexes, timestamps, `__v`, Prisma and MongoDB versions | [schema.prisma](../../../examples/api-mongoose-to-prisma/port/prisma/schema.prisma), [PORT-LOG entries 2, 3, 6](../proof/PORT-LOG.md), [Prisma MongoDB connector](https://www.prisma.io/docs/v6/orm/overview/databases/mongodb) |
| [documents.md](documents.md) | Casts, setters, validators and their messages, defaults, mass assignment, hooks, missing against null, partial saves | [schema.js](../../../examples/api-mongoose-to-prisma/port/models/schema.js), [document.js](../../../examples/api-mongoose-to-prisma/port/models/document.js), [PORT-LOG entries 4 to 6](../proof/PORT-LOG.md), [mongoose 4.4.10 lib/schema/string.js](https://github.com/Automattic/mongoose/blob/4.4.10/lib/schema/string.js) |
| [queries.md](queries.md) | populate, paging with limit and skip, sort and natural order, `distinct`, query casts, ObjectId checks, counts | [articles.js](../../../examples/api-mongoose-to-prisma/port/routes/api/articles.js), [Article.js](../../../examples/api-mongoose-to-prisma/port/models/Article.js), [PORT-LOG entries 7, 8](../proof/PORT-LOG.md) |
| [behaviour-to-keep.md](behaviour-to-keep.md) | Hanging requests, statuses, text bodies, the layers the port keeps | [PORT-LOG entries 2, 9](../proof/PORT-LOG.md), [articles.js](../../../examples/api-mongoose-to-prisma/port/routes/api/articles.js) |
