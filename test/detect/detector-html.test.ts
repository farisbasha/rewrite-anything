import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';

import { html } from '../../src/core/detect/detectors/html.js';
import { detectStacks } from '../../src/core/detect/engine.js';
import { DETECTORS } from '../../src/core/detect/registry.js';

const repo = path.resolve(import.meta.dirname, '../../..');

describe('html detector', () => {
  it('is registered', () => {
    assert.ok(DETECTORS.has('html'), 'add the detector to src/core/detect/registry.ts');
  });

  it('recognises its fixture', () => {
    const r = detectStacks(path.join(repo, 'test/fixtures/detect/html'), { detectors: [html] });
    assert.deepEqual(
      r.stacks.map((s) => `${s.dir} ${s.frameworkId}`),
      ['. html'],
    );
  });

  it('leaves a page that loads jQuery to the jQuery detector', () => {
    const r = detectStacks(path.join(repo, 'test/fixtures/detect/jquery'));
    assert.deepEqual(
      r.stacks.map((s) => `${s.dir} ${s.frameworkId}`),
      ['. jquery'],
    );
  });
});
