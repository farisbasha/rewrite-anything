// Writes testdata/js-cases.json: Node 22's answers for the JavaScript rules app/js.py and app/express.py reproduce
// (String(n), Number(s), parseInt, trim, the original's slugify, querystring.parse, encodeurl, content-type).
// Usage: node make_js_cases.mjs <original>/backend/node_modules > testdata/js-cases.json
import { createRequire } from 'node:module';
import querystring from 'node:querystring';
const require = createRequire(`${process.argv[2]}/`);
const encodeUrl = require('encodeurl');
const contentType = require('content-type');
const slugify = (s) => s.trim().toLowerCase().replace(/\W|_/g, '-');
const nums = [0, -0, 1, -1, 0.1, 1.5, 123456789, 1e16, 1e20, 1e21, 1.5e21, 1e-6, 1e-7, 1.5e-7, 123.456, 2 ** 53, 2 ** 53 + 2, 1 / 3, 5e-324, 1.7976931348623157e308, -1e-7, 100, 1e300];
const strs = ['', ' ', '12', ' 12 ', '1.5', '.5', '5.', '1e3', '0x1A', '0X1a', '0o17', '0b101', '0xZZ', '-0x1', '+5', 'Infinity', '-Infinity', '+Infinity', 'inf', 'nan', 'NaN', '1_000', 'abc', '12abc', '\u00a012\u3000', '\u001c12', '1e999', '00012', '-', '1e', '0x', '  -3  '];
const out = {
  numberString: nums.map((n) => [n, String(n)]),
  toNumber: strs.map((s) => [s, String(Number(s))]),
  parseInt: strs.map((s) => [s, String(parseInt(s))]),
  trim: ['\u00a0x\u3000', '\u001cx\u001f', '\u0085x', '\ufeffx\u2028', '\tx\n'].map((s) => [s, s.trim()]),
  slugify: ['Hello World', 'héllo wörld', '  Ünïcode_Title! ', 'İstanbul', 'emoji 😀 here', 'ΣΑΣ', 'a\u0085b', 'tab\tx', '中文'].map((s) => [s, slugify(s)]),
  query: ['a=1&a=2', 'limit=1&limit=2&limit=3', 'q=a+b%20c', 'bad=%E0%A4%A', 'bad=%ZZ', 'k', '=v', 'a=1&&b=2', 'x=%C3%A9', 'x=%FF', 'a[b]=1', 'u=%u0041'].map((q) => [q, { ...querystring.parse(q) }]),
  encodeUrl: ['/api/x y/<b>', '/a%20b', '/a%2', '/a%zz', '/é', '/a"b', "/a'b", '/{x}|^`'].map((s) => [s, encodeUrl(s)]),
  contentType: ['application/json', 'application/json; charset=utf-8', 'Application/JSON;charset="UTF-8"', 'application/json;', 'application/json; charset', 'application/json ; charset=latin1', 'text/plain', 'application/vnd.api+json', 'application/json; a=1; b="x y"', 'json'].map((s) => {
    try { const r = contentType.parse(s); return [s, { type: r.type, parameters: { ...r.parameters } }]; } catch (e) { return [s, null]; }
  }),
};
console.log(JSON.stringify(out, null, 1));
