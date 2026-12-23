-- Fixture data of the remix-to-react-router7 proof (invented, written for this pack). Both sides load it before every capture run.
-- Schema: the original's prisma/migrations/20220713162558_init (User, Password, Note). Password of both users: rewrite-notes
-- (bcrypt, cost 10, the original's own hashing: bcryptjs). Fixed ids and times, so every run starts from the same rows.
DELETE FROM "Note";
DELETE FROM "Password";
DELETE FROM "User";
INSERT INTO "User" ("id", "email", "createdAt", "updatedAt") VALUES
  ('user-reader', 'reader@example.com', 1772438400000, 1772438400000),
  ('user-empty', 'empty@example.com', 1772438400000, 1772438400000);
INSERT INTO "Password" ("hash", "userId") VALUES
  ('$2a$10$LdXA1HGO.7E.gxaLrTUrUe49Hmp8FwXyEe53VbgMZXdn7OhGsrY/K', 'user-reader'),
  ('$2a$10$LdXA1HGO.7E.gxaLrTUrUe49Hmp8FwXyEe53VbgMZXdn7OhGsrY/K', 'user-empty');
INSERT INTO "Note" ("id", "title", "body", "createdAt", "updatedAt", "userId") VALUES
  ('note-groceries', 'Groceries', 'Oats, apples, coffee beans and a loaf of rye.', 1772442000000, 1772452800000, 'user-reader'),
  ('note-book-club', 'Book club', 'Chapter seven by Thursday. Bring the questions from last week.', 1772445600000, 1772449200000, 'user-reader'),
  ('note-bike', 'Bike repair', 'The back tyre has a slow leak; a new tube is in the hall cupboard.', 1772449200000, 1772445600000, 'user-reader');
