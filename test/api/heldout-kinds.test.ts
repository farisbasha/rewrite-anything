import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { heldoutKinds } from '../../src/commands/prove-runners.js';
import { OPT_IN_PROBE_KINDS } from '../../src/modes/api/corpus/probes.js';

describe('held-out probe kinds (rwa signoff)', () => {
  const visible = { enabled: true, kinds: ['auth-missing', 'field-missing'] };
  it('picks the same kinds for a fixed seed as before the opt-in kinds existed', () => {
    // expected values from the code on main before this change (PROBE_KINDS of 18 kinds, same seeded pick)
    assert.deepEqual(heldoutKinds(visible, 'seed-1').kinds, [
      'field-wrong-type',
      'body-empty-object',
      'body-null',
      'pagination',
      'method-unsupported',
      'media-type-unsupported',
      'field-empty-string',
      'body-wrong-content-type',
    ]);
    assert.deepEqual(heldoutKinds(visible, '2026-12-24').kinds, [
      'body-wrong-content-type',
      'body-null',
      'unknown-route',
      'body-empty-object',
      'method-unsupported',
      'field-wrong-type',
      'field-empty-string',
      'field-null',
    ]);
  });
  it('never draws an opt-in kind, even when probes are off', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const k = heldoutKinds({ enabled: false }, seed).kinds;
      assert.equal(k.length, 9);
      for (const o of OPT_IN_PROBE_KINDS) assert.ok(!k.includes(o), o);
    }
  });
  it('has nothing to hold out when the visible corpus uses every default kind', () => {
    const h = heldoutKinds({ enabled: true }, 'seed-1');
    assert.deepEqual(h.kinds, []);
    assert.match(h.note ?? '', /every default probe kind/);
  });
});
