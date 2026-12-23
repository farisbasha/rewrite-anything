// One Prisma client for the process (the original had one Mongoose connection).
const { PrismaClient } = require('@prisma/client');

module.exports = new PrismaClient();
