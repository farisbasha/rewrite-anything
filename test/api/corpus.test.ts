import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { parseApiConfig } from '../../src/modes/api/config.js';
import { importBruno, parseBru } from '../../src/modes/api/corpus/bruno.js';
import { loadCorpus } from '../../src/modes/api/corpus/load.js';
import { importOpenApi } from '../../src/modes/api/corpus/openapi.js';
import { importPostman, parseTestScript } from '../../src/modes/api/corpus/postman.js';
import {
  DEFAULT_PROBE_KINDS,
  generateProbes,
  leafPaths,
  OPT_IN_PROBE_KINDS,
  PROBE_KINDS,
  probeKindWarnings,
  UNICODE_SAMPLE,
} from '../../src/modes/api/corpus/probes.js';
import { stripBase } from '../../src/modes/api/corpus/shared.js';
import type { CorpusRequest } from '../../src/modes/api/types.js';
import { asVarValue, dig, findVars, substitute } from '../../src/modes/api/vars.js';

const fx = path.resolve(import.meta.dirname, '../../../test/fixtures/api');

describe('variables', () => {
  it('finds and substitutes per mode, flags unresolved', () => {
    assert.deepEqual(findVars('/a/{{x}}/{{ y }}/{{x}}'), ['x', 'y']);
    const vars = new Map([
      ['x', 'ünï/1'],
      ['q', 'say "hi"'],
    ]);
    assert.equal(substitute('/a/{{x}}', vars, 'url').text, '/a/%C3%BCn%C3%AF%2F1');
    assert.equal(substitute('{"b":"{{q}}"}', vars, 'json').text, '{"b":"say \\"hi\\""}');
    const r = substitute('/{{nope}}/{{x}}', vars, 'raw');
    assert.deepEqual(r.unresolved, ['nope']);
    assert.equal(r.text, '/UNSET_nope/ünï/1');
  });
  it('digs paths and stringifies scalars only', () => {
    const o = { a: { b: [{ c: 7 }] }, s: 'x' };
    assert.equal(dig(o, 'a.b[0].c'), 7);
    assert.equal(dig(o, 'a.z.c'), undefined);
    assert.equal(asVarValue(7), '7');
    assert.equal(asVarValue({}), undefined);
  });
});

describe('bruno import', () => {
  it('parses a .bru file: method, url, headers, body, captures, status', () => {
    const p = parseBru(
      `meta {\n  name: X\n  seq: 3\n}\n\nput {\n  url: {{host}}/a\n}\n\nheaders {\n  A: 1\n  ~B: 2\n}\n\nbody:json {\n  {"a": 1}\n}\n\nassert {\n  res.status: eq 204\n}\n\nscript:post-response {\n  bru.setVar("h", res.headers.location);\n  bru.setVar("n", res.body.a[2].b);\n}\n`,
    );
    assert.equal(p?.method, 'PUT');
    assert.deepEqual(p?.headers, { A: '1' });
    assert.equal(p?.body, '{"a": 1}');
    assert.equal(p?.expectStatus, 204);
    assert.deepEqual(p?.captures, [
      { var: 'h', from: 'header.location' },
      { var: 'n', from: 'body.a[2].b' },
    ]);
    assert.equal(p?.seq, 3);
  });

  it('imports a collection folder in seq order with areas, captures and env vars', () => {
    const r = importBruno(path.join(fx, 'bruno'));
    assert.deepEqual(
      r.requests.map((x) => x.id),
      ['auth/01-register', 'items/01-create', 'items/02-list'],
    );
    const reg = r.requests[0];
    assert.equal(reg.path, '/api/users');
    assert.deepEqual(reg.captures, [{ var: 'token', from: 'body.user.token' }]);
    assert.equal(reg.expectStatus, 201);
    const create = r.requests[1];
    assert.equal(create.headers.Authorization, 'Bearer {{token}}');
    const list = r.requests[2];
    assert.equal(list.path, '/api/items?limit=10');
    assert.deepEqual(list.headers, { Authorization: 'Token {{token}}' });
    assert.deepEqual(list.captures, [
      { var: 'first_id', from: 'body.items[0].id' },
      { var: 'loc', from: 'header.location' },
    ]);
    assert.deepEqual(r.vars, { shopName: 'demo' });
  });

  it('fails clearly on a missing folder', () => {
    assert.throws(() => importBruno('/nope/nowhere'), /not found/);
  });
});

describe('postman import', () => {
  const r = importPostman(path.join(fx, 'postman.json'));
  it('flattens folders, strips the base URL, inherits auth, drops disabled headers', () => {
    assert.equal(r.requests.length, 3);
    const [login, order] = r.requests;
    assert.equal(login.path, '/login');
    assert.equal(login.area, 'auth');
    assert.equal(login.headers.Authorization, undefined, 'request-level noauth overrides collection auth');
    assert.equal(order.path, '/orders/{{order_id}}?expand=lines');
    assert.equal(order.headers.Authorization, 'Bearer {{token}}');
    assert.equal(order.headers['X-Off'], undefined);
  });
  it('reads test scripts for captures and expected status', () => {
    assert.equal(r.requests[0].expectStatus, 200);
    assert.deepEqual(r.requests[0].captures, [
      { var: 'token', from: 'body.access.token' },
      { var: 'session', from: 'header.x-session' },
    ]);
    assert.deepEqual(parseTestScript('pm.expect(pm.response.code).to.eql(404);').expectStatus, 404);
  });
  it('warns about unsupported bodies and keeps collection variables except the base URL', () => {
    assert.ok(r.warnings.some((w) => w.includes('formdata')));
    assert.deepEqual(r.vars, { tenant: 'acme' });
  });
  it('rejects a file that is not a collection', () => {
    assert.throws(() => importPostman(path.join(fx, 'openapi.yaml')), /Unexpected|not a Postman/);
  });
});

describe('openapi import', () => {
  const r = importOpenApi(path.join(fx, 'openapi.yaml'));
  const by = (id: string) => r.requests.find((x) => x.id.endsWith(id)) as CorpusRequest;
  it('creates one request per operation, auth first, DELETE last', () => {
    assert.equal(r.requests.length, 5);
    assert.equal(r.requests[0].method, 'POST');
    assert.ok(r.requests[0].path === '/login');
    assert.equal(r.requests[r.requests.length - 1].method, 'DELETE');
  });
  it('fills path params, required query params and security headers', () => {
    assert.equal(by('getpet').path, '/pets/{{petId}}');
    assert.equal(by('listpets').path, '/pets?limit=20');
    assert.equal(by('getpet').headers.Authorization, 'Bearer {{token}}');
    assert.equal(by('login').headers.Authorization, undefined, 'security: [] opts out');
    assert.equal(by('createpet').expectStatus, 201);
  });
  it('generates a body from the schema ($ref, enum, format, readOnly skipped)', () => {
    const body = JSON.parse(by('createpet').body ?? '{}');
    assert.deepEqual(body, {
      name: 'RWA sample {{runId}}',
      email: 'rwa-{{runId}}@example.com',
      kind: 'cat',
      tags: ['string'],
    });
  });
});

describe('probes', () => {
  const reg: CorpusRequest = {
    id: 'auth/register',
    area: 'auth',
    name: 'r',
    source: 'bruno',
    method: 'POST',
    path: '/api/users',
    headers: { Authorization: 'Token {{token}}' },
    body: '{"user":{"email":"a@b.c","age":3,"name":"x"}}',
    captures: [],
  };
  const get: CorpusRequest = {
    ...reg,
    id: 'items/get',
    method: 'GET',
    path: '/api/items/{{item_id}}',
    body: undefined,
  };
  const probes = generateProbes([reg, get], { maxPerRequest: 100 });
  const kinds = (of: string) => new Set(probes.filter((p) => p.probe?.of === of).map((p) => p.probe?.kind));

  it('derives auth, body, field and method probes for a write request', () => {
    const k = kinds('auth/register');
    for (const want of [
      'auth-missing',
      'auth-garbage',
      'auth-wrong-scheme',
      'body-empty-object',
      'body-bad-json',
      'field-missing',
      'field-null',
      'field-wrong-type',
      'field-empty-string',
      'field-too-long',
      'method-unsupported',
    ])
      assert.ok(k.has(want), want);
    const missing = probes.find((p) => p.probe?.kind === 'auth-missing');
    assert.equal(missing?.headers.Authorization, undefined);
    const wrong = probes.find((p) => p.probe?.detail === 'user.age has the wrong type');
    assert.equal(JSON.parse(wrong?.body ?? '{}').user.age, 'not-a-number');
    const omitted = probes.find((p) => p.probe?.detail === 'user.email omitted');
    assert.deepEqual(JSON.parse(omitted?.body ?? '{}').user, { age: 3, name: 'x' });
  });
  it('sends the JSON body as text/plain for the 415 probe, without the original Content-Type header', () => {
    const withCt = {
      ...reg,
      id: 'auth/register-ct',
      path: '/api/other',
      headers: { ...reg.headers, 'Content-Type': 'application/json' },
    };
    const p = generateProbes([withCt], { maxPerRequest: 1 }).find(
      (x) => x.probe?.kind === 'media-type-unsupported',
    );
    assert.equal(p?.contentType, 'text/plain');
    assert.equal(p?.body, withCt.body);
    assert.ok(!Object.keys(p?.headers ?? {}).some((k) => k.toLowerCase() === 'content-type'));
  });
  it('derives unknown-id and pagination probes for reads', () => {
    assert.ok(kinds('items/get').has('unknown-id'));
    assert.ok(probes.some((p) => p.path === '/api/items/rwa-does-not-exist-0'));
    const col = generateProbes([{ ...get, path: '/api/items?limit=5' }], { maxPerRequest: 100 });
    assert.ok(col.some((p) => p.path === '/api/items?limit=-1'));
    assert.ok(col.some((p) => p.path === '/api/items?limit=abc'));
  });
  it('honours the per-request cap, kind filter, uniqueness and adds one unknown route', () => {
    const capped = generateProbes([reg], { maxPerRequest: 3 });
    const counted = capped.filter((p) => p.probe?.of === 'auth/register');
    // the 405 and 415 probes are outside the cap
    assert.equal(
      counted.filter((p) => !['method-unsupported', 'media-type-unsupported'].includes(p.probe?.kind ?? ''))
        .length,
      3,
    );
    assert.deepEqual(
      counted
        .map((p) => p.probe?.kind)
        .filter((k) => k === 'method-unsupported' || k === 'media-type-unsupported')
        .sort(),
      ['media-type-unsupported', 'method-unsupported'],
    );
    const only = generateProbes([reg], { maxPerRequest: 50, kinds: ['auth-missing'] });
    assert.deepEqual(new Set(only.map((p) => p.probe?.kind)), new Set(['auth-missing']));
    assert.equal(new Set(probes.map((p) => p.id)).size, probes.length);
    assert.equal(probes.filter((p) => p.id === 'probe/unknown-route').length, 1);
  });
  it('keeps the whitespace-only and unicode kinds out of the default set', () => {
    // the default set is exactly the kinds before the opt-in ones existed: committed reports keep their probes
    assert.deepEqual(
      [...DEFAULT_PROBE_KINDS],
      [
        'auth-missing',
        'auth-garbage',
        'auth-wrong-scheme',
        'body-empty-object',
        'body-null',
        'body-bad-json',
        'body-wrong-content-type',
        'body-no-content-type',
        'field-missing',
        'field-null',
        'field-wrong-type',
        'field-empty-string',
        'field-too-long',
        'unknown-id',
        'pagination',
        'method-unsupported',
        'media-type-unsupported',
        'unknown-route',
      ],
    );
    for (const k of OPT_IN_PROBE_KINDS) {
      assert.ok(!DEFAULT_PROBE_KINDS.includes(k), k);
      assert.ok(!probes.some((p) => p.probe?.kind === k), k);
    }
  });
  it('generates whitespace-only and unicode probes for string fields when asked, not for numbers', () => {
    const opt = generateProbes([reg], {
      maxPerRequest: 100,
      kinds: ['field-whitespace-only', 'field-unicode'],
    });
    const of = (kind: string) => opt.filter((p) => p.probe?.kind === kind);
    assert.deepEqual(
      of('field-whitespace-only').map((p) => p.probe?.detail),
      ['user.email is only spaces', 'user.name is only spaces'],
    );
    assert.deepEqual(
      of('field-unicode').map((p) => p.probe?.detail),
      ['user.email is non-ASCII text', 'user.name is non-ASCII text'],
    );
    assert.equal(JSON.parse(of('field-whitespace-only')[0].body ?? '{}').user.email, '   ');
    assert.deepEqual(JSON.parse(of('field-unicode')[1].body ?? '{}').user, {
      email: 'a@b.c',
      age: 3,
      name: UNICODE_SAMPLE,
    });
    const outsideBmp = [...UNICODE_SAMPLE].some((c) => (c.codePointAt(0) ?? 0) > 0xffff);
    assert.ok(outsideBmp, 'has a character outside the BMP');
    assert.ok(!opt.some((p) => p.probe?.detail?.startsWith('user.age')));
  });
  it('caps the opt-in kinds with maxPerRequest like the other field probes', () => {
    const opt = generateProbes([reg], {
      maxPerRequest: 3,
      kinds: ['field-whitespace-only', 'field-unicode'],
    });
    assert.equal(opt.filter((p) => p.probe?.of === 'auth/register').length, 3);
  });
  it('leaves no room for the opt-in kinds behind every default kind at the default cap, and warns about it', () => {
    // an authenticated JSON POST: 3 auth + 5 body probes, then the field kinds round-robin; the opt-in ones come last
    const all = generateProbes([reg], { maxPerRequest: 12, kinds: [...PROBE_KINDS] });
    for (const k of OPT_IN_PROBE_KINDS) assert.ok(!all.some((p) => p.probe?.kind === k), k);
    const w = probeKindWarnings([...PROBE_KINDS], all, 12);
    assert.equal(w.length, 2);
    assert.match(w[0], /"field-whitespace-only" produced no probe.*raise probes\.maxPerRequest/);
    // a higher cap or a shorter list makes room
    const roomy = generateProbes([reg], { maxPerRequest: 40, kinds: [...PROBE_KINDS] });
    for (const k of OPT_IN_PROBE_KINDS)
      assert.ok(
        roomy.some((p) => p.probe?.kind === k),
        k,
      );
    assert.deepEqual(probeKindWarnings([...PROBE_KINDS], roomy, 40), []);
  });
  it('warns about a kind name that does not exist, and says nothing without a kinds list', () => {
    const w = probeKindWarnings(['field-missing', 'field-unicod'], [], 12);
    assert.equal(w.length, 1);
    assert.match(w[0], /"field-unicod" is not a probe kind/);
    assert.deepEqual(probeKindWarnings(undefined, [], 12), []);
  });
  it('sends auth-wrong-scheme only when the credential has a scheme word to swap', () => {
    const wrong = (headers: Record<string, string>) =>
      generateProbes([{ ...reg, headers }], { maxPerRequest: 100 }).filter(
        (p) => p.probe?.kind === 'auth-wrong-scheme',
      );
    // a cookie has no scheme: the probe would be the original request again
    assert.deepEqual(wrong({ Cookie: 'sid=abc' }), []);
    assert.deepEqual(wrong({ cookie: 'next-auth.session-token=a.b; theme=dark' }), []);
    // a bare token, or a scheme word with no credential after it
    assert.deepEqual(wrong({ Authorization: 'abc123' }), []);
    assert.deepEqual(wrong({ Authorization: 'Token' }), []);
    // the other auth probes still run on a cookie
    const onCookie = generateProbes([{ ...reg, headers: { Cookie: 'sid=abc' } }], { maxPerRequest: 100 });
    const cookieKinds = new Set(onCookie.map((p) => p.probe?.kind));
    assert.ok(cookieKinds.has('auth-missing') && cookieKinds.has('auth-garbage'));
    // a token with a scheme still gets the probe, with the scheme swapped
    const bearer = wrong({ Authorization: 'Bearer t0k' });
    assert.equal(bearer.length, 1);
    assert.equal(bearer[0].headers.Authorization, 'Token t0k');
    assert.equal(bearer[0].probe?.detail, 'Authorization uses the scheme Token');
    assert.equal(wrong({ Authorization: 'Token t0k' })[0]?.headers.Authorization, 'Bearer t0k');
  });
  it('in a mixed corpus, probes only schemed credentials and gives a cookie endpoint its slot back', () => {
    const cookie = { ...reg, id: 'c/create', path: '/api/c', headers: { Cookie: 'sid=abc' } };
    const bearer = { ...reg, id: 'b/create', path: '/api/b', headers: { Authorization: 'Bearer t0k' } };
    const token = { ...get, id: 't/get', path: '/api/t/{{id}}', headers: { Authorization: 'Token t0k' } };
    const all = generateProbes([cookie, bearer, token], { maxPerRequest: 3 });
    const kindsOf = (of: string) => all.filter((p) => p.probe?.of === of).map((p) => p.probe?.kind);
    assert.ok(!kindsOf('c/create').includes('auth-wrong-scheme'));
    assert.ok(kindsOf('b/create').includes('auth-wrong-scheme'));
    assert.ok(kindsOf('t/get').includes('auth-wrong-scheme'));
    // the third capped slot goes to the next kind instead of a repeat of the request
    assert.deepEqual(
      kindsOf('c/create').filter((k) => k !== 'method-unsupported' && k !== 'media-type-unsupported'),
      ['auth-missing', 'auth-garbage', 'body-empty-object'],
    );
    // no probe is the request it came from
    const key = (x: CorpusRequest) => JSON.stringify([x.method, x.path, x.headers, x.body, x.contentType]);
    const originals = new Map([cookie, bearer, token].map((r) => [r.id, key(r)]));
    for (const p of all) assert.notEqual(key(p), originals.get(p.probe?.of ?? ''), p.id);
  });
  const authProbe = (headers: Record<string, string>, kind: string) =>
    generateProbes([{ ...reg, headers }], { maxPerRequest: 100 }).filter((p) => p.probe?.kind === kind);
  it('auth-garbage on a cookie keeps every cookie name and makes each value malformed (#1206)', () => {
    const garbled = (cookie: string) => authProbe({ Cookie: cookie }, 'auth-garbage')[0]?.headers.Cookie;
    assert.equal(garbled('sid=abc'), 'sid=abc.def.ghi');
    // the first pair is not a scheme: no cookie is kept as it was, none is dropped
    assert.equal(garbled('sid=abc; csrftoken=def'), 'sid=abc.def.ghi; csrftoken=abc.def.ghi');
    assert.equal(garbled('a=1;b=2'), 'a=abc.def.ghi; b=abc.def.ghi');
    assert.equal(
      garbled('next-auth.csrf-token={{ck}}; next-auth.session-token={{s}}'),
      'next-auth.csrf-token=abc.def.ghi; next-auth.session-token=abc.def.ghi',
    );
    // a value with an = inside keeps only its name
    assert.equal(garbled('t=a=b'), 't=abc.def.ghi');
    // prefixed names, quoted values and spaces around the = keep the (trimmed) name
    assert.equal(garbled('__Host-sid=abc; __Secure-id=1'), '__Host-sid=abc.def.ghi; __Secure-id=abc.def.ghi');
    assert.equal(garbled('sid="abc def"; csrftoken=x'), 'sid=abc.def.ghi; csrftoken=abc.def.ghi');
    assert.equal(garbled('sid = abc ;  csrftoken =x'), 'sid=abc.def.ghi; csrftoken=abc.def.ghi');
    // a chunk with no name is garbled in place, not dropped
    assert.equal(
      garbled('sid=abc; flag; csrftoken=x'),
      'sid=abc.def.ghi; abc.def.ghi; csrftoken=abc.def.ghi',
    );
    assert.equal(garbled('=abc; sid=x'), 'abc.def.ghi; sid=abc.def.ghi');
    // nothing that looks like a pair, or a cookie that is one template: the whole value is replaced
    assert.equal(garbled('opaque'), 'abc.def.ghi');
    assert.equal(garbled('{{cookie}}'), 'abc.def.ghi');
    assert.equal(garbled('sid={{s}}; {{more}}'), 'sid=abc.def.ghi; abc.def.ghi');
    assert.equal(
      authProbe({ cookie: 'sid=abc; theme=dark' }, 'auth-garbage')[0]?.headers.cookie,
      'sid=abc.def.ghi; theme=abc.def.ghi',
    );
    assert.deepEqual(authProbe({ Cookie: 'sid=abc; csrftoken=def' }, 'auth-wrong-scheme'), []);
  });
  it('reads the scheme case-insensitively: a lowercase bearer becomes Token, not Bearer', () => {
    for (const [sent, swapped] of [
      ['bearer t0k', 'Token t0k'],
      ['BEARER t0k', 'Token t0k'],
      ['Bearer t0k', 'Token t0k'],
      ['token t0k', 'Bearer t0k'],
      ['Basic dXNlcg==', 'Bearer dXNlcg=='],
    ]) {
      const p = authProbe({ Authorization: sent }, 'auth-wrong-scheme');
      assert.equal(p.length, 1, sent);
      assert.equal(p[0].headers.Authorization, swapped, sent);
      assert.equal(p[0].probe?.detail, `Authorization uses the scheme ${swapped.split(' ')[0]}`, sent);
      // never a change of case only
      assert.notEqual(p[0].headers.Authorization.toLowerCase(), sent.toLowerCase(), sent);
    }
    // auth-garbage keeps the scheme as it was sent
    assert.equal(
      authProbe({ Authorization: 'bearer t0k' }, 'auth-garbage')[0]?.headers.Authorization,
      'bearer abc.def.ghi',
    );
  });
  it('takes any RFC 9110 token as a scheme, such as AWS4-HMAC-SHA256', () => {
    const aws = 'AWS4-HMAC-SHA256 Credential=AKID/20261225/us-east-1/s3/aws4_request, Signature=abc';
    const wrong = authProbe({ Authorization: aws }, 'auth-wrong-scheme');
    assert.equal(wrong.length, 1);
    assert.equal(wrong[0].headers.Authorization, aws.replace('AWS4-HMAC-SHA256 ', 'Bearer '));
    assert.equal(
      authProbe({ Authorization: aws }, 'auth-garbage')[0]?.headers.Authorization,
      'AWS4-HMAC-SHA256 abc.def.ghi',
    );
    for (const scheme of ['X-Custom', 'Hoba.v2', 'my_scheme', "a!#$%&'*+.^_`|~z"])
      assert.equal(
        authProbe({ Authorization: `${scheme} t0k` }, 'auth-wrong-scheme')[0]?.headers.Authorization,
        'Bearer t0k',
        scheme,
      );
  });
  it('a bare x-api-key has no scheme: garbage replaces the whole key, no wrong-scheme probe', () => {
    assert.equal(authProbe({ 'X-Api-Key': 'k3y' }, 'auth-garbage')[0]?.headers['X-Api-Key'], 'abc.def.ghi');
    assert.deepEqual(authProbe({ 'X-Api-Key': 'k3y' }, 'auth-wrong-scheme'), []);
    // a space after something that is not a token (here an =) is not a scheme either
    assert.equal(authProbe({ 'x-api-key': 'a=b c' }, 'auth-garbage')[0]?.headers['x-api-key'], 'abc.def.ghi');
    assert.deepEqual(authProbe({ 'x-api-key': 'a=b c' }, 'auth-wrong-scheme'), []);
  });
  it('probes an endpoint once and finds leaf paths', () => {
    const twice = generateProbes([reg, { ...reg, id: 'auth/register-2' }], { maxPerRequest: 100 });
    assert.equal(twice.filter((p) => p.probe?.of === 'auth/register-2').length, 0);
    assert.deepEqual(leafPaths({ a: { b: 1, c: { d: 2 } }, e: [1] }), [['a', 'b'], ['a', 'c', 'd'], ['e']]);
  });
});

describe('loadCorpus', () => {
  it('merges sources, adds config requests, probes last, ids unique', () => {
    const cfg = parseApiConfig(
      {
        old: { baseUrl: 'http://a:1' },
        new: { baseUrl: 'http://b:2' },
        corpus: [
          { kind: 'bruno', path: 'bruno' },
          {
            kind: 'requests',
            requests: [{ method: 'get', path: '/health', json: undefined, expectStatus: 200 }],
          },
        ],
        probes: { maxPerRequest: 4 },
      },
      fx,
    );
    const c = loadCorpus(cfg);
    assert.equal(c.main.length, 4);
    assert.ok(c.probes.length > 0 && c.probes.every((p) => p.source === 'probe'));
    assert.equal(new Set(c.requests.map((r) => r.id)).size, c.requests.length);
    assert.equal(c.vars.shopName, 'demo');
    assert.equal(c.main[3].method, 'GET');
  });
  it('strips base URLs in both syntaxes', () => {
    const b = new Set(['host']);
    assert.equal(stripBase('{{host}}/x?y=1', b), '/x?y=1');
    assert.equal(stripBase('https://api.example.com:8080/x', b), '/x');
    assert.equal(stripBase('{{host}}', b), '/');
  });
});
