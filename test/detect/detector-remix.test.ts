import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';

import { remix } from '../../src/core/detect/detectors/remix.js';
import { detectStacks } from '../../src/core/detect/engine.js';
import { buildPlan } from '../../src/core/detect/plan.js';
import { DETECTORS } from '../../src/core/detect/registry.js';

const repo = path.resolve(import.meta.dirname, '../../..');
const fixture = (name: string) => path.join(repo, 'test/fixtures/detect', name);

describe('remix detector', () => {
  it('is registered', () => {
    assert.ok(DETECTORS.has('remix'), 'add the detector to src/core/detect/registry.ts');
  });

  it('recognises a Remix 2 application on the classic compiler', () => {
    const r = detectStacks(fixture('remix'), { detectors: [remix] });
    assert.deepEqual(
      r.stacks.map((s) => `${s.dir} ${s.frameworkId}`),
      ['. remix'],
    );
    const s = r.stacks[0];
    assert.ok(s.features.includes('remix-classic'));
    assert.ok(s.features.includes('remix-serve'));
    assert.deepEqual(s.routes.files, ['app/routes']);
    // the package.json script wins over the framework's default command
    assert.equal(s.commands.build, 'npm run build');
    assert.ok(s.evidence.some((e) => e.file === 'remix.config.js'));
  });

  it('recognises a Remix 2 application built with the Vite plugin', () => {
    const r = detectStacks(fixture('remix-vite'), { detectors: [remix] });
    const s = r.stacks[0];
    assert.equal(s.frameworkId, 'remix');
    assert.ok(s.features.includes('remix-vite'));
    assert.ok(s.evidence.some((e) => e.file === 'vite.config.ts'));
  });

  it('wins over React (web) for a Remix application', () => {
    const r = detectStacks(fixture('remix'));
    assert.deepEqual(
      r.stacks.map((s) => `${s.dir} ${s.frameworkId}`),
      ['. remix'],
    );
  });

  it('leaves React Router 7 framework mode to React (web)', () => {
    assert.equal(detectStacks(fixture('react-router7'), { detectors: [remix] }).stacks.length, 0);
    const r = detectStacks(fixture('react-router7'));
    assert.deepEqual(
      r.stacks.map((s) => `${s.dir} ${s.frameworkId}`),
      ['. react-web'],
    );
  });

  it('leads rwa detect to the packs that start from Remix', () => {
    const r = detectStacks(fixture('remix'));
    const plan = buildPlan(r, {
      packs: [
        {
          id: 'remix-to-react-router7',
          title: 'Remix to React Router 7',
          status: 'experimental',
          shipped: true,
          from: { framework: 'remix' },
          to: { framework: 'react-router7' },
        } as never,
      ],
    });
    assert.equal(plan.stacks[0].targets[0]?.pack?.id, 'remix-to-react-router7');
  });
});
