// Seed for both sides, run with the side's own image after the migrations: two users with known passwords and two
// articles. Values are written for the proof. bcrypt and pg come from the application's own dependencies.
const bcrypt = require('bcrypt');
const { Client } = require('pg');
(async () => {
  const c = new Client({ host: process.env.PG_HOST, port: 5432, user: 'kails', password: 'kails', database: 'kails' });
  await c.connect();
  const at = '2026-12-01T10:00:00Z';
  // A fixed salt, so both sides and every run store the same digest (kails renders the author, digest included).
  const DIGEST = bcrypt.hashSync('password1', '$2b$10$rwakailsseedsalt012345');
  for (const [id, name, email] of [[1, 'Ada Writer', 'ada@example.com'], [2, 'Ben Reader', 'ben@example.com']])
    await c.query('insert into users (id, name, email, password_digest, created_at, updated_at) values ($1,$2,$3,$4,$5,$5)', [id, name, email, DIGEST, at]);
  await c.query("select setval(pg_get_serial_sequence('users','id'), 2)");
  for (const [id, title, uid] of [[1, 'First steps with Koa', 1], [2, 'A second article', 1]])
    await c.query('insert into articles (id, title, description, content, user_id, created_at, updated_at) values ($1,$2,$3,$4,$5,$6,$6)', [id, title, 'About ' + title, 'Body of ' + title, uid, at]);
  await c.query("select setval(pg_get_serial_sequence('articles','id'), 2)");
  const n = (await c.query('select (select count(*) from users) as u, (select count(*) from articles) as a')).rows[0];
  if (Number(n.u) !== 2 || Number(n.a) !== 2) { console.error('seed short', n); process.exit(1); }
  await c.end();
})().catch((e) => { console.error(e); process.exit(1); });
