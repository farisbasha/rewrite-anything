import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';

import { initAuto } from '../../src/agents/auto.js';
import { loadConfig, parseConfig } from '../../src/core/config.js';
import { detectStacks } from '../../src/core/detect/engine.js';
import { buildPlan, packSources, reachableFrameworks, renderPlan } from '../../src/core/detect/plan.js';
import { schemaFacts } from '../../src/core/detect/tables.js';
import type { Stack } from '../../src/core/detect/types.js';
import { LEGACY_NAME_RE } from '../../src/core/legacy-names.js';
import { loadPackIndex } from '../../src/core/packs/catalog.js';
import { parseApiConfig } from '../../src/modes/api/config.js';
import { start, stop, waitReady } from '../../src/modes/api/replay/lifecycle.js';

const repo = path.resolve(import.meta.dirname, '../../..');
const fx = (name: string) => path.join(repo, 'test/fixtures/detect', name);
const cli = path.join(repo, 'dist/src/cli.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-auto-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
const copy = (name: string) => {
  const d = fs.mkdtempSync(path.join(tmp, `${name}-`));
  fs.cpSync(fx(name), d, { recursive: true });
  return d;
};
const readJson = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));

describe('plan', () => {
  it('every pack in packs/ is reachable from some detector', () => {
    const reachable = reachableFrameworks();
    for (const p of loadPackIndex())
      assert.ok(
        reachable.has(p.from.framework),
        `pack ${p.id} starts from "${p.from.framework}", which no detector reaches`,
      );
  });

  it('only a React app built with react-scripts is offered the cra pack', () => {
    const fake = (frameworkId: string, features: string[]) => ({ frameworkId, features }) as unknown as Stack;
    assert.ok(packSources(fake('react-web', ['create-react-app'])).includes('cra'));
    assert.ok(!packSources(fake('react-web', ['vite'])).includes('cra'));
  });

  it('a React app with class components is offered the packs that start from react-class', () => {
    const app = copy('react-cra');
    fs.mkdirSync(path.join(app, 'src/components'));
    fs.writeFileSync(
      path.join(app, 'src/components/App.js'),
      "import React from 'react';\n\nclass App extends React.Component {\n  render() {\n    return <h1>app</h1>;\n  }\n}\n",
    );
    const [withClasses] = detectStacks(app).stacks;
    assert.ok(withClasses.features.includes('class-components'));
    assert.ok(withClasses.evidence.some((e) => e.file === 'src/components/App.js'));
    assert.ok(packSources(withClasses).includes('react-class'));
    const [withoutClasses] = detectStacks(fx('react-cra')).stacks;
    assert.ok(!withoutClasses.features.includes('class-components'));
    assert.ok(!packSources(withoutClasses).includes('react-class'));
  });

  it('a React app with styled-components is offered the packs that start from styled-components', () => {
    const app = copy('react-cra');
    const pkgFile = path.join(app, 'package.json');
    const pkg = readJson(pkgFile);
    pkg.dependencies['styled-components'] = '5.3.5';
    fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
    const [styled] = detectStacks(app).stacks;
    assert.ok(styled.features.includes('styled-components'));
    assert.ok(packSources(styled).includes('styled-components'));
    const [plain] = detectStacks(fx('react-cra')).stacks;
    assert.ok(!plain.features.includes('styled-components'));
    assert.ok(!packSources(plain).includes('styled-components'));
  });

  it('a React app with Redux is offered the packs that start from redux', () => {
    for (const dep of ['redux', '@reduxjs/toolkit', 'react-redux']) {
      const app = copy('react-cra');
      const pkgFile = path.join(app, 'package.json');
      const pkg = readJson(pkgFile);
      pkg.dependencies[dep] = '1.0.0';
      fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
      const [withRedux] = detectStacks(app).stacks;
      assert.ok(withRedux.features.includes('redux'), dep);
      assert.ok(packSources(withRedux).includes('redux'), dep);
    }
    const [plain] = detectStacks(fx('react-cra')).stacks;
    assert.ok(!plain.features.includes('redux'));
    assert.ok(!packSources(plain).includes('redux'));
  });

  it('an Express 4 app is offered the packs that start from express4, an Express 5 app is not', () => {
    for (const [range, four] of [
      ['^4.17.1', true],
      ['~4.18.2', true],
      ['4.21.0', true],
      ['^5.1.0', false],
      ['latest', false],
    ] as const) {
      const app = copy('express');
      const pkgFile = path.join(app, 'package.json');
      const pkg = readJson(pkgFile);
      pkg.dependencies.express = range;
      fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
      const [s] = detectStacks(app).stacks;
      assert.equal(s.frameworkId, 'express', range);
      assert.equal(s.features.includes('express4'), four, range);
      assert.equal(packSources(s).includes('express4'), four, range);
      assert.ok(packSources(s).includes('express'), range);
    }
  });

  it('a Node server with Mongoose is offered the packs that start from mongoose', () => {
    const app = copy('fastify');
    const pkgFile = path.join(app, 'package.json');
    const pkg = readJson(pkgFile);
    pkg.dependencies = { ...pkg.dependencies, mongoose: '4.4.10' };
    fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
    const [withMongoose] = detectStacks(app).stacks;
    assert.ok(withMongoose.features.includes('mongoose'));
    assert.ok(packSources(withMongoose).includes('mongoose'));
    // the Express fixture already depends on mongoose
    assert.ok(detectStacks(fx('express')).stacks[0].features.includes('mongoose'));
    const [plain] = detectStacks(fx('fastify')).stacks;
    assert.ok(!plain.features.includes('mongoose'));
    assert.ok(!packSources(plain).includes('mongoose'));
  });

  it('a Node server with Sequelize is offered the packs that start from sequelize', () => {
    const app = copy('express');
    const pkgFile = path.join(app, 'package.json');
    const pkg = readJson(pkgFile);
    pkg.dependencies = { ...pkg.dependencies, sequelize: '^6.37.8', pg: '^8.20.0' };
    fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
    const [withSequelize] = detectStacks(app).stacks;
    assert.ok(withSequelize.features.includes('sequelize'));
    assert.ok(packSources(withSequelize).includes('sequelize'));
    const [plain] = detectStacks(fx('express')).stacks;
    assert.ok(!plain.features.includes('sequelize'));
    assert.ok(!packSources(plain).includes('sequelize'));
  });

  it('an Express app on Prisma ORM 7 is offered the packs that start from prisma7, Prisma 6 and 8 are not', () => {
    for (const [client, cli, seven] of [
      ['7.0.0', '7.0.0', true],
      ['^7.10.1', undefined, true],
      [undefined, '~7.2.0', true],
      ['6.19.3', '6.19.3', false],
      [undefined, '^8.0.1', false],
      ['latest', undefined, false],
    ] as const) {
      const app = copy('express');
      const pkgFile = path.join(app, 'package.json');
      const pkg = readJson(pkgFile);
      if (client) pkg.dependencies['@prisma/client'] = client;
      if (cli) pkg.devDependencies = { ...(pkg.devDependencies ?? {}), prisma: cli };
      fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
      const [s] = detectStacks(app).stacks;
      const what = `${client} ${cli}`;
      assert.equal(s.frameworkId, 'express', what);
      assert.equal(s.features.includes('prisma7'), seven, what);
      assert.equal(packSources(s).includes('prisma7'), seven, what);
    }
  });

  it('a NestJS app or a Node server with TypeORM is offered the packs that start from typeorm', () => {
    const withDeps = (name: string, typeorm: boolean) => {
      const app = copy(name);
      const pkgFile = path.join(app, 'package.json');
      const pkg = readJson(pkgFile);
      const { typeorm: _drop, ...rest } = pkg.dependencies ?? {};
      pkg.dependencies = typeorm ? { ...rest, typeorm: '0.3.28', pg: '^8.20.0' } : rest;
      fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
      return detectStacks(app).stacks[0];
    };
    for (const name of ['nestjs', 'express']) {
      const yes = withDeps(name, true);
      assert.ok(yes.features.includes('typeorm'), name);
      assert.ok(packSources(yes).includes('typeorm'), name);
      const no = withDeps(name, false);
      assert.ok(!no.features.includes('typeorm'), name);
      assert.ok(!packSources(no).includes('typeorm'), name);
    }
  });

  it('the text plan of an Express app on Prisma 7 shows the Prisma 8 upgrade first and says when targets are cut', () => {
    const app = copy('express');
    const pkgFile = path.join(app, 'package.json');
    const pkg = readJson(pkgFile);
    pkg.dependencies['@prisma/client'] = '7.0.0';
    pkg.dependencies.express = '5.1.0';
    delete pkg.dependencies.mongoose;
    fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
    const plan = buildPlan(detectStacks(app));
    const s = plan.stacks[0];
    assert.equal(s.targets[0].pack?.id, 'prisma7-to-prisma8');
    const text = renderPlan(plan);
    assert.match(text, /pack prisma7-to-prisma8/);
    if (s.targets.length > 6)
      assert.match(text, new RegExp(`\\+${s.targets.length - 6} more: rwa detect --json`));
    else assert.doesNotMatch(text, / more: rwa detect --json/);
  });

  it('a Fastify 4 app is offered the packs that start from fastify4, a Koa 2 app those from koa2', () => {
    for (const [fixture, dep, feature, range, on] of [
      ['fastify', 'fastify', 'fastify4', '^4.13.0', true],
      ['fastify', 'fastify', 'fastify4', '~4.28.1', true],
      ['fastify', 'fastify', 'fastify4', '4.12.0', true],
      ['fastify', 'fastify', 'fastify4', '^5.1.0', false],
      ['fastify', 'fastify', 'fastify4', 'latest', false],
      ['fastify', 'fastify', 'fastify4', '>=4 <5', true],
      ['fastify', 'fastify', 'fastify4', 'workspace:*', false],
      ['koa', 'koa', 'koa2', '^2.13.4', true],
      ['koa', 'koa', 'koa2', '~2.15.3', true],
      ['koa', 'koa', 'koa2', '2.16.1', true],
      ['koa', 'koa', 'koa2', '^3.0.0', false],
      ['koa', 'koa', 'koa2', 'latest', false],
      ['koa', 'koa', 'koa2', '>=2 <3', true],
      ['koa', 'koa', 'koa2', 'workspace:*', false],
    ] as const) {
      const app = copy(fixture);
      const pkgFile = path.join(app, 'package.json');
      const pkg = readJson(pkgFile);
      pkg.dependencies[dep] = range;
      fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
      const [s] = detectStacks(app).stacks;
      assert.equal(s.frameworkId, fixture, range);
      assert.equal(s.features.includes(feature), on, range);
      assert.equal(packSources(s).includes(feature), on, range);
      assert.ok(packSources(s).includes(fixture), range);
    }
  });

  it('a Fastify 4 app with no pack from fastify4 in the index is offered no fastify4 target', () => {
    const app = copy('fastify');
    const pkgFile = path.join(app, 'package.json');
    const pkg = readJson(pkgFile);
    pkg.dependencies.fastify = '^4.13.0';
    fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2));
    const report = detectStacks(app);
    assert.ok(report.stacks[0].features.includes('fastify4'));
    const [s] = buildPlan(report, { packs: [] }).stacks;
    assert.ok(!s.targets.some((t) => t.pack?.id.startsWith('fastify4-to-')));
    assert.ok(!s.targets.some((t) => t.to === 'fastify4'));
  });

  it('a Next.js app with API routes gets app, web and api targets with packs and exact commands', () => {
    const plan = buildPlan(detectStacks(fx('nextjs')));
    const s = plan.stacks[0];
    const byPack = Object.fromEntries(s.targets.filter((t) => t.pack).map((t) => [t.pack?.id, t.mode]));
    assert.equal(byPack['nextjs-to-expo'], 'web');
    assert.equal(byPack['nextjs-api-to-express'], 'api');
    assert.equal(byPack['nextjs-api-to-hono'], 'api');
    assert.match(s.next[0], /^rwa init --auto --to /);
  });

  it('a web application is proved in the browser whatever its target is called', () => {
    const plan = buildPlan(detectStacks(fx('gatsby')));
    const byPack = Object.fromEntries(
      plan.stacks[0].targets.filter((t) => t.pack).map((t) => [t.pack?.id, t.mode]),
    );
    assert.equal(byPack['gatsby-to-astro'], 'web');
    assert.equal(byPack['gatsby-to-nextjs'], 'web');
    const cra = buildPlan(detectStacks(fx('react-cra'))).stacks[0];
    assert.equal(cra.targets.find((t) => t.pack?.id === 'cra-to-vite')?.mode, 'web');
  });

  it('a bare React Native app is offered Expo first, an Expo app is not', () => {
    const bare = buildPlan(detectStacks(fx('react-native'))).stacks[0];
    assert.equal(bare.targets[0].to, 'expo');
    assert.equal(bare.targets[0].pack?.id, 'react-native-to-expo');
    assert.equal(bare.next[0], 'rwa init --auto --to expo');
    const expo = buildPlan(detectStacks(fx('expo'))).stacks[0];
    assert.notEqual(expo.targets[0].to, 'expo');
  });

  it('libraries get no target; --to filters; an unknown --to is a note', () => {
    assert.deepEqual(buildPlan(detectStacks(fx('react-library'))).stacks[0].targets, []);
    const p = buildPlan(detectStacks(fx('flask')), { to: 'fastapi' }).stacks[0];
    assert.equal(p.next[0], 'rwa init --auto --to fastapi');
    assert.equal(p.targets.find((t) => t.to === 'fastapi')?.pack?.id, 'flask-to-fastapi');
    const q = buildPlan(detectStacks(fx('flask')), { to: 'swiftui' }).stacks[0];
    assert.match(q.notes.join(' '), /--to swiftui is not a target/);
  });

  it('a scanned folder other than the current one starts the commands with cd', () => {
    const p = buildPlan(detectStacks(fx('flask')), { to: 'fastapi', root: 'path/to/my repo' }).stacks[0];
    assert.deepEqual(p.next.slice(0, 2), ["cd 'path/to/my repo'", 'rwa init --auto --to fastapi']);
    const r = spawnSync(process.execPath, [cli, 'detect', path.relative(repo, fx('flask')), '--json'], {
      cwd: repo,
      encoding: 'utf8',
    });
    assert.equal(JSON.parse(r.stdout).plan.stacks[0].next[0], `cd ${path.relative(repo, fx('flask'))}`);
  });

  it('monorepo: one plan per app, commands carry the folder', () => {
    const plan = buildPlan(detectStacks(fx('monorepo-turbo')));
    assert.equal(
      plan.stacks.find((s) => s.dir === 'apps/mobile')?.next[0],
      'rwa init --auto apps/mobile --to swiftui',
    );
    assert.match(plan.next[0], /3 projects can be rewritten/);
  });
});

describe('schema facts (tables, seeds)', () => {
  it('reads tables from migrations, Prisma, Rails and Django models', () => {
    const d = copy('laravel');
    fs.mkdirSync(path.join(d, 'database/migrations'), { recursive: true });
    fs.mkdirSync(path.join(d, 'database/seeders'), { recursive: true });
    fs.writeFileSync(path.join(d, 'database/migrations/x.php'), "Schema::create('posts', fn () => 1);\n");
    fs.writeFileSync(path.join(d, 'database/seeders/DatabaseSeeder.php'), '<?php\n');
    const s = detectStacks(d).stacks[0];
    assert.deepEqual(schemaFacts(d, s).tables, ['posts']);
    assert.equal(schemaFacts(d, s).seed, 'php artisan db:seed --force');
    const n = copy('nextjs');
    fs.appendFileSync(
      path.join(n, 'prisma/schema.prisma'),
      'model User {\n  id Int @id\n}\nmodel Post {\n  id Int @id\n  @@map("posts")\n}\n',
    );
    assert.deepEqual(schemaFacts(n, detectStacks(n).stacks[0]).tables, ['User', 'posts']);
    const dj = copy('django');
    fs.writeFileSync(path.join(dj, 'mysite/models.py'), 'class Article(models.Model):\n    pass\n');
    assert.deepEqual(schemaFacts(dj, detectStacks(dj).stacks[0]).tables, ['mysite_article']);
  });
});

describe('rwa init --auto', () => {
  it('api mode: a config that loads, a database skeleton from env names only, the matched pack, AGENTS.md', () => {
    const d = copy('laravel');
    fs.mkdirSync(path.join(d, 'database/migrations'), { recursive: true });
    fs.writeFileSync(path.join(d, 'database/migrations/x.php'), "Schema::create('users', fn () => 1);\n");
    fs.writeFileSync(path.join(d, '.env'), 'DB_PASSWORD=hunter2-secret\n');
    const r = initAuto({ root: d });
    assert.equal(r.mode, 'api');
    assert.equal(r.target?.pack?.id, 'laravel-to-express');
    const raw = readJson(path.join(d, 'rewrite-anything.config.json'));
    const cfg = parseApiConfig(raw.api, d, {});
    assert.equal(cfg.old.baseUrl, 'http://127.0.0.1:8000');
    assert.equal(cfg.new.baseUrl, 'http://127.0.0.1:8001');
    assert.equal(cfg.old.reset, 'php artisan migrate:fresh --seed');
    assert.ok(
      r.hints.some((h) => /ERASES the database/.test(h)),
      'the reset warning is shown',
    );
    const plan = spawnSync(
      process.execPath,
      [cli, 'prove', 'api', '--plan', '--config', 'rewrite-anything.config.json'],
      {
        cwd: d,
        encoding: 'utf8',
      },
    );
    assert.equal(plan.status, 0, `rwa prove api --plan on the generated config: ${plan.stderr}`);
    assert.deepEqual(Object.keys(cfg.db?.logical ?? {}), ['users']);
    assert.equal(cfg.db?.old.connection.kind, 'mysql');
    const text = fs.readFileSync(path.join(d, 'rewrite-anything.config.json'), 'utf8');
    assert.doesNotMatch(text, /hunter2/);
    assert.match(text, /\$\{RWA_OLD_MYSQL_ARGS:-\}/);
    assert.deepEqual(r.agents, ['codex']);
    assert.ok(fs.existsSync(path.join(d, 'AGENTS.md')));
    const names = fs.readdirSync(d, { recursive: true }) as string[];
    assert.ok(!names.some((f) => LEGACY_NAME_RE.test(f)), 'the old name is never written');
    assert.doesNotMatch(fs.readFileSync(path.join(d, 'AGENTS.md'), 'utf8'), LEGACY_NAME_RE);
  });

  it('is idempotent, keeps a config the user edited, replaces it with --force; --dry-run writes nothing', () => {
    const d = copy('flask');
    const dry = initAuto({ root: d, dryRun: true });
    assert.equal(dry.actions[0].kind, 'created');
    assert.ok(!fs.existsSync(path.join(d, 'rewrite-anything.config.json')));
    initAuto({ root: d, to: 'fastapi' });
    const f = path.join(d, 'rewrite-anything.config.json');
    const first = fs.readFileSync(f, 'utf8');
    assert.equal(initAuto({ root: d, to: 'fastapi' }).actions[0].kind, 'unchanged');
    const j = JSON.parse(first);
    j.api.old.baseUrl = 'http://127.0.0.1:9999';
    fs.writeFileSync(f, JSON.stringify(j, null, 2));
    const kept = initAuto({ root: d, to: 'fastapi' });
    assert.equal(kept.actions[0].kind, 'skipped');
    assert.match(fs.readFileSync(f, 'utf8'), /9999/);
    assert.equal(initAuto({ root: d, to: 'fastapi', force: true }).actions[0].kind, 'updated');
    assert.equal(fs.readFileSync(f, 'utf8'), first);
  });

  it('app mode (Expo): a config that loads with screens from the router; uses the existing agent files', () => {
    const d = copy('expo');
    fs.writeFileSync(path.join(d, 'CLAUDE.md'), '# mine\n');
    const r = initAuto({ root: d, to: 'swiftui' });
    assert.equal(r.mode, 'app');
    assert.deepEqual(r.agents, ['claude']);
    const raw = readJson(path.join(d, 'rewrite-anything.config.json'));
    const cfg = parseConfig(raw, d);
    assert.ok(cfg.screens.length >= 2);
    assert.equal(cfg.outDir, path.join(d, '.rewrite-anything'));
    assert.equal(loadConfig(path.join(d, 'rewrite-anything.config.json')).title, raw.title);
    assert.match(fs.readFileSync(path.join(d, 'CLAUDE.md'), 'utf8'), /^# mine/);
  });

  it('web mode (Vue): a flow file and a config; a monorepo stack is chosen by folder', () => {
    const d = copy('vue');
    const r = initAuto({ root: d, to: 'react' });
    assert.equal(r.mode, 'web');
    assert.deepEqual(readJson(path.join(d, 'rewrite-anything.flow.json')).states, [{ name: 'home' }]);
    const m = copy('monorepo-compose');
    const rm = initAuto({ root: m, stack: 'api', to: 'express' });
    assert.equal(rm.stack?.dir, 'api');
    const cfg = readJson(path.join(m, 'rewrite-anything.config.json')).api;
    assert.match(cfg.old.start, /\(cd api && uvicorn main:app --port 8000\) < \/dev\/null/);
    assert.throws(() => initAuto({ root: m, stack: 'nope' }), /no project in nope/);
    assert.throws(() => initAuto({ root: m, stack: 'api', to: 'swiftui' }), /not a target/);
  });

  it('the generated start command returns, the server answers, stop ends it (real process)', {
    timeout: 60_000,
  }, async () => {
    const d = fs.mkdtempSync(path.join(tmp, 'live-'));
    const port = await new Promise<number>((res) => {
      const s = net.createServer().listen(0, '127.0.0.1', () => {
        const p = (s.address() as net.AddressInfo).port;
        s.close(() => res(p));
      });
    });
    fs.writeFileSync(
      path.join(d, 'package.json'),
      JSON.stringify({ name: 'live', dependencies: { express: '*' }, scripts: { start: 'node server.js' } }),
    );
    // Detected as Express from package.json; the server itself needs no install.
    fs.writeFileSync(
      path.join(d, 'server.js'),
      `require('node:http').createServer((q, r) => r.end('ok')).listen(process.env.PORT || ${port});\n`,
    );
    const r = initAuto({ root: d, to: 'fastify' });
    assert.equal(r.stack?.framework, 'Express');
    const cfg = parseApiConfig(readJson(path.join(d, 'rewrite-anything.config.json')).api, d, {});
    assert.equal(cfg.old.baseUrl, `http://127.0.0.1:${port}`);
    cfg.old.ready = { path: '/', timeoutMs: 20_000 };
    try {
      await start(cfg, 'old');
      await waitReady(cfg.old, 'OLD');
    } finally {
      await stop(cfg, 'old');
    }
    const answers = () =>
      new Promise<boolean>((res) => {
        const c = net.connect(port, '127.0.0.1');
        c.on('connect', () => {
          c.destroy();
          res(true);
        });
        c.on('error', () => res(false));
      });
    assert.equal(await answers(), false, 'the server still runs after stop returned');
  });

  it('Next.js API routes become an OpenAPI corpus that rwa prove api --plan replays', () => {
    const d = copy('nextjs');
    const r = initAuto({ root: d, to: 'express' });
    assert.equal(r.mode, 'api');
    const raw = readJson(path.join(d, 'rewrite-anything.config.json'));
    assert.deepEqual(raw.api.corpus, [
      { kind: 'openapi', path: '.rewrite-anything/openapi.from-routes.json' },
    ]);
    const plan = spawnSync(
      process.execPath,
      [cli, 'prove', 'api', '--plan', '--json', '--config', 'rewrite-anything.config.json'],
      { cwd: d, encoding: 'utf8' },
    );
    assert.equal(plan.status, 0, plan.stderr);
    assert.equal(JSON.parse(plan.stdout).requests, 1, 'the one Next.js API route is the corpus');
  });

  it('web flows load through the real web flow reader (routes read from the router)', async () => {
    const { loadFlow } = await import('../../src/modes/app/drivers/web/flow.js');
    const d = copy('nextjs');
    fs.mkdirSync(path.join(d, 'app/about'), { recursive: true });
    fs.writeFileSync(path.join(d, 'app/about/page.tsx'), 'export default function A() { return null; }\n');
    const r = initAuto({ root: d, to: 'react' });
    assert.equal(r.mode, 'web');
    const flow = loadFlow(path.join(d, 'rewrite-anything.flow.json'));
    assert.deepEqual(
      flow.states.map((s) => s.name),
      ['home', 'about'],
    );
    const v = copy('vue');
    initAuto({ root: v, to: 'react' });
    assert.equal(loadFlow(path.join(v, 'rewrite-anything.flow.json')).states.length, 1);
  });

  it('monorepo: an api part and an app part share one config; a second api stack is refused', () => {
    const d = copy('monorepo-turbo');
    initAuto({ root: d, stack: 'apps/api', to: 'express' });
    const r = initAuto({ root: d, stack: 'apps/mobile', to: 'swiftui' });
    assert.equal(r.actions[0].kind, 'updated');
    const raw = readJson(path.join(d, 'rewrite-anything.config.json'));
    assert.deepEqual(
      raw._generated.parts.map((x: { stack: string; mode: string }) => `${x.stack}:${x.mode}`),
      ['apps/api:api', 'apps/mobile:app'],
    );
    assert.equal(parseApiConfig(raw.api, d, {}).old.name, 'nestjs');
    assert.ok(parseConfig(raw, d).screens.length >= 1);
    assert.equal(initAuto({ root: d, stack: 'apps/api', to: 'express' }).actions[0].kind, 'unchanged');
    fs.mkdirSync(path.join(d, 'apps/worker'));
    fs.writeFileSync(
      path.join(d, 'apps/worker/package.json'),
      JSON.stringify({ dependencies: { fastify: '5.0.0' } }),
    );
    const clash = initAuto({ root: d, stack: 'apps/worker', to: 'express' });
    assert.equal(clash.actions[0].kind, 'skipped');
    assert.match(clash.actions[0].note ?? '', /already set up for apps\/api/);
  });

  it('CLI: --json, and exit 1 with only agent files when nothing is found', () => {
    const d = copy('empty');
    const r = spawnSync(process.execPath, [cli, 'init', '--auto', '--dir', d, '--json'], {
      encoding: 'utf8',
    });
    assert.equal(r.status, 1);
    const j = JSON.parse(r.stdout);
    assert.equal(j.stack, undefined);
    assert.ok(fs.existsSync(path.join(d, 'AGENTS.md')));
    assert.ok(!fs.existsSync(path.join(d, 'rewrite-anything.config.json')));
  });
});
