import assert from 'node:assert/strict';
import os from 'node:os';
import { after, before, describe, it } from 'node:test';
import { parseApiConfig } from '../../src/modes/api/config.js';
import { loadCorpus } from '../../src/modes/api/corpus/load.js';
import { counts } from '../../src/modes/api/findings.js';
import {
  ANON,
  accessOf,
  compareMatrix,
  matrixHooks,
  matrixOf,
  roleHeaders,
  roleRequest,
} from '../../src/modes/api/matrix/matrix.js';
import { initialVars, resolve } from '../../src/modes/api/replay/engine.js';
import { replayAll } from '../../src/modes/api/replay/run.js';
import type { ApiConfig, CorpusRequest } from '../../src/modes/api/types.js';
import { type FixtureApp, startFixtureApp } from './fixture-app.js';

/** The raw config a parsed config came from (only what the tests change). */
function rawOf(c: ApiConfig) {
  return {
    old: { name: c.old.name, baseUrl: c.old.baseUrl, reset: c.old.reset },
    new: { name: c.new.name, baseUrl: c.new.baseUrl, reset: c.new.reset },
    corpus: c.corpus,
    probes: { enabled: false },
    roles: c.roles,
  };
}

describe('access classes', () => {
  it('maps status codes', () => {
    assert.deepEqual([200, 204, 302, 401, 403, 404, 422, 500, 0].map(accessOf), [
      'allowed',
      'allowed',
      'allowed',
      'denied',
      'denied',
      'rejected',
      'rejected',
      'error',
      'none',
    ]);
  });
});

describe('permission matrix against two live fixture apps', () => {
  let a: FixtureApp;
  let b: FixtureApp;
  let cfg: ApiConfig;
  before(async () => {
    a = await startFixtureApp({ variant: 'old' });
    b = await startFixtureApp({ variant: 'new', drift: { openDoor: true } });
    const reset = 'curl -sf -X POST "$RWA_BASE_URL/__reset" >/dev/null';
    cfg = parseApiConfig(
      {
        old: { name: 'old-app', baseUrl: a.url, reset },
        new: { name: 'new-app', baseUrl: b.url, reset },
        corpus: [
          {
            kind: 'requests',
            requests: [
              {
                id: 'auth/register',
                method: 'POST',
                path: '/api/users',
                json: { user: { username: 'u_{{uid}}', email: 'u_{{uid}}@x.com', password: 'pw' } },
                captures: [{ var: 'tok', from: 'body.user.token' }],
              },
              {
                id: 'items/create',
                method: 'POST',
                path: '/api/items',
                headers: { Authorization: 'Token {{tok}}' },
                json: { item: { title: 'Mine {{uid}}' } },
              },
              {
                id: 'admin/users',
                method: 'GET',
                path: '/api/admin/users',
                headers: { Authorization: 'Token {{tok}}' },
              },
              {
                id: 'items/delete',
                method: 'DELETE',
                path: '/api/items/{{slug}}',
                headers: { Authorization: 'Token {{tok}}' },
              },
            ],
          },
        ],
        probes: { enabled: false },
        // writes by other roles would create state the later steps depend on (see docs/api-mode.md)
        matrix: { methods: ['GET', 'DELETE'] },
        noiseRuns: 1,
        roles: [
          {
            name: 'bob',
            setup: [
              {
                method: 'POST',
                path: '/api/users',
                json: { user: { username: 'bob_{{uid}}', email: 'bob_{{uid}}@x.com', password: 'pw' } },
                captures: [{ var: 'tok_bob', from: 'body.user.token' }],
              },
            ],
            headers: { Authorization: 'Token {{tok_bob}}' },
          },
        ],
      },
      os.tmpdir(),
    );
  });
  after(async () => {
    await a.close();
    await b.close();
  });

  it('finds the door the rewrite opened, and nothing else', async () => {
    const c = loadCorpus(cfg);
    const [o, n, o2] = await replayAll(cfg, c.main, c.probes, c.vars, matrixHooks(cfg));
    const mo = matrixOf(o);
    assert.deepEqual(mo?.roles, ['anon', 'bob']);
    assert.deepEqual(
      mo?.rows.map((r) => r.endpoint),
      ['GET /api/admin/users', 'DELETE /api/items/{{slug}}'],
    );
    const del = mo?.rows[1];
    assert.equal(del?.cells.anon.access, 'denied');
    assert.equal(del?.cells.bob.status, 403, "a stranger may not delete the owner's item");
    assert.equal(del?.cells['as-written'].status, 204);
    const r = compareMatrix(cfg, mo, matrixOf(n), [matrixOf(o2)]);
    const real = r.findings.filter(counts);
    assert.equal(real.length, 1);
    assert.equal(real[0].category, 'door-opened');
    assert.equal(real[0].severity, 'high');
    assert.equal(real[0].id, 'permission:GET /api/admin/users:anon');
    assert.match(real[0].fixHint, /anonymous callers call GET \/api\/admin\/users \(200\).*refuses with 401/);
    assert.ok(r.rows.length === 2 && r.roles.includes('as-written'));
  });

  it('tries write methods in isolation: one reset per endpoint and role, and finds a write door', async () => {
    const c2 = await startFixtureApp({ variant: 'new', drift: { strangerDelete: true } });
    try {
      const iso = parseApiConfig(
        {
          ...rawOf(cfg),
          new: {
            name: 'new-app',
            baseUrl: c2.url,
            reset: 'curl -sf -X POST "$RWA_BASE_URL/__reset" >/dev/null',
          },
          matrix: { isolatedWrites: true },
          noiseRuns: 0,
        },
        os.tmpdir(),
      );
      const c = loadCorpus(iso);
      const [o, n] = await replayAll(iso, c.main, c.probes, c.vars, matrixHooks(iso));
      const mo = matrixOf(o);
      const del = mo?.rows.find((r) => r.endpoint.startsWith('DELETE'));
      assert.equal(del?.cells.anon.access, 'denied');
      assert.equal(del?.cells.bob.status, 403);
      assert.equal(del?.cells['as-written'].status, 204);
      // the isolated trial of the corpus's own item did not delete it before the later endpoints ran
      assert.ok(mo?.rows.find((r) => r.endpoint === 'POST /api/items')?.cells.bob);
      const r = compareMatrix(iso, mo, matrixOf(n), []);
      const real = r.findings.filter(counts);
      assert.ok(
        real.some(
          (f) => f.id === 'permission:DELETE /api/items/{{slug}}:bob' && f.category === 'door-opened',
        ),
        JSON.stringify(real.map((f) => f.id)),
      );
    } finally {
      await c2.close();
    }
  });

  it('skips roles whose setup failed and unresolved requests; honours the method filter', async () => {
    const bad = {
      ...cfg,
      roles: [{ ...cfg.roles[0], setup: [{ method: 'POST', path: '/api/users', json: {} }] }],
      matrix: { ...cfg.matrix, methods: ['GET'] },
      noiseRuns: 0,
    };
    const c = loadCorpus(bad);
    const [o] = await replayAll(bad, c.main, c.probes, c.vars, matrixHooks(bad));
    const m = matrixOf(o);
    assert.deepEqual(m?.setupFailed, ['bob']);
    assert.deepEqual(
      m?.rows.map((r) => r.endpoint),
      ['GET /api/admin/users'],
    );
    assert.equal(m?.rows[0].cells.bob, undefined);
    assert.ok(m?.rows[0].cells.anon);
  });
});

describe('access matrix with credentials in the config-level headers (issue 1172)', () => {
  const cfg = parseApiConfig(
    {
      old: { name: 'o', baseUrl: 'http://a:1' },
      new: { name: 'n', baseUrl: 'http://b:2' },
      corpus: [{ kind: 'requests', requests: [] }],
      headers: { Cookie: 'sessionId={{sid}}', Accept: 'application/json' },
      roles: [
        { name: 'bob', headers: { Cookie: 'sessionId={{sid_bob}}' } },
        { name: 'api', headers: { Authorization: 'Bearer {{key}}' } },
      ],
    },
    os.tmpdir(),
  );
  const req: CorpusRequest = {
    id: 'me/get',
    area: 'me',
    name: 'me',
    source: 'config',
    method: 'GET',
    path: '/api/me',
    headers: {},
    captures: [],
  };
  const vars = initialVars(cfg, 'old', {});
  vars.set('sid', 'S-OWNER');
  vars.set('sid_bob', 'S-BOB');
  vars.set('key', 'K');
  const sent = (role: string) =>
    resolve(roleRequest(cfg, req, role, roleHeaders(cfg, req, role)), vars, cfg).headers;
  const cookie = (h: Record<string, string>) =>
    Object.entries(h).find(([k]) => k.toLowerCase() === 'cookie')?.[1];

  it('the corpus request itself still gets the global Cookie', () => {
    assert.equal(cookie(resolve(req, vars, cfg).headers), 'sessionId=S-OWNER');
  });
  it('the anonymous cell sends no Cookie (not an empty one) and keeps the other global headers', () => {
    const h = sent(ANON);
    assert.equal(cookie(h), undefined);
    assert.ok(!Object.keys(h).some((k) => k.toLowerCase() === 'cookie'));
    assert.equal(h.Accept, 'application/json');
  });
  it("a role cell sends the role's own credentials, never the global ones", () => {
    assert.equal(cookie(sent('bob')), 'sessionId=S-BOB');
    const api = sent('api');
    assert.equal(api.Authorization, 'Bearer K');
    assert.equal(cookie(api), undefined);
  });
  it('matches header names in any case (a global COOKIE, authHeaders ["Cookie"])', () => {
    const c = parseApiConfig(
      {
        old: { name: 'o', baseUrl: 'http://a:1' },
        new: { name: 'n', baseUrl: 'http://b:2' },
        corpus: [{ kind: 'requests', requests: [] }],
        headers: { COOKIE: 'sessionId={{sid}}' },
        matrix: { authHeaders: ['Cookie'] },
      },
      os.tmpdir(),
    );
    const v = initialVars(c, 'old', {});
    v.set('sid', 'S');
    const h = resolve(roleRequest(c, req, ANON, roleHeaders(c, req, ANON)), v, c).headers;
    assert.equal(cookie(h), undefined);
    assert.equal(cookie(resolve(req, v, c).headers), 'sessionId=S');
  });
  it('keeps the global Cookie off a request with a per-side header override', () => {
    const sided: CorpusRequest = { ...req, sides: { new: { headers: { 'X-Side': 'n' } } } };
    const h = resolve(roleRequest(cfg, sided, ANON, roleHeaders(cfg, sided, ANON)), vars, cfg, 'new').headers;
    assert.equal(h['X-Side'], 'n');
    assert.equal(cookie(h), undefined);
  });
});

describe('access matrix end to end with the credential only in the config-level headers (issue 1172)', () => {
  let a: FixtureApp;
  let b: FixtureApp;
  before(async () => {
    a = await startFixtureApp({ variant: 'old' });
    b = await startFixtureApp({ variant: 'new' });
  });
  after(async () => {
    await a.close();
    await b.close();
  });
  it('the anonymous cell is refused on both sides; the request as written is allowed', async () => {
    const reset = 'curl -sf -X POST "$RWA_BASE_URL/__reset" >/dev/null';
    const c = parseApiConfig(
      {
        old: { name: 'old-app', baseUrl: a.url, reset },
        new: { name: 'new-app', baseUrl: b.url, reset },
        headers: { Cookie: 'token={{tok}}' },
        corpus: [
          {
            kind: 'requests',
            requests: [
              {
                id: 'auth/register',
                method: 'POST',
                path: '/api/users',
                // its own (empty) Cookie: the global one needs {{tok}}, which this request captures
                headers: { Cookie: '' },
                json: { user: { username: 'g_{{uid}}', email: 'g_{{uid}}@x.com', password: 'pw' } },
                captures: [{ var: 'tok', from: 'body.user.token' }],
              },
              { id: 'admin/users', method: 'GET', path: '/api/admin/users' },
            ],
          },
        ],
        probes: { enabled: false },
        matrix: { methods: ['GET'] },
        noiseRuns: 0,
      },
      os.tmpdir(),
    );
    const corpus = loadCorpus(c);
    const [o, n] = await replayAll(c, corpus.main, corpus.probes, corpus.vars, matrixHooks(c));
    for (const m of [matrixOf(o), matrixOf(n)]) {
      const row = m?.rows.find((r) => r.endpoint === 'GET /api/admin/users');
      assert.equal(row?.cells.anon.status, 401, 'the global Cookie must not be sent on the anonymous cell');
      assert.equal(row?.cells['as-written'].status, 200);
    }
  });
});
