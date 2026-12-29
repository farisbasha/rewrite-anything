import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { renderCard, renderMarkdown, renderSvg } from '../src/core/assess/render.js';
import { routeVariants, templateRoute } from '../src/core/frameworks/export.js';
import {
  ADAPTERS,
  type Discovery,
  discoverRoutes,
  discoveryToOpenApi,
  discoveryToRequests,
  FRAMEWORK_ADAPTER_API,
} from '../src/core/frameworks/index.js';
import { appHandlerMethods, pagesApiMethods, serverActionsIn } from '../src/core/frameworks/nextjs.js';
import {
  layoutNameOf,
  nuxtIgnored,
  pageRouteOf,
  serverRouteOf,
  vueRouterParams,
} from '../src/core/frameworks/nuxt.js';
import { conflictKeys, decodeEscapes, routeFile, routeOfDir } from '../src/core/frameworks/sveltekit.js';
import { bracketParams, maskComments, matchBracket, Src, splitTop } from '../src/core/frameworks/util.js';
import { loadApiConfig } from '../src/modes/api/config.js';
import { assess } from '../src/modes/app/assess.js';

const repo = path.resolve(import.meta.dirname, '../..');
const fx = (name: string) => path.join(repo, 'test/fixtures/frameworks', name);
const cli = path.join(repo, 'dist/src/cli.js');

/**
 * One fixture per adapter at least. A new adapter must add a line here (the test below fails
 * otherwise): `node --test dist/test/frameworks.test.js` runs just this file.
 */
const FIXTURES: Record<string, string[]> = {
  nextjs: ['next-app-router', 'next-pages-router'],
  'react-web': ['vite-router-app', 'react-router-7', 'react-router-7-flat-routes'],
  sveltekit: ['sveltekit-app', 'sveltekit-custom-routes'],
  nuxt: ['nuxt-app', 'nuxt4-app', 'nuxt-src-dir'],
};

const get = (name: string, id?: string): Discovery => {
  const d = discoverRoutes(fx(name), id);
  assert.ok(d, `no adapter for ${name}`);
  return d;
};

describe('adapter conformance (every adapter, every fixture)', () => {
  it('every registered adapter has a fixture and the current interface version', () => {
    for (const a of ADAPTERS) {
      assert.equal(a.apiVersion, FRAMEWORK_ADAPTER_API, a.id);
      assert.ok(
        FIXTURES[a.id]?.length,
        `adapter ${a.id} needs a fixture in test/fixtures/frameworks and a FIXTURES entry`,
      );
      assert.match(a.id, /^[a-z][a-z0-9-]*$/);
    }
  });

  for (const a of ADAPTERS)
    for (const name of FIXTURES[a.id] ?? [])
      describe(`${a.id} on ${name}`, () => {
        const d = a.discover(fx(name));

        it('detects the fixture', () => {
          assert.ok(a.detect(fx(name)));
          assert.equal(d.adapter.id, a.id);
        });

        it('is deterministic (two runs, identical JSON)', () => {
          assert.equal(JSON.stringify(a.discover(fx(name))), JSON.stringify(d));
        });

        it('uses relative posix paths and no absolute or machine specific text', () => {
          const json = JSON.stringify(d);
          assert.ok(!json.includes(fx(name)));
          assert.ok(!/"file":"\//.test(json));
          assert.ok(!json.includes('\\\\'));
        });

        it('every evidence points at a real file and line', () => {
          const evs: { file: string; line: number }[] = [];
          const walkEv = (v: unknown) => {
            if (Array.isArray(v)) v.forEach(walkEv);
            else if (v && typeof v === 'object') {
              const o = v as Record<string, unknown>;
              if (typeof o.file === 'string' && typeof o.line === 'number')
                evs.push({ file: o.file, line: o.line });
              Object.values(o).forEach(walkEv);
            }
          };
          walkEv(d);
          assert.ok(evs.length > 0);
          for (const e of evs) {
            const f = path.join(fx(name), e.file);
            assert.ok(fs.existsSync(f), `${e.file} missing`);
            const lines = fs.readFileSync(f, 'utf8').split('\n').length;
            assert.ok(e.line >= 1 && e.line <= lines, `${e.file}:${e.line} outside 1..${lines}`);
          }
        });

        it('counts match the lists', () => {
          const pages = d.pages.filter((p) => !p.special);
          assert.equal(d.counts.pages, pages.length);
          assert.equal(d.counts.apiRoutes, d.apiRoutes.length);
          assert.equal(
            d.counts.apiOperations,
            d.apiRoutes.reduce((n, r) => n + r.methods.length, 0),
          );
        });
      });
});

describe('Next.js App Router', () => {
  const d = get('next-app-router');

  it('reads version, routers, route groups, params, locale and layouts', () => {
    assert.equal(d.framework.version, '15.1.0');
    assert.deepEqual(d.framework.routers, ['app']);
    const routes = d.pages.filter((p) => !p.special).map((p) => p.route);
    assert.deepEqual(routes, [
      '/[locale]',
      '/blog/[...slug]',
      '/dashboard',
      '/docs/[[...path]]',
      '/form',
      '/products/[id]',
    ]);
    const blog = d.pages.find((p) => p.route === '/blog/[...slug]');
    assert.deepEqual(blog?.params, [{ name: 'slug', kind: 'catch-all' }]);
    assert.deepEqual(d.pages.find((p) => p.route === '/docs/[[...path]]')?.params, [
      { name: 'path', kind: 'optional-catch-all' },
    ]);
    const home = d.pages.find((p) => p.route === '/[locale]');
    assert.equal(home?.locale, true);
    const product = d.pages.find((p) => p.route === '/products/[id]');
    assert.deepEqual(product?.layouts, ['app/layout.tsx', 'app/(shop)/layout.tsx']);
    assert.equal(product?.rendering, 'client');
    assert.equal(blog?.rendering, 'server');
    assert.ok(blog?.tags.includes('static-params'));
    assert.ok(blog?.tags.includes('loading'));
  });

  it('skips private folders, intercepting routes and parallel slots, and says so', () => {
    const files = d.pages.map((p) => p.file);
    assert.ok(
      !files.some((f) => f.includes('_components') || f.includes('(.)modal') || f.includes('@stats')),
    );
    assert.ok(d.warnings.some((w) => w.includes('Intercepting')));
    assert.ok(d.warnings.some((w) => w.includes('parallel route slot')));
    assert.equal(d.pages.find((p) => p.special)?.special, 'not-found');
  });

  it('reads per-verb route handlers in every export style', () => {
    const by = Object.fromEntries(d.apiRoutes.map((r) => [r.route, r.methods.map((m) => m.method)]));
    assert.deepEqual(by['/api/items'], ['GET', 'POST']); // function + `export const POST = auth(...)`
    assert.deepEqual(by['/api/items/[id]'], ['GET', 'DELETE', 'HEAD']); // `export { GET as HEAD }`
    assert.deepEqual(by['/api/auth/[...nextauth]'], ['GET', 'POST']); // `export const { GET, POST } = handlers`
    assert.deepEqual(by['/api/upload'], ['POST']);
    const ping = d.apiRoutes.find((r) => r.route === '/api/ping');
    assert.deepEqual(
      ping?.methods.map((m) => m.method),
      ['ANY'],
    );
    assert.equal(ping?.methodsDetected, false);
  });

  it('flags runtime, auth hints, uploads and library handlers', () => {
    const items = d.apiRoutes.find((r) => r.route === '/api/items');
    assert.equal(items?.runtime, 'edge');
    assert.equal(items?.authHint, true);
    assert.equal(d.apiRoutes.find((r) => r.route === '/api/upload')?.upload, true);
    assert.ok(d.apiRoutes.find((r) => r.route === '/api/auth/[...nextauth]')?.tags.includes('next-auth'));
    assert.deepEqual(
      d.runtimeHints.map((h) => [h.file, h.runtime]),
      [['app/api/items/route.ts', 'edge']],
    );
  });

  it('finds server actions (file level and inline) and middleware', () => {
    assert.deepEqual(
      d.serverActions.map((a) => [a.name, a.scope]),
      [
        ['createPost', 'file'],
        ['deletePost', 'file'],
        ['save', 'inline'],
      ],
    );
    assert.equal(d.middleware.length, 1);
    assert.deepEqual(d.middleware[0].matcher, ['/dashboard/:path*', '/((?!api|_next).*)']);
    assert.equal(d.middleware[0].runtime, 'edge');
  });

  it('finds data layer, auth, caching, env, uploads, i18n and heavy packages', () => {
    const kinds = (l: { kind: string }[]) => l.map((k) => k.kind);
    assert.deepEqual(kinds(d.dataLayer), ['prisma', 'drizzle']);
    const prisma = d.dataLayer[0];
    assert.deepEqual(prisma.detail?.models, ['Post', 'User']);
    assert.equal(prisma.detail?.provider, 'postgresql');
    assert.deepEqual(d.dataLayer[1].detail?.tables, ['users']);
    assert.deepEqual(kinds(d.auth), ['next-auth']);
    assert.ok(kinds(d.caching).includes('revalidateTag'));
    assert.ok(kinds(d.caching).includes('fetch-revalidate'));
    assert.deepEqual(
      d.env.map((e) => [e.name, e.public]),
      [
        ['AUTH_SECRET', false],
        ['DATABASE_URL', false],
        ['NEXT_PUBLIC_SITE_URL', true],
      ],
    );
    assert.equal(d.env[0].declaredIn?.file, '.env.example');
    assert.equal(d.uploads[0].file, 'app/api/upload/route.ts');
    assert.equal(d.i18n?.kind, 'next-intl');
    assert.deepEqual(
      d.heavyDeps.map((h) => h.package),
      ['@radix-ui/*', 'recharts'],
    );
  });

  it('splits client and unmarked components (test files ignored)', () => {
    assert.deepEqual(d.components, { total: 15, clientDirective: 2, noDirective: 13 });
    assert.equal(d.counts.serverPages, 5);
    assert.equal(d.counts.clientPages, 1);
  });
});

describe('Next.js Pages Router', () => {
  const d = get('next-pages-router');

  it('lists pages with rendering mode, skips _app/_document, keeps 404 as special', () => {
    assert.deepEqual(d.framework.routers, ['pages']);
    assert.deepEqual(
      d.pages.map((p) => [p.route, p.rendering, p.special ?? null]),
      [
        ['/', 'ssg', null],
        ['/404', 'client', 'not-found'],
        ['/posts/[id]', 'ssr', null],
        ['/shop', 'client', null],
      ],
    );
    assert.equal(d.counts.pages, 3);
  });

  it('reads verbs of pages/api handlers from switch, comparisons and formidable use', () => {
    const by = Object.fromEntries(d.apiRoutes.map((r) => [r.route, r.methods.map((m) => m.method)]));
    assert.deepEqual(by['/api/users'], ['GET', 'POST']);
    assert.deepEqual(by['/api/users/[id]'], ['DELETE']); // `req.method !== 'DELETE'`
    assert.deepEqual(by['/api/avatar'], ['POST']);
    assert.deepEqual(by['/api/health'], ['ANY']);
    assert.equal(d.apiRoutes.find((r) => r.route === '/api/health')?.methodsDetected, false);
    assert.equal(d.apiRoutes.find((r) => r.route === '/api/avatar')?.upload, true);
    assert.equal(d.apiRoutes.find((r) => r.route === '/api/users/[id]')?.authHint, true);
    assert.ok(d.apiRoutes.find((r) => r.route === '/api/graphql')?.tags.includes('graphql'));
  });

  it('finds i18n config, supabase tables and getStaticProps / getServerSideProps', () => {
    assert.equal(d.i18n?.kind, 'next.config i18n');
    const sb = d.dataLayer.find((k) => k.kind === 'supabase');
    assert.deepEqual(sb?.detail?.tables, ['profiles']);
    assert.deepEqual(
      d.caching.map((k) => k.kind),
      ['getStaticProps', 'getServerSideProps'],
    );
  });
});

describe('Next.js route folders that other listers skip', () => {
  it('keeps .well-known, ios, build and e2e folders in app/ and pages/, drops only test-named files', () => {
    const dir = fs.mkdtempSync(path.join(repo, 'dist', 'next-folders-'));
    const put = (rel: string, text: string) => {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), text);
    };
    try {
      put('package.json', '{"dependencies":{"next":"^15.1.0"}}');
      const page = 'export default function P() { return null; }\n';
      put('app/page.tsx', page);
      put('app/ios/page.tsx', page);
      put('app/build/page.tsx', page);
      put('app/e2e/page.tsx', page);
      put('app/ios/page.test.tsx', page);
      put('app/.well-known/x/route.ts', 'export async function GET() { return new Response("x"); }\n');
      put('pages/android/index.tsx', page);
      put('pages/api/vendor/ping.ts', 'export default function h(req, res) { res.end(); }\n');
      const d = discoverRoutes(dir, 'nextjs');
      assert.ok(d);
      const pages = d.pages.filter((p) => !p.special).map((p) => p.route);
      assert.deepEqual(pages.sort(), ['/', '/android', '/build', '/e2e', '/ios']);
      const apis = d.apiRoutes.map((r) => r.route);
      assert.deepEqual(apis.sort(), ['/.well-known/x', '/api/vendor/ping']);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('React web (Vite + react-router)', () => {
  const d = get('vite-router-app');

  it('reads createBrowserRouter objects, nested children, lazy files and JSX <Route>', () => {
    assert.equal(d.framework.bundler, 'vite');
    assert.deepEqual(d.framework.routers, ['react-router']);
    assert.deepEqual(
      d.pages.map((p) => p.route),
      [
        '/',
        '/admin/*',
        '/admin/users',
        '/login',
        '/old',
        '/products/:id',
        '/settings',
        '/shop',
        '/shop/cart',
      ],
    );
    const product = d.pages.find((p) => p.route === '/products/:id');
    assert.equal(product?.componentFile, 'src/pages/Product.tsx');
    assert.deepEqual(product?.dataFns, ['loader']);
    assert.deepEqual(product?.params, [{ name: 'id', kind: 'dynamic' }]);
    assert.equal(d.pages.find((p) => p.route === '/settings')?.componentFile, 'src/pages/Settings.tsx');
    assert.equal(d.pages.find((p) => p.route === '/')?.componentFile, 'src/pages/Home.tsx');
    assert.deepEqual(d.pages.find((p) => p.route === '/login')?.dataFns, ['action']);
    assert.equal(d.warnings.length, 0);
  });

  it('reports heavy packages, env, client API calls', () => {
    assert.deepEqual(
      d.heavyDeps.map((h) => [h.package, h.category]),
      [
        ['leaflet', 'maps'],
        ['recharts', 'charts'],
      ],
    );
    assert.deepEqual(
      d.env.map((e) => e.name),
      ['VITE_API_URL'],
    );
    assert.deepEqual(
      d.clientApiCalls.map((c) => c.path),
      ['/api/items'],
    );
  });

  it('with no router, lists page-like files as a clearly marked guess', () => {
    const shiyiLike = discoverRoutes(path.join(repo, 'test/fixtures/assess/react-web-no-router'));
    assert.ok(shiyiLike);
    assert.ok(
      shiyiLike.pages.length > 0 && shiyiLike.pages.every((p) => p.heuristic && p.router === 'heuristic'),
    );
    assert.ok(shiyiLike.warnings.some((w) => w.includes('No router found')));
  });
});
describe('React Router 7 Framework Mode', () => {
  const d = get('react-router-7');

  it('detects Framework Mode', () => {
    assert.deepEqual(d.framework.routers, ['react-router-framework']);
  });
  it('extracts Framework Mode routes', () => {
    assert.deepEqual(d.pages.map((page) => page.route).sort(), [
      '/',
      '/about',
      '/dashboard',
      '/dashboard/settings',
      '/projects',
      '/projects',
      '/projects/:id',
      '/teams/:teamId',
    ]);
    assert.ok(!d.pages.some((page) => page.route === '/commented'));
  });
  it('preserves nested layout files', () => {
    const dashboardPages = d.pages.filter((page) => page.route.startsWith('/dashboard'));
    assert.equal(dashboardPages.length, 2);
    for (const page of dashboardPages) {
      assert.deepEqual(page.layouts, ['app/layouts/dashboard.tsx']);
    }
  });
  it('preserves parent route files for nested children', () => {
    const projectIndex = d.pages.find((page) => page.route === '/projects' && page.tags.includes('index'));

    assert.ok(projectIndex);
    assert.deepEqual(projectIndex.layouts, ['app/routes/projects.tsx']);

    const projectDetail = d.pages.find((page) => page.route === '/projects/:id');

    assert.ok(projectDetail);
    assert.deepEqual(projectDetail.layouts, ['app/routes/projects.tsx']);
  });
});
describe('parser helpers', () => {
  it('maskComments keeps offsets and leaves strings alone', () => {
    const src = "const a = 'http://x'; // hi\n/* b\nc */ export const GET = 1;";
    const m = maskComments(src);
    assert.equal(m.length, src.length);
    assert.ok(m.includes("'http://x'"));
    assert.ok(!m.includes('hi'));
    assert.equal(m.split('\n').length, 3);
  });

  it('matchBracket and splitTop survive strings, templates and a lone apostrophe in JSX text', () => {
    const t = "[{ a: ')' }, { b: `x${[1,2]}` }, { c: <p>Don't</p> }]";
    assert.equal(matchBracket(t, 0), t.length);
    assert.equal(splitTop(t, 1, t.length - 1).length, 3);
  });

  it('routes in commented-out code are ignored', () => {
    const s = new Src('route.ts', '// export async function POST() {}\nexport async function GET() {}\n');
    assert.deepEqual(
      appHandlerMethods(s).map((m) => m.method),
      ['GET'],
    );
  });

  it('pages api verbs: OPTIONS alone is kept as read, includes() lists count', () => {
    const s = new Src('a.ts', "if (!['GET', 'PUT'].includes(req.method)) return;\n");
    assert.deepEqual(
      pagesApiMethods(s).map((m) => m.method),
      ['GET', 'PUT'],
    );
  });

  it('server actions: only directive lines count, not strings that mention it', () => {
    const s = new Src('a.ts', 'const x = "\'use server\' is a directive";\nexport const y = 1;\n');
    assert.deepEqual(serverActionsIn(s), []);
  });
});

describe('exports for the API corpus', () => {
  const d = get('next-app-router');

  it('OpenAPI 3 skeleton: verbs, path params, source evidence, multipart for uploads', () => {
    const o = discoveryToOpenApi(d, 'fx') as {
      openapi: string;
      paths: Record<string, Record<string, Record<string, unknown>>>;
    };
    assert.equal(o.openapi, '3.0.3');
    assert.deepEqual(Object.keys(o.paths), [
      '/api/auth/{nextauth}',
      '/api/items',
      '/api/items/{id}',
      '/api/ping',
      '/api/upload',
    ]);
    assert.deepEqual(Object.keys(o.paths['/api/items']), ['get', 'post']);
    assert.equal(o.paths['/api/items'].post['x-rwa-source'], 'app/api/items/route.ts:6');
    assert.ok(JSON.stringify(o.paths['/api/upload'].post.requestBody).includes('multipart/form-data'));
    assert.equal(o.paths['/api/ping'].get['x-rwa-methods-unknown'], true);
  });

  it('requests entry: {{vars}}, skips auth-library handlers and multipart uploads, says why', () => {
    const r = discoveryToRequests(d);
    assert.equal(r.entry.kind, 'requests');
    assert.ok(r.entry.requests.some((q) => q.method === 'GET' && q.path === '/api/items/{{id}}'));
    assert.ok(!r.entry.requests.some((q) => q.path.includes('nextauth') || q.path === '/api/upload'));
    assert.deepEqual(r.vars, ['id']);
    assert.equal(r.skipped.length, 2);
  });

  it('the requests entry is a valid corpus source for rewrite-anything.api.json', () => {
    const tmp = fs.mkdtempSync(path.join(process.env.RUNNER_TEMP ?? '/tmp', 'rwa-routes-'));
    try {
      const cfg = path.join(tmp, 'rewrite-anything.api.json');
      fs.writeFileSync(
        cfg,
        JSON.stringify({
          old: { name: 'next', baseUrl: 'http://127.0.0.1:3000', reset: 'true' },
          new: { name: 'express', baseUrl: 'http://127.0.0.1:4000', reset: 'true' },
          corpus: [discoveryToRequests(d).entry],
        }),
      );
      const loaded = loadApiConfig(cfg);
      assert.equal(loaded.corpus[0].kind, 'requests');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('rwa assess for Next.js and React web', () => {
  it('next app router: counts, split, paths, effort for API and Expo, honest pack status', () => {
    const r = assess(fx('next-app-router'));
    assert.equal(r.project.kind, 'next');
    assert.equal(r.counts.units, 6);
    assert.equal(r.counts.approximate, false);
    assert.equal(r.web?.counts.apiOperations, 9);
    assert.equal(r.web?.counts.serverActions, 3);
    assert.equal(r.web?.counts.clientComponents, 2);
    assert.deepEqual(
      r.effort.map((e) => e.target),
      ['express', 'react-native-expo'],
    );
    assert.ok(r.web?.paths.every((p) => p.proven === false));
    assert.deepEqual(
      r.web?.paths.map((p) => p.id),
      ['next-to-api', 'next-to-expo'],
    );
    assert.ok(r.risks.some((k) => k.package === 'recharts'));
  });

  it('pages router fixture: no client-component line, graphql noted', () => {
    const r = assess(fx('next-pages-router'));
    assert.equal(r.counts.units, 3);
    assert.ok(r.web?.capabilities.dataLayer.includes('graphql'));
    assert.ok(!renderCard(r).includes('without "use client"'));
  });

  it('vite app: routes from the router, Expo estimate with heavy packages, pack react-web-to-expo', () => {
    const r = assess(fx('vite-router-app'));
    assert.equal(r.project.kind, 'react-web');
    assert.equal(r.counts.units, 9);
    assert.equal(r.counts.approximate, false);
    assert.deepEqual(
      r.effort.map((e) => e.target),
      ['react-native-expo'],
    );
    assert.ok(r.risks.some((k) => k.package === 'leaflet' && k.effort === 'hard'));
    assert.equal(r.effort[0].pack?.id, 'react-web-to-expo');
  });

  it('the card, Markdown and SVG all carry the routes and rewrite paths', () => {
    const r = assess(fx('next-app-router'));
    for (const out of [renderCard(r), renderMarkdown(r), renderSvg(r)]) {
      assert.ok(out.includes('/blog/[...slug]') || out.includes('more pages'));
      assert.ok(out.includes('REWRITE PATHS') || out.includes('Rewrite paths'));
    }
    assert.ok(renderMarkdown(r).includes('| api | `/api/items` | GET, POST |'));
    assert.deepEqual(assess(fx('next-app-router')), r);
  });
});

describe('rwa routes (CLI)', () => {
  const run = (...args: string[]) => spawnSync('node', [cli, ...args], { encoding: 'utf8' });

  it('prints a text summary', () => {
    const r = run('routes', fx('next-app-router'));
    assert.equal(r.status, 0);
    assert.ok(r.stdout.includes('API ROUTES'));
    assert.ok(r.stdout.includes('/api/items/[id]'));
  });

  it('--json is the discovery, --openapi and --requests are the corpus helpers', () => {
    const j = JSON.parse(run('routes', fx('next-pages-router'), '--json').stdout);
    assert.equal(j.schema, 'rewrite-anything/routes@0');
    assert.equal(JSON.parse(run('routes', fx('next-pages-router'), '--openapi').stdout).openapi, '3.0.3');
    const req = run('routes', fx('next-pages-router'), '--requests');
    assert.equal(JSON.parse(req.stdout).kind, 'requests');
    assert.ok(req.stderr.includes('chain.vars'));
  });

  it('fails clearly on a folder that is not a supported web project', () => {
    const r = run('routes', path.join(repo, 'test/fixtures/assess/unknown-app'));
    assert.equal(r.status, 1);
    assert.ok(r.stderr.includes('rwa routes reads Next.js, Nuxt, SvelteKit, React (web) routes'), r.stderr);
  });
});
describe('React Router 7 flatRoutes()', () => {
  const d = get('react-router-7-flat-routes');

  it('warns when flatRoutes() is detected', () => {
    assert.ok(d.warnings.some((warning) => warning.includes('flatRoutes()')));
  });

  it('does not guess file-based routes', () => {
    assert.equal(d.pages.length, 0);
  });
});

describe('bracket params (shared by the file-based adapters)', () => {
  it('reads dynamic, catch-all, optional, optional catch-all, matchers and a bare [...]', () => {
    assert.deepEqual(bracketParams('/a/[id]/[...rest]'), [
      { name: 'id', kind: 'dynamic' },
      { name: 'rest', kind: 'catch-all' },
    ]);
    assert.deepEqual(bracketParams('/[[lang]]/docs/[[...path]]'), [
      { name: 'lang', kind: 'optional' },
      { name: 'path', kind: 'optional-catch-all' },
    ]);
    assert.deepEqual(bracketParams('/items/[id=integer]'), [
      { name: 'id', kind: 'dynamic', matcher: 'integer' },
    ]);
    assert.deepEqual(bracketParams('/[[lang=locale]]/[...rest=path]'), [
      { name: 'lang', kind: 'optional', matcher: 'locale' },
      { name: 'rest', kind: 'catch-all', matcher: 'path' },
    ]);
    assert.deepEqual(bracketParams('/files/[...]'), [{ name: '_', kind: 'catch-all' }]);
    assert.deepEqual(bracketParams('/u/user-[a]-[b]'), [
      { name: 'a', kind: 'dynamic' },
      { name: 'b', kind: 'dynamic' },
    ]);
  });

  it('templates every form without brackets left over', () => {
    assert.equal(
      templateRoute('/[[lang]]/items/[id=integer]/[...rest]', 'openapi'),
      '/{lang}/items/{id}/{rest}',
    );
    assert.equal(templateRoute('/docs/[[...path]]', 'corpus'), '/docs/{{path}}');
  });

  it('expands each [[x]] segment to with and without it, never [[...x]]', () => {
    assert.deepEqual(routeVariants('/[[lang]]/about'), ['/[[lang]]/about', '/about']);
    assert.deepEqual(routeVariants('/[[a]]/[[b]]'), ['/[[a]]/[[b]]', '/[[b]]', '/[[a]]', '/']);
    assert.deepEqual(routeVariants('/docs/[[...path]]'), ['/docs/[[...path]]']);
  });

  it('Next [[...x]] API route: one OpenAPI path, catch-all and optional marked', () => {
    const d = {
      adapter: { label: 'Next.js' },
      apiRoutes: [
        {
          route: '/api/docs/[[...path]]',
          file: 'app/api/docs/[[...path]]/route.ts',
          line: 1,
          router: 'app',
          params: bracketParams('/api/docs/[[...path]]'),
          methods: [{ method: 'GET', line: 1 }],
          methodsDetected: true,
          runtime: 'node',
          authHint: false,
          upload: false,
          tags: [],
        },
      ],
    } as unknown as Discovery;
    const o = discoveryToOpenApi(d) as { paths: Record<string, Record<string, { parameters: unknown[] }>> };
    assert.deepEqual(Object.keys(o.paths), ['/api/docs/{path}']);
    assert.deepEqual(o.paths['/api/docs/{path}'].get.parameters, [
      {
        name: 'path',
        in: 'path',
        required: true,
        schema: { type: 'string' },
        'x-rwa-catch-all': true,
        'x-rwa-optional': true,
      },
    ]);
  });
});

describe('SvelteKit', () => {
  const d = get('sveltekit-app');
  const page = (route: string) => d.pages.find((p) => p.route === route && !p.special);
  const api = (route: string) => d.apiRoutes.find((r) => r.route === route);

  it('route file names, folders and escapes', () => {
    assert.deepEqual(routeFile('+page@(app).svelte'), { kind: 'page', reset: '(app)' });
    assert.deepEqual(routeFile('+page@.svelte'), { kind: 'page', reset: '' });
    assert.deepEqual(routeFile('+page.server.ts'), { kind: 'page-js', server: true });
    assert.deepEqual(routeFile('+server.js'), { kind: 'server' });
    assert.equal(routeFile('Header.svelte'), undefined);
    assert.equal(routeOfDir('(app)/dashboard/[id]'), '/dashboard/[id]');
    assert.equal(routeOfDir(''), '/');
    assert.equal(decodeEscapes('[x+3a]-[x+29]'), ':-)');
    assert.equal(decodeEscapes('[u+1f600]'), '\u{1f600}');
    // forms SvelteKit rejects at build time stay as written
    assert.equal(decodeEscapes('[u+d83d-de00]'), '[u+d83d-de00]');
    assert.equal(decodeEscapes('[X+3A]'), '[X+3A]');
    assert.equal(decodeEscapes('why[x+3f]'), 'why%3F');
    assert.equal(decodeEscapes('[x+5b]x[x+5d]'), '%5Bx%5D');
    // the keys SvelteKit compares for conflicts: matchers keep routes apart, a [[x]] that is not last is expanded
    assert.deepEqual(conflictKeys('/[[lang]]/about'), ['about', '<*>/about']);
    assert.deepEqual(conflictKeys('/(app)/items/[id=integer]'), ['items/<=integer>']);
    assert.deepEqual(conflictKeys('/items/[slug]'), ['items/<*>']);
    assert.deepEqual(conflictKeys('/about/[[lang]]'), ['about/<?*>']);
  });

  it('auto-detects the adapter and reads version and routes folder', () => {
    assert.equal(d.adapter.id, 'sveltekit');
    assert.equal(d.framework.version, '2.15.1');
    assert.deepEqual(d.framework.routers, ['src/routes']);
  });

  it('lists pages: groups removed, escapes decoded, every folder name kept', () => {
    const routes = d.pages.filter((p) => !p.special).map((p) => p.route);
    assert.deepEqual(
      [...routes].sort(),
      [
        '/',
        '/[[lang]]/contact',
        '/about',
        '/beta',
        '/blog/[slug]',
        '/build',
        '/contact',
        '/dashboard',
        '/dashboard/reports',
        '/dashboard/settings',
        '/docs/[...path]',
        '/drafts',
        '/e2e',
        '/embed',
        '/faq/why%3F',
        '/ios',
        '/items/[id=integer]',
        '/items/[slug]',
        '/lost',
        '/pricing',
        '/smileys/:-)',
        '/spa',
        '/static',
        '/terms',
        '/terms',
      ].sort(),
    );
    assert.ok(d.pages.every((p) => p.router === 'sveltekit'));
    assert.ok(!d.pages.some((p) => p.file.endsWith('helpers.ts')));
    assert.equal(d.pages.find((p) => p.special)?.special, 'error');
  });

  it('params: optional, matcher, and [...rest] as an optional catch-all (it matches zero segments)', () => {
    assert.deepEqual(page('/docs/[...path]')?.params, [{ name: 'path', kind: 'optional-catch-all' }]);
    assert.deepEqual(page('/[[lang]]/contact')?.params, [{ name: 'lang', kind: 'optional' }]);
    assert.equal(page('/[[lang]]/contact')?.locale, true);
    assert.deepEqual(page('/items/[id=integer]')?.params, [
      { name: 'id', kind: 'dynamic', matcher: 'integer' },
    ]);
    assert.ok(page('/items/[id=integer]')?.tags.includes('param-matcher'));
    assert.deepEqual(api('/api/[[v=version]]/things/[id=integer]/[...rest=path]')?.params, [
      { name: 'v', kind: 'optional', matcher: 'version' },
      { name: 'id', kind: 'dynamic', matcher: 'integer' },
      { name: 'rest', kind: 'optional-catch-all', matcher: 'path' },
    ]);
  });

  it('layout chains include (group) layouts and honour @ resets on pages and layouts', () => {
    const root = 'src/routes/+layout.svelte';
    assert.deepEqual(page('/pricing')?.layouts, [root, 'src/routes/(marketing)/+layout.svelte']);
    assert.deepEqual(page('/dashboard')?.layouts, [
      root,
      'src/routes/(app)/+layout.svelte',
      'src/routes/(app)/dashboard/+layout.svelte',
    ]);
    assert.deepEqual(page('/dashboard/settings')?.layouts, [root, 'src/routes/(app)/+layout.svelte']);
    assert.ok(page('/dashboard/settings')?.tags.includes('layout-reset'));
    assert.deepEqual(page('/embed')?.layouts, [root]);
    // +layout@(app).svelte: its parent is the (app) layout, the dashboard layout is skipped
    assert.deepEqual(page('/dashboard/reports')?.layouts, [
      root,
      'src/routes/(app)/+layout.svelte',
      'src/routes/(app)/dashboard/reports/+layout@(app).svelte',
    ]);
    assert.deepEqual(page('/lost')?.layouts, [root]);
    assert.ok(
      d.warnings.includes(
        'src/routes/lost/+page@nowhere.svelte: layout reset @nowhere names no parent folder, so SvelteKit fails the build; listed with the root layout.',
      ),
    );
  });

  it('rendering from page options, inherited from script-only layouts too', () => {
    assert.equal(page('/')?.rendering, 'ssg'); // +page.ts prerender = true
    assert.equal(page('/items/[id=integer]')?.rendering, 'client'); // +page.ts ssr = false
    assert.equal(page('/spa')?.rendering, 'client'); // spa/+layout.ts ssr = false, no +layout.svelte
    assert.equal(page('/docs/[...path]')?.rendering, 'ssg'); // docs/+layout.ts prerender = true
    assert.equal(page('/blog/[slug]')?.rendering, 'ssr');
    assert.ok(page('/static')?.tags.includes('no-csr'));
    assert.deepEqual(page('/spa')?.layouts, ['src/routes/+layout.svelte']);
    // prerender = !dev: not read, and said once at its line
    assert.equal(page('/beta')?.rendering, 'unknown');
    const site = 'src/routes/beta/+page.ts:3 prerender is not a literal';
    const beta = d.warnings.filter((w) => w.startsWith(site));
    assert.equal(beta.length, 1);
  });

  it('load and actions as data functions; a script-only page is listed; route conflicts warn', () => {
    assert.deepEqual(page('/')?.dataFns, ['load']);
    assert.deepEqual(page('/blog/[slug]')?.dataFns, ['actions', 'server-load']);
    assert.equal(page('/drafts')?.file, 'src/routes/drafts/+page.server.ts');
    assert.deepEqual(page('/drafts')?.tags, ['error-boundary', 'no-component']);
    const conflicts = d.warnings.filter((w) => w.includes('SvelteKit fails the build on conflicting routes'));
    assert.deepEqual(conflicts, [
      'src/routes/(app)/terms/+page.svelte and src/routes/(marketing)/terms/+page.svelte give the same URLs (/terms); SvelteKit fails the build on conflicting routes.',
      'src/routes/[[lang]]/contact/+page.svelte and src/routes/contact/+page.svelte give the same URLs (/contact); SvelteKit fails the build on conflicting routes.',
    ]);
  });

  it('reads +server verbs, ignores commented-out exports, fallback alone gives ANY', () => {
    const by = Object.fromEntries(d.apiRoutes.map((r) => [r.route, r.methods.map((m) => m.method)]));
    assert.deepEqual(by, {
      '/.well-known/security.txt': ['GET'],
      '/about': ['GET'],
      '/api/[[v=version]]/things/[id=integer]/[...rest=path]': ['GET'],
      '/api/items': ['GET', 'POST'],
      '/api/items/[id]': ['GET', 'PUT'],
      '/api/mixed': ['GET'],
      '/api/proxy/[...rest]': ['ANY'],
      '/api/upload': ['POST'],
      '/sitemap.xml': ['GET'],
    });
    assert.deepEqual(api('/api/items')?.methods, [
      { method: 'GET', line: 4 },
      { method: 'POST', line: 13 },
    ]);
    assert.equal(api('/api/proxy/[...rest]')?.methodsDetected, false);
    assert.deepEqual(api('/api/proxy/[...rest]')?.tags, ['fallback']);
    assert.deepEqual(api('/api/mixed')?.tags, ['fallback', 'fallback-other-verbs']);
    assert.equal(api('/api/mixed')?.methodsDetected, true);
    assert.deepEqual(api('/about')?.tags, ['content-negotiation']);
    assert.equal(api('/api/items/[id]')?.authHint, true);
    assert.equal(api('/api/items')?.authHint, false);
    assert.equal(api('/api/upload')?.upload, true);
    assert.equal(d.counts.apiOperations, 11);
  });

  it('hooks, env (static, dynamic, aliased), data layer, caching, client calls and i18n', () => {
    assert.equal(d.middleware.length, 1);
    assert.equal(d.middleware[0].file, 'src/hooks.server.ts');
    const env = Object.fromEntries(d.env.map((e) => [e.name, e.public]));
    assert.deepEqual(env, {
      APP_MODE: false,
      DATABASE_URL: false,
      PUBLIC_SITE_NAME: true,
      SESSION_SECRET: false,
    });
    assert.deepEqual(d.env.find((e) => e.name === 'SESSION_SECRET')?.uses, [
      { file: 'src/lib/server/config.ts', line: 3 },
    ]);
    assert.deepEqual(d.env.find((e) => e.name === 'APP_MODE')?.uses, [
      { file: 'src/lib/server/config.ts', line: 4 },
    ]);
    assert.deepEqual(d.dataLayer.find((c) => c.kind === 'drizzle')?.detail?.tables, ['items']);
    assert.ok(d.caching.some((c) => c.kind === 'prerender' && c.count === 3));
    assert.ok(d.caching.some((c) => c.kind === 'setHeaders-cache-control'));
    // the apostrophe in Note.svelte markup does not hide the script after it; the HTML comment is not read
    assert.deepEqual(
      d.clientApiCalls.map((c) => c.path),
      ['/api/items', '/api/note'],
    );
    assert.equal(d.i18n?.kind, '@inlang/paraglide-sveltekit');
    assert.equal(d.components.total, 2);
  });

  it('OpenAPI: [[x]] gives both paths, params carry optional, matcher and catch-all marks', () => {
    const o = discoveryToOpenApi(d, 'fx') as {
      paths: Record<string, Record<string, { parameters?: Record<string, unknown>[] }>>;
    };
    assert.deepEqual(Object.keys(o.paths), [
      '/.well-known/security.txt',
      '/about',
      '/api/items',
      '/api/items/{id}',
      '/api/mixed',
      '/api/proxy/{rest}',
      '/api/things/{id}/{rest}',
      '/api/upload',
      '/api/{v}/things/{id}/{rest}',
      '/sitemap.xml',
    ]);
    assert.deepEqual(o.paths['/api/{v}/things/{id}/{rest}'].get.parameters, [
      {
        name: 'v',
        in: 'path',
        required: true,
        schema: { type: 'string' },
        'x-rwa-optional': true,
        'x-rwa-matcher': 'version',
      },
      { name: 'id', in: 'path', required: true, schema: { type: 'string' }, 'x-rwa-matcher': 'integer' },
      {
        name: 'rest',
        in: 'path',
        required: true,
        schema: { type: 'string' },
        'x-rwa-catch-all': true,
        'x-rwa-optional': true,
        'x-rwa-matcher': 'path',
      },
    ]);
    assert.deepEqual(
      o.paths['/api/things/{id}/{rest}'].get.parameters?.map((p) => p.name),
      ['id', 'rest'],
    );
    assert.equal((o as Record<string, unknown>)['x-rwa-collisions'], undefined);
    const r = discoveryToRequests(d);
    assert.ok(r.entry.requests.some((q) => q.method === 'PUT' && q.path === '/api/items/{{id}}'));
    assert.ok(r.entry.requests.some((q) => q.path === '/api/things/{{id}}/{{rest}}'));
    assert.ok(r.entry.requests.every((q) => !q.path.includes('[')));
    assert.deepEqual(r.vars, ['id', 'rest', 'v']);
  });

  it('two routes giving one path and verb: the first is kept and the collision is listed', () => {
    const dup = {
      ...d,
      apiRoutes: [api('/api/mixed'), { ...api('/api/mixed'), file: 'other/+server.ts' }],
    } as Discovery;
    const o = discoveryToOpenApi(dup) as Record<string, unknown>;
    assert.deepEqual(o['x-rwa-collisions'], [
      'GET /api/mixed: src/routes/api/mixed/+server.ts:1 and other/+server.ts:1 (first kept)',
    ]);
    assert.equal(discoveryToRequests(dup).skipped.length, 1);
  });

  it('kit.files.routes moves the routes folder (nested objects too); extensions warn', () => {
    const c = get('sveltekit-custom-routes');
    assert.deepEqual(c.framework.routers, ['app/pages']);
    assert.ok(
      c.warnings.includes(
        'svelte.config.js:2 sets extensions: page and layout files with other extensions (mdsvex +page.svx, +page.md) are not read.',
      ),
    );
    assert.deepEqual(
      c.pages.map((p) => p.file),
      ['app/pages/+page.svelte'],
    );
    assert.deepEqual(
      c.apiRoutes.map((r) => r.route),
      ['/hello'],
    );
  });

  it('a kit.files.routes that is not a plain string and an mdsvex dependency are warnings', () => {
    const dir = fs.mkdtempSync(path.join(repo, 'dist', 'sveltekit-'));
    try {
      fs.writeFileSync(
        path.join(dir, 'package.json'),
        '{"devDependencies":{"@sveltejs/kit":"^2.15.1","mdsvex":"^0.12.0"}}',
      );
      fs.writeFileSync(
        path.join(dir, 'svelte.config.js'),
        "import path from 'node:path';\n\nexport default {\n  kit: { files: { routes: path.join('src', 'pages') } },\n};\n",
      );
      const t = discoverRoutes(dir);
      assert.deepEqual(t?.framework.routers, ['src/routes']);
      assert.ok(
        t?.warnings.includes(
          'svelte.config.js:4 sets kit.files.routes to a value that is not a plain string; read src/routes instead.',
        ),
      );
      assert.ok(t?.warnings.includes('package.json:1 has mdsvex: +page.svx / +page.md pages are not read.'));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('Nuxt', () => {
  const d = get('nuxt-app');
  const page = (route: string) => d.pages.find((p) => p.route === route && !p.special);

  it('file name helpers: verb suffix, index, groups, client/server pages, vue-router params', () => {
    assert.deepEqual(serverRouteOf('users/[id].delete.ts'), { route: '/users/[id]', method: 'DELETE' });
    assert.deepEqual(serverRouteOf('index.post.ts'), { route: '/', method: 'POST' });
    assert.deepEqual(serverRouteOf('sitemap.xml.ts'), { route: '/sitemap.xml', method: undefined });
    // Nitro's suffixes are lowercase only; an environment suffix comes after the verb
    assert.deepEqual(serverRouteOf('report.GET.ts'), { route: '/report.GET', method: undefined });
    assert.deepEqual(serverRouteOf('debug.get.dev.ts'), { route: '/debug', method: 'GET', env: 'dev' });
    const feed = serverRouteOf('feed.prerender.ts');
    assert.deepEqual(feed, { route: '/feed', method: undefined, env: 'prerender' });
    assert.equal(layoutNameOf('desktop/Wide.vue'), 'desktop-wide');
    assert.equal(layoutNameOf('desktop/DesktopWide.vue'), 'desktop-wide');
    assert.equal(layoutNameOf('MyLayout.vue'), 'my-layout');
    assert.equal(nuxtIgnored('-draft.vue'), true);
    assert.equal(nuxtIgnored('-partials/card.vue'), false);
    assert.deepEqual(pageRouteOf('(shop)/cart/index.vue'), { segs: ['cart'], mode: undefined });
    assert.deepEqual(pageRouteOf('admin.client.vue'), { segs: ['admin'], mode: 'client' });
    assert.deepEqual(vueRouterParams('/:lang?/u/:id(\\d+)/:rest(.*)*'), [
      { name: 'lang', kind: 'optional' },
      { name: 'id', kind: 'dynamic' },
      { name: 'rest', kind: 'optional-catch-all' },
    ]);
  });

  it('auto-detects Nuxt 3 and its folders', () => {
    assert.equal(d.adapter.id, 'nuxt');
    assert.equal(d.framework.version, '3.15.1');
    assert.deepEqual(d.framework.routers, ['pages', 'server']);
  });

  it('lists pages: index, params, optional, catch-all, groups, nested parents, ignored files', () => {
    const routes = d.pages.filter((p) => !p.special).map((p) => p.route);
    assert.deepEqual(
      [...routes].sort(),
      [
        '/',
        '/[[lang]]/contact',
        '/about',
        '/admin/dashboard',
        '/blog/[...slug]',
        '/build/status',
        '/dynamic',
        '/old/:id',
        '/posts/[id]',
        '/posts/[slug]',
        '/pricing',
        '/settings',
        '/settings/profile',
        '/user-[group]-[id]',
        '/users',
        '/users/[id]',
      ].sort(),
    );
    assert.ok(d.pages.every((p) => p.router === 'nuxt'));
    assert.ok(!d.pages.some((p) => p.file.includes('-draft')));
    assert.equal(page('/users')?.file, 'pages/users/index.vue');
    assert.equal(page('/settings')?.file, 'pages/settings.vue');
    // Vue Router's /:slug(.*)* also matches zero segments
    assert.deepEqual(page('/blog/[...slug]')?.params, [{ name: 'slug', kind: 'optional-catch-all' }]);
    assert.ok(
      d.warnings.includes(
        '2 page files give the same route shape: pages/posts/[id].vue, pages/posts/[slug].vue. Vue Router uses the first match.',
      ),
    );
    assert.deepEqual(page('/[[lang]]/contact')?.params, [{ name: 'lang', kind: 'optional' }]);
    assert.equal(page('/[[lang]]/contact')?.locale, true);
    assert.deepEqual(
      page('/user-[group]-[id]')?.params.map((p) => p.name),
      ['group', 'id'],
    );
    assert.equal(d.pages.find((p) => p.special)?.file, 'error.vue');
  });

  it('layouts: app.vue, the named or default layout, then parent pages', () => {
    assert.deepEqual(page('/users/[id]')?.layouts, ['app.vue', 'layouts/default.vue', 'pages/users.vue']);
    assert.deepEqual(page('/settings/profile')?.layouts, [
      'app.vue',
      'layouts/default.vue',
      'pages/settings.vue',
    ]);
    assert.deepEqual(page('/about')?.layouts, ['app.vue', 'layouts/plain.vue']);
    assert.deepEqual(page('/old/:id')?.layouts, ['app.vue']);
    assert.ok(page('/old/:id')?.tags.includes('no-layout'));
    assert.ok(page('/old/:id')?.tags.includes('custom-path'));
    assert.deepEqual(page('/old/:id')?.params, [{ name: 'id', kind: 'dynamic' }]);
  });

  it('a definePageMeta value that is not a literal is a warning, not a guess', () => {
    assert.deepEqual(page('/dynamic')?.layouts, ['app.vue']);
    assert.ok(
      d.warnings.some((w) => w.startsWith('pages/dynamic.vue:4 definePageMeta path is not a literal')),
    );
    assert.ok(
      d.warnings.some((w) => w.startsWith('pages/dynamic.vue:5 definePageMeta layout is not a literal')),
    );
    assert.ok(d.warnings.some((w) => w.includes('pages:extend')));
  });

  it('rendering from routeRules and .client pages, data functions from the script', () => {
    assert.equal(page('/')?.rendering, 'ssg');
    assert.equal(page('/admin/dashboard')?.rendering, 'client');
    assert.ok(page('/admin/dashboard')?.tags.includes('client-only'));
    assert.equal(page('/about')?.rendering, 'ssr');
    assert.deepEqual(page('/')?.dataFns, ['useFetch']);
    assert.deepEqual(page('/users/[id]')?.dataFns, ['$fetch', 'useAsyncData']);
  });

  it('server/api and server/routes: verb suffix, assertMethod, ANY, ignored files', () => {
    const ops = d.apiRoutes.flatMap((r) => r.methods.map((m) => `${m.method} ${r.route}`)).sort();
    assert.deepEqual(ops, [
      'ANY /api/me',
      'ANY /sitemap.xml',
      'DELETE /api/items/[id]',
      'GET /.well-known/security.txt',
      'GET /api/files/[...]',
      'GET /api/items',
      'GET /api/items/[id]',
      'GET /health',
      'POST /api/items',
      'POST /api/upload',
    ]);
    assert.ok(
      d.apiRoutes.every(
        (r) => r.router === 'nuxt' && !r.file.includes('-wip') && !r.file.includes('middleware'),
      ),
    );
    const me = d.apiRoutes.find((r) => r.route === '/api/me');
    assert.equal(me?.methodsDetected, false);
    assert.equal(me?.authHint, true);
    assert.deepEqual(d.apiRoutes.find((r) => r.route === '/api/files/[...]')?.params, [
      { name: '_', kind: 'catch-all' },
    ]);
    assert.equal(d.apiRoutes.find((r) => r.route === '/api/upload')?.upload, true);
    assert.ok(d.apiRoutes.find((r) => r.route === '/health')?.tags.includes('cached'));
    assert.equal(d.apiRoutes.find((r) => r.route === '/api/items/[id]')?.line, 2);
  });

  it('env, data layer, client calls, components, i18n', () => {
    assert.deepEqual(
      d.env.map((e) => [e.name, e.public]),
      [
        ['DATABASE_URL', false],
        ['NUXT_PUBLIC_API_BASE', true],
        ['NUXT_SESSION_PASSWORD', false],
      ],
    );
    assert.ok(d.dataLayer.some((c) => c.kind === 'prisma'));
    assert.deepEqual(d.clientApiCalls.map((c) => c.path).sort(), [
      '/api/items',
      '/api/items/${route.params.id}',
      '/api/me',
    ]);
    assert.equal(d.components.total, 1);
    assert.equal(d.i18n?.kind, 'locale segment');
    const log = { file: 'server/middleware/log.ts', line: 1, matcher: [], runtime: 'unknown' };
    assert.deepEqual(d.middleware, [log]);
  });

  it('OpenAPI and requests: one path for both item files, the bare catch-all as {_}', () => {
    const o = discoveryToOpenApi(d, 'fx') as { paths: Record<string, Record<string, unknown>> };
    assert.deepEqual(Object.keys(o.paths['/api/items']), ['get', 'post']);
    assert.ok(o.paths['/api/files/{_}']);
    const r = discoveryToRequests(d);
    assert.ok(r.entry.requests.some((q) => q.method === 'DELETE' && q.path === '/api/items/{{id}}'));
    assert.ok(!r.entry.requests.some((q) => q.path === '/api/upload'));
  });

  it('leaves a Nuxt 2 project to the nuxt2 reader', () => {
    const dir = fs.mkdtempSync(path.join(repo, 'dist', 'nuxt2-'));
    try {
      fs.writeFileSync(path.join(dir, 'package.json'), '{"dependencies":{"nuxt":"^2.17.3"}}');
      assert.equal(ADAPTERS.find((a) => a.id === 'nuxt')?.detect(dir), undefined);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('--framework nuxt on a Nuxt 2 app lists nothing and says why', () => {
    const run = (...args: string[]) => spawnSync('node', [cli, ...args], { encoding: 'utf8' });
    const r = run('routes', path.join(repo, 'test/fixtures/detect/nuxt2'), '--framework', 'nuxt', '--json');
    assert.equal(r.status, 0, r.stderr);
    const j = JSON.parse(r.stdout) as Discovery;
    assert.equal(j.pages.length + j.apiRoutes.length, 0);
    assert.deepEqual(j.warnings, [
      'package.json:11 has nuxt 2.15.6, which is Nuxt 2: this reader reads Nuxt 3 and 4 only, so no routes are listed.',
    ]);
  });

  it('ssr: false on its own makes every page client-rendered', () => {
    const dir = fs.mkdtempSync(path.join(repo, 'dist', 'nuxt-spa-'));
    try {
      fs.writeFileSync(path.join(dir, 'package.json'), '{"dependencies":{"nuxt":"^3.15.1"}}');
      const config = 'export default defineNuxtConfig({ ssr: false });\n';
      fs.writeFileSync(path.join(dir, 'nuxt.config.ts'), config);
      fs.mkdirSync(path.join(dir, 'pages'));
      fs.writeFileSync(path.join(dir, 'pages/index.vue'), '<template><p>Home</p></template>\n');
      const t = discoverRoutes(dir);
      assert.deepEqual(
        t?.pages.map((p) => [p.route, p.rendering]),
        [['/', 'client']],
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('Nuxt 4 layout: app/, layers, merged route rules, aliases, env suffixes', () => {
  const d = get('nuxt4-app');
  const page = (route: string) => d.pages.find((p) => p.route === route);

  it('reads app/pages and the root server/ folder', () => {
    assert.equal(d.framework.version, '4.1.3');
    assert.deepEqual(d.framework.routers, ['app/pages', 'server']);
    // Nuxt 4's serverDir is <rootDir>/server: app/server is not read, and a warning says so
    assert.ok(d.warnings.includes('app/server/ is not read: Nuxt 4 uses server/ for server routes.'));
    assert.ok(!d.apiRoutes.some((r) => r.route === '/api/stray'));
    const routes = d.pages.map((p) => p.route).sort();
    assert.deepEqual(routes, [
      '/',
      '/-partials/card',
      '/beta',
      '/docs/[...slug]',
      '/docs/internal',
      '/home',
      '/start/:lang?',
    ]);
    const layers = 'layers/ holds Nuxt layers; their pages, layouts and server routes are not read.';
    assert.ok(d.warnings.includes(layers));
    assert.ok(
      d.warnings.includes(
        'nuxt.config.ts:3 extends other layers; their pages, layouts and server routes are not read.',
      ),
    );
  });

  it('route rules merge key by key, the most specific first; nested objects do not hide a rule', () => {
    assert.equal(page('/')?.rendering, 'client'); // ssr: false
    assert.equal(page('/docs/[...slug]')?.rendering, 'client'); // /docs/** prerenders, ssr stays false
    assert.equal(page('/docs/internal')?.rendering, 'ssg'); // ssr: true here, prerender from /docs/**
    assert.ok(
      d.warnings.includes(
        'nuxt.config.ts:8 a routeRules entry is not a quoted pattern with an object; its rules are not read.',
      ),
    );
    // shapes the reader does not match: one warning each, and they change no page
    const shape = 'has a pattern shape this reader does not match; its rules are not applied to any page.';
    assert.ok(d.warnings.includes(`nuxt.config.ts:9 routeRules '/:lang/**' ${shape}`));
    assert.ok(d.warnings.includes(`nuxt.config.ts:10 routeRules '/docs/**/raw' ${shape}`));
  });

  it('definePageMeta: alias pages, nested layout names, a missing layout and a redirect', () => {
    const lays = ['app/app.vue', 'app/layouts/desktop/Wide.vue'];
    assert.deepEqual(page('/')?.layouts, lays);
    assert.deepEqual(page('/home')?.layouts, lays);
    assert.ok(page('/home')?.tags.includes('alias'));
    assert.deepEqual(page('/start/:lang?')?.params, [{ name: 'lang', kind: 'optional' }]);
    assert.ok(page('/docs/internal')?.tags.includes('redirect'));
    assert.ok(page('/docs/internal')?.tags.includes('layout-unknown'));
    assert.ok(
      d.warnings.includes(
        "app/pages/docs/internal.vue:2 definePageMeta layout 'missing' has no file in app/layouts/; its layout is not listed.",
      ),
    );
    const alias = 'app/pages/beta.vue:3 definePageMeta alias is not a literal';
    assert.ok(d.warnings.some((w) => w.startsWith(alias)));
  });

  it('server routes: env suffixes, lowercase verbs only, isMethod branches, - folders, middleware', () => {
    const ops = d.apiRoutes.flatMap((r) => r.methods.map((m) => `${m.method} ${r.route}`)).sort();
    assert.deepEqual(ops, [
      'ANY /api/branch',
      'ANY /api/report.GET',
      'GET /-scratch/notes',
      'GET /api/debug',
      'GET /api/debug',
      'GET /api/ping',
    ]);
    const debug = d.apiRoutes.filter((r) => r.route === '/api/debug').map((r) => r.tags.join(','));
    assert.deepEqual(debug.sort(), ['env-dev', 'env-prod']);
    assert.ok(!d.warnings.some((w) => w.includes('defined twice')));
    assert.deepEqual(d.apiRoutes.find((r) => r.route === '/api/branch')?.tags, ['method-branches']);
    assert.deepEqual(
      d.middleware.map((m) => m.file),
      ['server/middleware/auth.ts'],
    );
  });
});

describe('Nuxt with srcDir, pages: false and a non-literal ssr', () => {
  const d = get('nuxt-src-dir');

  it('app.vue is the only page; rendering is unknown and said so', () => {
    assert.deepEqual(d.framework.routers, ['src/server']);
    assert.deepEqual(
      d.pages.map((p) => [p.route, p.file, p.rendering, p.tags.join(',')]),
      [['/', 'src/app.vue', 'unknown', 'app-vue-only']],
    );
    assert.deepEqual(
      d.apiRoutes.map((r) => r.route),
      ['/api/hello'],
    );
    for (const w of [
      'nuxt.config.ts:4 ssr is not a literal; pages are listed with rendering unknown.',
      'nuxt.config.ts sets pages: false: the app has no file-based pages.',
      'src/app.vue renders every URL without file-based pages; it is listed as /.',
    ])
      assert.ok(d.warnings.includes(w), w);
  });
});
