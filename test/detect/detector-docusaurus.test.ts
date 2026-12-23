import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';

import { docusaurus } from '../../src/core/detect/detectors/docusaurus.js';
import { detectStacks } from '../../src/core/detect/engine.js';
import { buildPlan } from '../../src/core/detect/plan.js';
import { DETECTORS } from '../../src/core/detect/registry.js';

const repo = path.resolve(import.meta.dirname, '../../..');
const fixture = (name: string) => path.join(repo, 'test/fixtures/detect', name);

describe('docusaurus detector', () => {
  it('is registered', () => {
    assert.ok(DETECTORS.has('docusaurus'), 'add the detector to src/core/detect/registry.ts');
  });

  it('recognises a Docusaurus 2 site with docs, a blog and Algolia search', () => {
    const r = detectStacks(fixture('docusaurus'), { detectors: [docusaurus] });
    assert.deepEqual(
      r.stacks.map((s) => `${s.dir} ${s.frameworkId}`),
      ['. docusaurus'],
    );
    const s = r.stacks[0];
    assert.ok(s.features.includes('blog'));
    assert.ok(s.features.includes('algolia-search'));
    assert.ok(!s.features.includes('versioned-docs'));
    assert.deepEqual(s.routes.files, ['docs', 'blog', 'src/pages']);
    // the package.json script wins over the framework's default command
    assert.equal(s.commands.build, 'npm run build');
    assert.ok(s.evidence.some((e) => e.file === 'docusaurus.config.js'));
    assert.ok(s.evidence.some((e) => e.file === 'sidebars.js'));
  });

  it('wins over React (web) for a Docusaurus site', () => {
    const r = detectStacks(fixture('docusaurus'));
    assert.deepEqual(
      r.stacks.map((s) => `${s.dir} ${s.frameworkId}`),
      ['. docusaurus'],
    );
  });

  it('does not read an Astro Starlight site (the target of the move) as Docusaurus', () => {
    assert.equal(detectStacks(fixture('starlight'), { detectors: [docusaurus] }).stacks.length, 0);
    const r = detectStacks(fixture('starlight'));
    assert.ok(!r.stacks.some((s) => s.frameworkId === 'docusaurus'));
  });

  it('leads rwa detect to the packs that start from Docusaurus', () => {
    const r = detectStacks(fixture('docusaurus'));
    const plan = buildPlan(r, {
      packs: [
        {
          id: 'docusaurus-to-starlight',
          title: 'Docusaurus to Starlight',
          status: 'experimental',
          shipped: true,
          from: { framework: 'docusaurus' },
          to: { framework: 'starlight' },
        } as never,
      ],
    });
    assert.equal(plan.stacks[0].targets[0]?.pack?.id, 'docusaurus-to-starlight');
  });
});
