// Seed of both sides (legacy mongo shell, database node-boilerplate-test). Fixed ids and creation times, so the
// default list order (createdAt) is the same on every run. One bcrypt hash (cost 8, bcryptjs) of "password1" for all.
var hash = '$2a$08$NNqm3PVqUzi6FMWWAkls.ubybrJbmjBzYdaLeEbcz5qNKuc.BSqkW';
db.users.insertMany([
  { _id: ObjectId('64d71a000000000000000001'), name: 'Ada Admin', email: 'admin@example.test', password: hash, role: 'admin',
    isEmailVerified: true, createdAt: ISODate('2026-01-01T00:00:01Z'), updatedAt: ISODate('2026-01-01T00:00:01Z'), __v: 0 },
  { _id: ObjectId('64d71a000000000000000002'), name: 'Ben User', email: 'ben@example.test', password: hash, role: 'user',
    isEmailVerified: false, createdAt: ISODate('2026-01-01T00:00:02Z'), updatedAt: ISODate('2026-01-01T00:00:02Z'), __v: 0 },
  { _id: ObjectId('64d71a000000000000000003'), name: 'Cleo User', email: 'cleo@example.test', password: hash, role: 'user',
    isEmailVerified: true, createdAt: ISODate('2026-01-01T00:00:03Z'), updatedAt: ISODate('2026-01-01T00:00:03Z'), __v: 0 }
]);
db.users.createIndex({ email: 1 }, { unique: true });
