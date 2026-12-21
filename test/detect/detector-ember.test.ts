import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';

import { detectStacks } from '../../src/core/detect/engine.js';
import { DETECTORS } from '../../src/core/detect/registry.js';

const repo = path.resolve(import.meta.dirname, '../../..');
const fx = (n: string) => path.join(repo, 'test/fixtures/detect', n);

describe('ember detector', () => {
  it('is registered', () => {
    assert.ok(DETECTORS.has('ember'), 'add the detector to src/core/detect/registry.ts');
  });

  it('recognises an Ember CLI application from ember-source in devDependencies, with its router map and features', () => {
    const r = detectStacks(fx('ember'));
    assert.deepEqual(
      r.stacks.map((s) => `${s.dir} ${s.frameworkId} ${s.kind} ${s.version}`),
      ['. ember web-app 6.7.0'],
    );
    assert.deepEqual(r.stacks[0].routes?.files, ['app/router.js']);
    for (const f of ['ember-data', 'embroider', 'fastboot']) assert.ok(r.stacks[0].features?.includes(f), f);
  });

  it('does not claim an Ember addon or a folder without Ember', () => {
    assert.ok(!detectStacks(fx('ember-addon')).stacks.some((s) => s.frameworkId === 'ember'));
    for (const f of ['backbone', 'angularjs', 'react-vite']) {
      const r = detectStacks(fx(f));
      assert.ok(!r.stacks.some((s) => s.frameworkId === 'ember'), f);
    }
  });
});
