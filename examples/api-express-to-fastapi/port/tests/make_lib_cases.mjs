// Writes testdata/lib-cases.json: what the original's own jsonwebtoken and bcrypt (from its node_modules, path given)
// answer for the token and password shapes the port must reproduce.
// Usage: node make_lib_cases.mjs <original>/backend/node_modules > testdata/lib-cases.json
import { createRequire } from 'node:module';
const require = createRequire(`${process.argv[2]}/`);
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const key = 'rwa-jwt-key';
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const crypto = require('node:crypto');
const hs = (h, p) => { const s = `${b64(h)}.${b64(p)}`; return `${s}.${crypto.createHmac('sha256', key).update(s).digest('base64url')}`; };
const now = Math.floor(Date.now() / 1000);
const tokens = [
  '', 'abc', 'a.b', 'abc.def.ghi', 'a.b.c.d', 'Token', 'a..c',
  jwt.sign({ username: 'u', email: 'u@x.y' }, key),
  jwt.sign({ email: 'u@x.y' }, 'other-key'),
  jwt.sign({ email: 'u@x.y' }, key, { algorithm: 'HS384' }),
  jwt.sign({ email: 'u@x.y' }, key, { algorithm: 'HS512' }),
  `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ email: 'u@x.y' })}.`,
  `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ email: 'u@x.y' })}.`,
  jwt.sign({ email: 'u@x.y', exp: now - 10 }, key),
  jwt.sign({ email: 'u@x.y', nbf: now + 1000 }, key),
  hs({ alg: 'HS256', typ: 'JWT' }, { email: 'u@x.y', exp: 'soon' }),
  hs({ alg: 'HS256', typ: 'JWT' }, { email: 'u@x.y', nbf: 'later' }),
  jwt.sign('just text', key),
  jwt.sign({ email: 5 }, key),
  `${b64('not json')}.${b64({ email: 'u@x.y' })}.sig`,
  `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64('not json')}.sig`,
  `${b64({ alg: 'HS256' })}.${b64('plain')}.sig`,
  `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ email: 'u@x.y' })}.sig`,
  `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ email: 'u@x.y' })}.sig`,
  'eyJ.eyJ.sig', 'ab$.cd.ef',
];
const jwtCases = tokens.map((t) => {
  try { return { t, ok: jwt.verify(t, key) }; } catch (e) { return { t, error: e.message }; }
});
const bcryptCases = [];
for (const [p, h] of [[undefined, 'x'], [null, 'x'], [5, 'x'], [{}, 'x'], ['pw', undefined], ['pw', null], ['pw', 5], [true, 'x'], [[], 'x']]) {
  let hash, compare;
  try { await bcrypt.hash(p, 10); hash = 'OK'; } catch (e) { hash = e.message; }
  try { await bcrypt.compare(p, h); compare = 'OK'; } catch (e) { compare = e.message; }
  bcryptCases.push({ p: p === undefined ? '<undefined>' : p, h: h === undefined ? '<undefined>' : h, hash, compare });
}
const long = 'x'.repeat(72);
const h72 = await bcrypt.hash(long, 10);
const cut = await bcrypt.compare(`${long}TAIL`, h72);
console.log(JSON.stringify({ key, jwt: jwtCases, bcrypt: bcryptCases, longPasswordCut: { hash72: h72, password: `${long}TAIL`, compare: cut } }, null, 1));
