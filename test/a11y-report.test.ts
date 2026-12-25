import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createImage, fillRect, writePng } from '../src/core/util/png.js';
import {
  A11Y_BLOCK_SCHEMA,
  buildA11yBlock,
  formatA11y,
  readIosScreens,
} from '../src/modes/app/a11y/report.js';
import { type ElementTree, TREE_SCHEMA, type TreeItem } from '../src/modes/app/structural/types.js';

const item = (id: string, name: string, over: Partial<TreeItem> = {}): TreeItem => ({
  id,
  role: 'button',
  name,
  text: '',
  rect: { x: 10, y: 100 + Number(id.slice(1)) * 60, w: 100, h: 50 },
  depth: 1,
  interactive: true,
  ...over,
});
const tree = (items: TreeItem[]): ElementTree => ({
  schema: TREE_SCHEMA,
  source: 'android-uiautomator',
  viewport: { w: 360, h: 800, scale: 2 },
  contentTop: 24,
  contentBottom: 780,
  items,
});
const original = () => tree([item('n0', 'Save'), item('n1', 'Cancel')]);
const clean = { ref: original(), cand: original() };
const NO_PIXELS = 'no colours in the trees and no screenshots to measure them from';
/** The port lost the Save label: one regression. */
const lostLabel = () => {
  const cand = original();
  cand.items.splice(0, 1);
  return { ref: original(), cand };
};
/** Both sides have a small hit target: inherited, never failing. */
const smallBoth = () => {
  const small = () => {
    const t = original();
    t.items[0].rect = { x: 10, y: 100, w: 30, h: 30 };
    return t;
  };
  return { ref: small(), cand: small() };
};

describe('buildA11yBlock', () => {
  it('a clean pair passes with zero findings; without colours or screenshots only contrast is skipped', () => {
    const b = buildA11yBlock([{ id: 'today', input: clean }]);
    assert.equal(b.schema, A11Y_BLOCK_SCHEMA);
    assert.equal(b.comparator.id, 'a11y');
    assert.deepEqual(b.summary, {
      screens: 1,
      pass: 1,
      fail: 0,
      regressions: 0,
      inherited: 0,
      verdict: 'pass',
    });
    assert.equal(b.results[0].id, 'today');
    assert.equal(b.results[0].verdict, 'pass');
    assert.deepEqual(b.results[0].findings, []);
    assert.deepEqual(b.results[0].skipped, [{ rule: 'contrast', reason: NO_PIXELS }]);
  });
  it('with screenshots the contrast check runs and nothing is skipped', () => {
    // dark ink on the left half of both items (the tree is at scale 2), white page around it
    const page = () => {
      const img = createImage(720, 1600);
      fillRect(img, 20, 200, 100, 300, [20, 20, 20]);
      return img;
    };
    const shots = { ...clean, refPng: page(), candPng: page() };
    const b = buildA11yBlock([{ id: 'today', input: shots }]);
    assert.equal('skipped' in b.results[0], false);
    assert.equal(b.results[0].verdict, 'pass');
  });
  it('one regression fails that screen and the whole block, other screens still pass', () => {
    const b = buildA11yBlock([
      { id: 'today', input: clean },
      { id: 'habit', input: lostLabel() },
    ]);
    assert.deepEqual(
      b.results.map((r) => [r.id, r.verdict]),
      [
        ['today', 'pass'],
        ['habit', 'fail'],
      ],
    );
    assert.equal(b.summary.screens, 2);
    assert.equal(b.summary.pass, 1);
    assert.equal(b.summary.fail, 1);
    assert.equal(b.summary.regressions, 1);
    assert.equal(b.summary.verdict, 'fail');
    assert.equal(b.results[1].findings[0].rule, 'label-missing');
  });
  it('inherited findings are counted but never fail the block', () => {
    const b = buildA11yBlock([{ id: 'today', input: smallBoth() }]);
    assert.equal(b.summary.verdict, 'pass');
    assert.equal(b.summary.regressions, 0);
    assert.equal(b.summary.inherited, 1);
    assert.equal(b.results[0].findings.length, 1);
    assert.ok(b.results[0].findings.every((f) => f.scope === 'inherited'));
  });
  it('carries the skipped checks of a tree that cannot observe them', () => {
    const t = original();
    t.capabilities = { roles: false, interactivity: false, hints: false };
    const b = buildA11yBlock([{ id: 'today', input: { ref: t, cand: JSON.parse(JSON.stringify(t)) } }]);
    assert.deepEqual(b.results[0].skipped?.map((s) => s.rule).sort(), [
      'contrast',
      'hint-missing',
      'hit-target',
      'role-mismatch',
      'unlabeled-control',
    ]);
    assert.ok(b.results[0].skipped?.every((s) => s.reason));
  });
  it('no screens: an empty block that passes', () => {
    const b = buildA11yBlock([]);
    assert.deepEqual(b.summary, {
      screens: 0,
      pass: 0,
      fail: 0,
      regressions: 0,
      inherited: 0,
      verdict: 'pass',
    });
    assert.deepEqual(b.results, []);
  });
});

describe('formatA11y', () => {
  it('a clean screen is one PASS line, its skipped check, and the totals', () => {
    const text = formatA11y(buildA11yBlock([{ id: 'today', input: clean }]));
    assert.equal(
      text,
      `PASS today: 0 regression(s), 0 inherited\n  - skipped contrast: ${NO_PIXELS}\n\naccessibility: 1/1 screens pass, 0 regression(s), 0 inherited`,
    );
  });
  it('zero screens print only the totals line', () => {
    assert.equal(
      formatA11y(buildA11yBlock([])),
      '\naccessibility: 0/0 screens pass, 0 regression(s), 0 inherited',
    );
  });
  it('a regression prints FAIL, the finding, and a fix line after an error', () => {
    const b = buildA11yBlock([{ id: 'habit', input: lostLabel() }]);
    const lines = formatA11y(b).split('\n');
    assert.equal(lines[0], 'FAIL habit: 1 regression(s), 0 inherited');
    const f = b.results[0].findings[0];
    assert.equal(f.severity, 'error');
    assert.equal(lines[1], `  x [label-missing] ${f.message}`);
    assert.equal(lines[2], `      fix: ${f.hint}`);
    assert.equal(lines.at(-1), 'accessibility: 0/1 screens pass, 1 regression(s), 0 inherited');
  });
  it('inherited findings are tagged and a warning gets no fix line', () => {
    const b = buildA11yBlock([{ id: 'today', input: smallBoth() }]);
    const text = formatA11y(b);
    const lines = text.split('\n');
    assert.equal(lines[0], 'PASS today: 0 regression(s), 1 inherited');
    assert.equal(
      lines[1],
      '  ! [hit-target, inherited] "Save" is 30 x 30 dp, below the 48 minimum (the original is below it too).',
    );
    assert.ok(!text.includes('fix:'), 'a warning gets no fix line');
  });
  it('lists skipped checks with their reason', () => {
    const t = original();
    t.capabilities = { roles: false, interactivity: false, hints: false };
    const b = buildA11yBlock([{ id: 'today', input: { ref: t, cand: JSON.parse(JSON.stringify(t)) } }]);
    const text = formatA11y(b);
    for (const s of b.results[0].skipped ?? [])
      assert.ok(text.includes(`  - skipped ${s.rule}: ${s.reason}`));
  });
});

describe('readIosScreens', () => {
  let dir: string;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-a11y-'));
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const ios = { statusBarPt: 62, homeIndicatorPt: 34, scale: 3 };
  const hierarchy = (labels: string[]) => ({
    attributes: { bounds: '[0,0][393,852]' },
    children: labels.map((text, i) => ({
      attributes: { text, bounds: `[10,${200 + i * 80}][200,${250 + i * 80}]` },
      children: [],
    })),
  });
  const put = (file: string, data: unknown) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
  };

  it('throws when the folder has neither recorded/ nor ref/', () => {
    assert.throws(() => readIosScreens(dir, ios), /neither recorded\/ nor ref\/ found/);
  });
  it('reads a recorded fixture sorted by screen, skipping screens without a native hierarchy', () => {
    for (const s of ['today', 'habit']) {
      put(path.join(dir, 'recorded', s, 'original-hierarchy.json'), hierarchy(['Save']));
      put(path.join(dir, 'recorded', s, 'native-hierarchy.json'), hierarchy(['Save', 'Cancel']));
    }
    put(path.join(dir, 'recorded', 'broken', 'original-hierarchy.json'), hierarchy(['Save']));
    writePng(path.join(dir, 'recorded', 'today', 'native.png'), createImage(4, 4));
    const screens = readIosScreens(dir, ios);
    assert.deepEqual(
      screens.map((s) => s.id),
      ['habit', 'today'],
    );
    assert.equal(screens[0].input.ref.items.length, 1);
    assert.equal(screens[0].input.cand.items.length, 2);
    assert.equal(screens[0].input.candPng, undefined);
    assert.equal(screens[1].input.candPng?.width, 4);
  });
  it('reads a run folder: the original from ref/ and the latest run that has a native hierarchy', () => {
    put(path.join(dir, 'ref', 'today', 'original-hierarchy.json'), hierarchy(['Save']));
    put(path.join(dir, 'runs', 'today', '0002', 'native-hierarchy.json'), hierarchy(['Save', 'Cancel']));
    put(path.join(dir, 'runs', 'today', '0001', 'native-hierarchy.json'), hierarchy([]));
    fs.mkdirSync(path.join(dir, 'runs', 'today', '0003'), { recursive: true });
    // a screen with a reference but no runs, and one with runs but no reference
    put(path.join(dir, 'ref', 'habit', 'original-hierarchy.json'), hierarchy(['Save']));
    put(path.join(dir, 'runs', 'stray', '0001', 'native-hierarchy.json'), hierarchy(['Save']));
    const screens = readIosScreens(dir, ios);
    assert.deepEqual(
      screens.map((s) => s.id),
      ['today'],
    );
    assert.equal(screens[0].input.ref.items.length, 1);
    assert.equal(screens[0].input.cand.items.length, 2);
  });
});
