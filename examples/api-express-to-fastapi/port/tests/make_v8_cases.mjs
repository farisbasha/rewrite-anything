// Writes testdata/v8-json-cases.json: for each input, what Node's JSON.parse returns or throws, and the 500 body the
// original (running at the URL given) answers when the input is sent as an application/json body (body-parser 2's
// strict mode included). Usage: node make_v8_cases.mjs http://127.0.0.1:18331 > testdata/v8-json-cases.json
const base = process.argv[2];
const inputs = [
  '{not json', 'null', '', '   ', '{', '{"a"', '{"a":', '{"a":1', '{"a":1,', '{"a":1,}', '{"a" 1}', '{"a":1 "b":2}',
  '[', '[1', '[1,', '[1,]', '[1 2]', '{"user":[1,2,]}', '"str"', '123', 'true', ' x', '\n\n  {', '{"a":"\u0001"}',
  '{"a":"\\x"}', '{"a":"\\u12G4"}', '{"a":"\\u12"}', '{"a":-}', '{"a":1.}', '{"a":1e}', '{"a":01}', '{"a":1}x',
  '{"a":1} {', '{"a":tru}', '{"a":nul}', '{"a":NaN}', '{"a":Infinity}', '{"a":"unterminated', "{'a':1}",
  '{"a":1}\n\n}', '{"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa":x}', 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', '{"é":é}', '{"a":"😀"x}',
  '{"a":😀}', '😀', '{"a":1e999}', '{"a":-0}', '{"a":1.5e-7}', '{"a":"\\ud800"}', '{"user":{"email":"a@b.c"}}', '[]',
  '{"a":"tab\there"}', '{"a":1,"a":2}', '\ufeff{"a":1}',
];
const out = [];
for (const s of inputs) {
  let parse;
  try { parse = { ok: JSON.parse(s) }; } catch (e) { parse = { error: e.message }; }
  const r = await fetch(`${base}/api/does-not-exist`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: s });
  const t = await r.text(); const j = t.startsWith("{") ? JSON.parse(t).errors.body[0] : null;
  out.push({ s, parse, status: r.status, bodyError: j });
}
console.log(JSON.stringify(out, null, 1));
