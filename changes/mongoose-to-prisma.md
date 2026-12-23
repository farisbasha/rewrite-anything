---
type: feature
---
New pack `mongoose-to-prisma` (experimental): move a Node backend's data layer from Mongoose to Prisma ORM on the same
MongoDB. Sample: the RealWorld backend at its last Mongoose commit, with an API proof that compares every response
(457 of 457 items on the hosted branch run, noise floor 0). Stored documents are not compared: there is no MongoDB
database adapter yet.
