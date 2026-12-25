import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import { validateArtifact } from '../../src/core/harness/artifacts.js';
import { gapLines, pathShape, planGaps, unlisted } from '../../src/core/harness/gaps.js';
import { appendEvent, readJournal } from '../../src/core/harness/journal.js';
import { approvePlan } from '../../src/core/harness/loop.js';
import { nextStep, renderNext } from '../../src/core/harness/next.js';
import { loadContext } from '../../src/core/harness/state.js';
import { makeProject } from './project.js';

// Gaps of the plan shown at approval (gate G7): what the plan does not map yet, derived from the files on disk.
const repo = path.resolve(import.meta.dirname, '../../..');
const fx = (name: string) => path.join(repo, 'test/fixtures/frameworks', name);
const cli = path.join(repo, 'dist/src/cli.js');

/** The API test project plus a React web app in web/ (a copy of a framework fixture) listed in discovery.json. */
function withWebApp(fixture: string, surface: { name: string; route: string }[], extra: object = {}) {
  const p = makeProject();
  fs.cpSync(fx(fixture), path.join(p.root, 'web'), { recursive: true });
  const f = path.join(p.root, '.rewrite-anything/discovery.json');
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  d.stacks.push({ dir: 'web', frameworkId: 'react-web', surface: { screens: surface } });
  Object.assign(d, extra);
  fs.writeFileSync(f, JSON.stringify(d));
  return p;
}

/** Journal up to plan approval: discovery accepted, G2 and G3, the plan validated. */
function toApproval(root: string, approvals: 'human' | 'auto' = 'human') {
  const ctx = loadContext(root);
  appendEvent(root, 'migration-started', { approvals });
  appendEvent(root, 'artifact-accepted', { artifact: 'discovery', digest: ctx.digests.discovery });
  appendEvent(root, 'gate-passed', { gate: 'G2' });
  appendEvent(root, 'gate-passed', { gate: 'G3', original: ctx.now.original });
  appendEvent(root, 'artifact-accepted', { artifact: 'plan', digest: ctx.digests.plan });
}

describe('route shapes', () => {
  it('hash router, origin, query, every parameter syntax and a trailing slash give one shape', () => {
    assert.equal(pathShape('/#/article/{slug}'), '/article/{}');
    assert.equal(pathShape('https://example.test/article/:slug/?x=1'), '/article/{}');
    assert.equal(pathShape('/blog/[...slug]'), '/blog/{}');
    assert.equal(pathShape('/posts/$postId'), '/posts/{}');
    assert.equal(pathShape('*'), '/{}');
    assert.equal(pathShape('/#/'), '/');
  });
  it('a route under a basename counts as listed, the root too when the basename is listed', () => {
    assert.deepEqual(
      unlisted(['/', '/about', '/teams/:id'], ['/app', '/app/about', '/app/teams/{teamId}']),
      [],
    );
    assert.deepEqual(unlisted(['/', '/about', '/settings'], ['/#/', '/#/about']), ['/settings']);
  });
  it('a parameter inside a segment and an optional segment are no gap (SvelteKit, Nuxt)', () => {
    assert.equal(pathShape('/user-[group]-[id]'), '/user-{}-{}');
    assert.equal(pathShape('/user-:group-:id'), '/user-{}-{}');
    assert.equal(pathShape('/u/user-{id}.json'), '/u/user-{}.json');
    // a `:word` after a letter or digit is literal text (Google-style custom methods), so these stay apart
    assert.equal(pathShape('/v1/items:batchGet'), '/v1/items:batchGet');
    const custom = unlisted(['/v1/items:batchGet', '/v1/items:batchDelete'], ['/v1/items:batchGet']);
    assert.deepEqual(custom, ['/v1/items:batchDelete']);
    assert.deepEqual(unlisted(['/[[lang]]/contact', '/user-[id]'], ['/contact', '/user-{id}']), []);
    assert.deepEqual(unlisted(['/[[lang]]/contact', '/docs/[[...slug]]'], ['/{lang}/contact', '/docs']), []);
    assert.deepEqual(unlisted(['/[[lang]]/contact', '/about'], ['/contact']), ['/about']);
  });
  it('a listed route that only ends with a found one does not hide it', () => {
    assert.deepEqual(unlisted(['/', '/about'], ['/', '/team/about', '/contact']), ['/about']);
    assert.deepEqual(unlisted(['/projects', '/projects/:id', '/'], ['/projects', '/projects/{id}']), ['/']);
  });
});

describe('plan gaps', () => {
  it('React Router flatRoutes(): the reader warning is a gap', () => {
    const p = withWebApp('react-router-7-flat-routes', []);
    try {
      const lines = gapLines(planGaps(p.root, loadContext(p.root).plan));
      assert.deepEqual(lines, [
        'rwa routes (web): React Router flatRoutes() detected. File-based routes were not expanded.',
      ]);
    } finally {
      p.done();
    }
  });

  it('routes rwa routes finds but discovery.json does not list are gaps; listed ones are not', () => {
    const p = withWebApp('react-router-7', [
      { name: 'home', route: '/' },
      { name: 'about', route: '/about' },
      { name: 'projects', route: '/projects' },
      { name: 'project', route: '/projects/{id}' },
    ]);
    try {
      const lines = gapLines(planGaps(p.root, loadContext(p.root).plan));
      assert.deepEqual(lines, [
        'not mapped (web): /dashboard: found by rwa routes, not listed in discovery.json',
        'not mapped (web): /dashboard/settings: found by rwa routes, not listed in discovery.json',
        'not mapped (web): /teams/{}: found by rwa routes, not listed in discovery.json',
      ]);
    } finally {
      p.done();
    }
  });

  it('a source file the reader cannot read is a gap', () => {
    const p = withWebApp('react-router-7-flat-routes', []);
    try {
      fs.writeFileSync(path.join(p.root, 'web/app/huge.ts'), `export const x = '${'x'.repeat(410_000)}';\n`);
      const lines = gapLines(planGaps(p.root, loadContext(p.root).plan));
      assert.ok(
        lines.some(
          (l) => l.startsWith('rwa routes (web): Could not read 1 file') && l.includes('app/huge.ts'),
        ),
        lines.join('\n'),
      );
    } finally {
      p.done();
    }
  });

  it('detector notes, open questions and out-of-scope entries are gaps', () => {
    const p = makeProject();
    try {
      p.write(
        '.rewrite-anything/detect.json',
        JSON.stringify({
          notes: ['stopped after 1500 folders: point rwa detect at a sub-folder for the rest'],
        }),
      );
      const f = path.join(p.root, '.rewrite-anything/discovery.json');
      const d = JSON.parse(fs.readFileSync(f, 'utf8'));
      d.unknowns = [{ question: 'Where does the admin area get its users?', blocks: 'prove' }];
      fs.writeFileSync(f, JSON.stringify(d));
      const pf = path.join(p.root, '.rewrite-anything/plan.json');
      const plan = JSON.parse(fs.readFileSync(pf, 'utf8'));
      plan.out_of_scope = [{ what: 'CSV export', reason: 'streams a file the judge cannot compare yet' }];
      fs.writeFileSync(pf, JSON.stringify(plan));
      assert.deepEqual(gapLines(planGaps(p.root, loadContext(p.root).plan)), [
        'rwa detect: stopped after 1500 folders: point rwa detect at a sub-folder for the rest',
        'open question: Where does the admin area get its users?: not answered in discovery.json (blocks prove)',
        'out of scope: CSV export: streams a file the judge cannot compare yet',
      ]);
    } finally {
      p.done();
    }
  });
});

describe('plan approval shows the gaps', () => {
  it('rwa next lists them under NOT MAPPED YET and says approving accepts them (flatRoutes fixture)', () => {
    const p = withWebApp('react-router-7-flat-routes', []);
    try {
      toApproval(p.root);
      const n = nextStep(loadContext(p.root));
      assert.equal(n.phase, 'plan');
      assert.deepEqual(n.not_mapped, [
        'rwa routes (web): React Router flatRoutes() detected. File-based routes were not expanded.',
      ]);
      assert.match(
        n.action,
        /^Stop and ask the user to review \.rewrite-anything\/plan\.json and run rwa approve plan/,
      );
      assert.match(n.action, /approving the plan accepts them/);
      assert.deepEqual(
        validateArtifact(n, { root: p.root, file: p.root }).issues,
        [],
        'next@0 with not_mapped',
      );
      const text = renderNext(n);
      assert.match(
        text,
        /NOT MAPPED YET \(approving the plan accepts these; fix them first or accept them\)\n {2}- rwa routes \(web\): React Router flatRoutes\(\) detected/,
      );
    } finally {
      p.done();
    }
  });

  it('no gaps: the section says nothing was found, the action is unchanged', () => {
    const p = makeProject();
    try {
      toApproval(p.root);
      const n = nextStep(loadContext(p.root));
      assert.deepEqual(n.not_mapped, []);
      assert.equal(
        n.action,
        'Stop and ask the user to review .rewrite-anything/plan.json and run rwa approve plan in their terminal. Do not run it yourself.',
      );
      assert.match(renderNext(n), /NOT MAPPED YET .*\n {2}nothing: /);
    } finally {
      p.done();
    }
  });

  it('other steps carry no not_mapped field', () => {
    const p = makeProject();
    try {
      appendEvent(p.root, 'migration-started', { approvals: 'human' });
      const n = nextStep(loadContext(p.root));
      assert.equal(n.phase, 'discover');
      assert.equal(n.not_mapped, undefined);
      assert.doesNotMatch(renderNext(n), /NOT MAPPED YET/);
    } finally {
      p.done();
    }
  });

  it('the approval records the gaps it accepted in the journal', () => {
    const p = withWebApp('react-router-7-flat-routes', []);
    try {
      toApproval(p.root);
      const r = approvePlan(p.root, { by: 'alex', interactive: true });
      assert.equal(r.not_mapped.length, 1);
      const ev = readJournal(p.root).events.find((e) => e.type === 'plan-approved');
      assert.deepEqual(ev?.data.not_mapped, r.not_mapped);
    } finally {
      p.done();
    }
  });

  it('rwa approve plan and rwa validate print the gaps (CLI, approvals auto)', () => {
    const p = withWebApp('react-router-7-flat-routes', []);
    try {
      const run = (...args: string[]) =>
        spawnSync(process.execPath, [cli, ...args], {
          cwd: p.root,
          encoding: 'utf8',
          env: { ...process.env, RWA_ACTOR: 'walker' },
        });
      toApproval(p.root, 'auto');
      const v = run('validate', '.rewrite-anything/plan.json');
      assert.equal(v.status, 0, v.stdout + v.stderr);
      assert.match(
        v.stdout,
        /NOT MAPPED YET \(approving the plan accepts these\)\n {2}- rwa routes \(web\): React Router flatRoutes/,
      );
      const a = run('approve', 'plan');
      assert.equal(a.status, 0, a.stdout + a.stderr);
      assert.match(
        a.stdout,
        /Not mapped yet \(1\), accepted with this approval:\n {2}- rwa routes \(web\): React Router flatRoutes/,
      );
      assert.match(a.stdout, /not approved by a person/);
    } finally {
      p.done();
    }
  });
});

describe('reader: files it did not read', () => {
  it('the file limit and unreadable files give one warning each', async () => {
    const { listFiles, unreadWarning } = await import('../../src/core/frameworks/util.js');
    const skipped: string[] = [];
    const rels = listFiles(fx('react-router-7'), ['.tsx', '.ts'], 2, skipped);
    assert.equal(rels.length, 2);
    assert.equal(unreadWarning(skipped), 'Stopped after 2 source files: the rest were not read.');
    assert.equal(
      unreadWarning(['app/huge.ts']),
      'Could not read 1 file or folder (unreadable, or larger than 400 KB), so their routes were not read: app/huge.ts.',
    );
    assert.equal(unreadWarning([]), undefined);
  });
});
