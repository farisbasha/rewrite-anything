import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';

import { aspnetWebapi } from '../../src/core/detect/detectors/aspnet-webapi.js';
import { detectStacks } from '../../src/core/detect/engine.js';
import { DETECTORS } from '../../src/core/detect/registry.js';

const repo = path.resolve(import.meta.dirname, '../../..');

describe('aspnet-webapi detector', () => {
  it('is registered', () => {
    assert.ok(DETECTORS.has('aspnet-webapi'), 'add the detector to src/core/detect/registry.ts');
  });

  it('recognises its fixture', () => {
    const r = detectStacks(path.join(repo, 'test/fixtures/detect/aspnet-webapi'), {
      detectors: [aspnetWebapi],
    });
    assert.deepEqual(
      r.stacks.map((s) => `${s.dir} ${s.frameworkId}`),
      ['. aspnet-webapi'],
    );
    const s = r.stacks[0];
    assert.equal(s.version, '5.2.2');
    assert.deepEqual(s.routes.files.sort(), [
      'App_Start/WebApiConfig.cs',
      'Controllers/ProductsController.cs',
    ]);
    assert.ok(s.features.includes('attribute-routing'));
  });

  it('leaves an ASP.NET Core project to the aspnet-core detector', () => {
    const r = detectStacks(path.join(repo, 'test/fixtures/detect/aspnet-core'), {
      detectors: [aspnetWebapi],
    });
    assert.deepEqual(r.stacks, []);
  });
});
