import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lookupModule, MODULE_TABLE } from '../src/modes/app/profiles/rn-expo/inventory/modules.js';

const EFFORTS = ['drop', 'easy', 'medium', 'hard'];
const patterns = MODULE_TABLE.flatMap((entry, index) => entry.match.map((m) => ({ m, index, entry })));

describe('module table', () => {
  it('is not empty and every entry matches at least one package', () => {
    assert.ok(MODULE_TABLE.length > 50);
    for (const e of MODULE_TABLE) assert.ok(e.match.length > 0, `entry without a package: ${e.swiftui}`);
  });
  it('lists no pattern twice (a duplicate would never be reached, or would hide an edit)', () => {
    const seen = new Map<string, number>();
    const dupes: string[] = [];
    for (const { m, index } of patterns) {
      if (seen.has(m)) dupes.push(`${m} (entries ${seen.get(m)} and ${index})`);
      seen.set(m, index);
    }
    assert.deepEqual(dupes, []);
  });
  it('has no empty or padded package names', () => {
    for (const { m } of patterns) {
      assert.ok(m.length > 0 && m === m.trim() && !/\s/.test(m), `bad pattern: "${m}"`);
      assert.ok(!m.slice(0, -1).includes('*'), `* only at the end: ${m}`);
    }
  });
  it('every entry has a SwiftUI counterpart, a known effort and a note ending in a full stop', () => {
    const bad: string[] = [];
    for (const e of MODULE_TABLE) {
      const name = e.match.join(', ');
      if (!e.swiftui.trim()) bad.push(`${name}: empty swiftui`);
      if (!EFFORTS.includes(e.effort)) bad.push(`${name}: effort ${e.effort}`);
      if (!e.note.trim()) bad.push(`${name}: empty note`);
      else if (!e.note.trim().endsWith('.')) bad.push(`${name}: note does not end with a full stop`);
    }
    assert.deepEqual(bad, []);
  });
  it('puts no prefix pattern before an exact entry it would shadow', () => {
    const shadowed: string[] = [];
    for (const p of patterns.filter((x) => x.m.endsWith('*'))) {
      const prefix = p.m.slice(0, -1);
      for (const q of patterns) {
        if (!q.m.endsWith('*') && q.m.startsWith(prefix) && q.index > p.index) {
          shadowed.push(`${p.m} (entry ${p.index}) comes before ${q.m} (entry ${q.index})`);
        }
      }
    }
    assert.deepEqual(shadowed, []);
  });
});

describe('lookupModule', () => {
  it('finds an exact package', () => {
    assert.equal(lookupModule('expo-router')?.swiftui, 'NavigationStack + TabView');
  });
  it('an exact entry wins over an earlier prefix entry', () => {
    const exact = lookupModule('@react-navigation/native-stack');
    assert.equal(exact?.swiftui, 'NavigationStack');
    assert.equal(exact?.effort, 'easy');
    assert.equal(lookupModule('@react-navigation/some-new-thing')?.swiftui, 'NavigationStack / TabView');
  });
  it('every exact name in the table resolves to its own entry', () => {
    for (const { m, entry } of patterns.filter((x) => !x.m.endsWith('*'))) {
      assert.equal(lookupModule(m), entry, m);
    }
  });
  it('gives nothing for an unknown package', () => {
    assert.equal(lookupModule('left-pad-but-not-in-the-table'), undefined);
  });
});
