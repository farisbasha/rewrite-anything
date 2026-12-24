import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import { gapLines, planGaps } from '../../src/core/harness/gaps.js';
import { loadContext } from '../../src/core/harness/state.js';
import { assess } from '../../src/modes/app/assess.js';
import { scanProject } from '../../src/modes/app/profiles/rn-expo/inventory/scan.js';
import '../../src/modes/app/screen-readers.js';
import { makeProject } from './project.js';

// Public feedback: every "NOT MAPPED YET" entry carries its reason next to it. This fails when a gap has no reason,
// or when a line is printed without it.
const repo = path.resolve(import.meta.dirname, '../../..');
const risky = path.join(repo, 'test/fixtures/assess/expo-risky');

describe('every unmapped entry carries its reason', () => {
  it('plan gaps of every kind have a reason, and the printed line ends with it', () => {
    const p = makeProject();
    try {
      fs.cpSync(risky, path.join(p.root, 'mobile'), { recursive: true });
      p.write(
        '.rewrite-anything/detect.json',
        JSON.stringify({
          notes: ['stopped after 1500 folders: point rwa detect at a sub-folder for the rest'],
        }),
      );
      const df = path.join(p.root, '.rewrite-anything/discovery.json');
      const d = JSON.parse(fs.readFileSync(df, 'utf8'));
      d.stacks.push({ dir: 'mobile', frameworkId: 'expo', surface: { screens: [] } });
      d.unknowns = [
        { question: 'Where do the users come from?', blocks: 'prove' },
        { question: 'Who owns it?' },
      ];
      fs.writeFileSync(df, JSON.stringify(d));
      const pf = path.join(p.root, '.rewrite-anything/plan.json');
      const plan = JSON.parse(fs.readFileSync(pf, 'utf8'));
      plan.out_of_scope = [{ what: 'CSV export', reason: 'streams a file the judge cannot compare yet' }];
      fs.writeFileSync(pf, JSON.stringify(plan));

      const gaps = planGaps(p.root, loadContext(p.root).plan);
      const kinds = new Set(gaps.map((g) => g.kind));
      for (const k of ['detect-note', 'reader-warning', 'open-question', 'out-of-scope'])
        assert.ok(kinds.has(k as never), `fixture must produce a ${k} gap`);
      const lines = gapLines(gaps);
      gaps.forEach((g, i) => {
        assert.ok(g.reason.trim().length > 0, `no reason: ${lines[i]}`);
        assert.ok(lines[i].endsWith(g.reason), `reason not printed: ${lines[i]}`);
      });
      const native = lines.find((l) => l.includes('unmapped native module react-native-mystery-widget'));
      assert.ok(native?.includes('not in the module table'), `unmapped module without its reason: ${native}`);
    } finally {
      p.done();
    }
  });

  it('a plan entry written without a reason still prints one', () => {
    const p = makeProject();
    try {
      const pf = path.join(p.root, '.rewrite-anything/plan.json');
      const plan = JSON.parse(fs.readFileSync(pf, 'utf8'));
      plan.out_of_scope = [{ what: 'CSV export', reason: '  ' }];
      fs.writeFileSync(pf, JSON.stringify(plan));
      assert.deepEqual(gapLines(planGaps(p.root, loadContext(p.root).plan)), [
        'out of scope: CSV export: no reason written in plan.json',
      ]);
    } finally {
      p.done();
    }
  });

  it('inventory and assess name the reason beside an unmapped native module', () => {
    const unmapped = scanProject(risky).modules.filter((m) => m.status === 'unmapped-native');
    assert.ok(unmapped.length > 0);
    for (const m of unmapped) assert.match(m.swiftui, /not mapped yet: not in the module table/);
    const risk = assess(risky).risks.find((k) => k.effort === 'unmapped');
    assert.ok(risk);
    assert.match(risk.equivalent, /not in the module table/);
  });
});
