# Example

The sample port is [examples/api-mongoose-to-prisma](../../../examples/api-mongoose-to-prisma) in this repository: the
RealWorld (Conduit) backend [gothinkster/node-express-realworld-example-app](https://github.com/gothinkster/node-express-realworld-example-app)
at commit ba04b70c31af81ca7935096740a6e083563b3a4a (Express 4.13, Mongoose 4.4.10) with its data layer on Prisma 6.19.3,
pinned on purpose: a plain `npm i prisma` installs Prisma 8, where MongoDB is Early Access (see the example's README).
The original is cloned at run time from that commit and never copied here. Licence: see [LICENSE.md](LICENSE.md).
