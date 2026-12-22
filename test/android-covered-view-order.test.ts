import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  dropCovered,
  extractAndroidElements,
  parseUiDump,
  type UiNode,
} from '../src/modes/app/drivers/android/uidump.js';
import {
  comparePaths,
  frontViewTree,
  parseActivityTop,
  type ViewNode,
} from '../src/modes/app/drivers/android/viewtree.js';

// Captured on the hosted API 34 emulator (pixel_6, 2.625 px/dp) by a diagnostic run of android-proof.yml: the raw
// `uiautomator dump` and the front activity's "View Hierarchy" of `dumpsys activity top`, on the same screen.
const dir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'test',
  'fixtures',
  'android',
);
const read = (f: string) => fs.readFileSync(path.join(dir, f), 'utf8');
const screen = { w: 1080, h: 2400 };
const filter = { topPt: 48.8, bottomPt: 2400 / 2.625 - 24 };
const labels = (xml: string, top: string | null, pkg: string) =>
  extractAndroidElements(
    parseUiDump(xml),
    2.625,
    screen,
    filter,
    top === null ? null : parseActivityTop(top, pkg),
  ).map((e) => e.label);

describe('pages stacked over each other, ordered by the view tree', () => {
  it('keeps the Xamarin.Forms modal (the later sibling) and drops the page under it', () => {
    const xml = read('xamarin-forms-modal-uidump.xml');
    const top = read('xamarin-forms-modal-activity-top.txt');
    const els = labels(xml, top, 'com.microsoft.Xappy');
    assert.ok(els.includes('Craft Your Experience'), els.join(' | '));
    assert.ok(els.includes('BOTTOM TABS'));
    assert.ok(!els.includes('Style Guide'));
    assert.ok(!els.includes('Text Styles'));
    // without the view tree the old rule applies: the earlier sibling (the hidden page) is kept
    const old = labels(xml, null, 'com.microsoft.Xappy');
    assert.ok(old.includes('Style Guide') && !old.includes('Craft Your Experience'));
  });

  it('keeps the react-native-screens transparent modal (listed first) and drops the page under it, as before', () => {
    const xml = read('rn-screens-transparent-modal-uidump.xml');
    const top = read('rn-screens-transparent-modal-activity-top.txt');
    const withTree = labels(xml, top, 'dev.rewriteanything.streaks_expo');
    const without = labels(xml, null, 'dev.rewriteanything.streaks_expo');
    assert.deepEqual(withTree, without);
    assert.ok(withTree.includes('Add habit'));
    assert.ok(!withTree.includes('Drink water\n3 days streak'));
  });

  it('reads the view tree of the asked package only, with window coordinates and child paths', () => {
    const top = read('xamarin-forms-modal-activity-top.txt');
    assert.equal(parseActivityTop(top, 'com.example.other'), null);
    const views = parseActivityTop(top, 'com.microsoft.Xappy') ?? [];
    const modal = views.find((v) => v.cls.endsWith('Platform_ModalContainer'));
    assert.ok(modal);
    assert.deepEqual([modal.x, modal.y, modal.w, modal.h], [0, 128, 1080, 2209]);
  });

  it('orders paths by the first child index where they part', () => {
    assert.equal(comparePaths([0, 1, 4], [0, 2]), -1);
    assert.equal(comparePaths([0, 3], [0, 2, 9]), 1);
    assert.equal(comparePaths([0, 1], [0, 1, 2]), 0);
  });

  it('gives no view tree when the dump cannot be read', async () => {
    const nodes = parseUiDump(read('xamarin-forms-modal-uidump.xml'));
    assert.equal(await frontViewTree({ activityTop: async () => '' }, nodes), null);
    assert.equal(
      await frontViewTree({ activityTop: () => Promise.reject(new Error('adb gone')) }, nodes),
      null,
    );
  });
});

const XAPPY = 'com.microsoft.Xappy';
const STREAKS = 'dev.rewriteanything.streaks_expo';
const fromNodes = (nodes: UiNode[], views: ViewNode[] | null) =>
  extractAndroidElements(nodes, 2.625, screen, filter, views).map((e) => e.label);
// the parent of two or more sibling pages (90 % of the screen, holding a label), as dropCovered groups them
const pageParent = (nodes: UiNode[]): number => {
  const holds = (i: number) =>
    nodes.some((n, k) => {
      if (!(n.text || n.desc)) return false;
      for (let a = k; a >= 0; a = nodes[a].parent) if (a === i) return true;
      return false;
    });
  const count = new Map<number, number>();
  nodes.forEach((n, i) => {
    if (n.w * n.h >= 0.9 * screen.w * screen.h && holds(i))
      count.set(n.parent, (count.get(n.parent) ?? 0) + 1);
  });
  const found = [...count].find(([, c]) => c >= 2);
  assert.ok(found, 'no stacked pages in the fixture');
  return found[0];
};
const probe = (
  nodes: UiNode[],
  parent: number,
  label: string,
  box = { x: 100, y: 1000, w: 200, h: 200 },
): UiNode => ({
  text: '',
  desc: label,
  id: '',
  cls: 'android.view.View',
  pkg: nodes[parent].pkg,
  ...box,
  parent,
});

describe('the view tree changes the result only when it puts a later page in front', () => {
  it('a view tree of another application leaves the old result, both ways round', () => {
    const xf = parseUiDump(read('xamarin-forms-modal-uidump.xml'));
    const rn = parseUiDump(read('rn-screens-transparent-modal-uidump.xml'));
    const xfTree = parseActivityTop(read('xamarin-forms-modal-activity-top.txt'), XAPPY);
    const rnTree = parseActivityTop(read('rn-screens-transparent-modal-activity-top.txt'), STREAKS);
    assert.ok(xfTree && rnTree);
    assert.deepEqual(fromNodes(xf, rnTree), fromNodes(xf, null));
    assert.deepEqual(fromNodes(rn, xfTree), fromNodes(rn, null));
  });

  it('a view tree with the pages in the other drawing order flips the decision', () => {
    const xf = parseUiDump(read('xamarin-forms-modal-uidump.xml'));
    const views = parseActivityTop(read('xamarin-forms-modal-activity-top.txt'), XAPPY) ?? [];
    const host = views.find((v) => v.cls.endsWith('PlatformRenderer'));
    assert.ok(host);
    const d = host.path.length;
    const under = views.filter((v) => v.path.length > d && host.path.every((c, i) => v.path[i] === c));
    const kids = [...new Set(under.map((v) => v.path[d]))].sort((a, b) => a - b);
    assert.equal(kids.length, 2, 'the page and the modal container');
    const swap = (c: number) => (c === kids[0] ? kids[1] : c === kids[1] ? kids[0] : c);
    const reversed = views.map((v) =>
      under.includes(v) ? { ...v, path: v.path.map((c, i) => (i === d ? swap(c) : c)) } : v,
    );
    const asTree = fromNodes(xf, views);
    const asReversed = fromNodes(xf, reversed);
    assert.ok(asTree.includes('Craft Your Experience') && !asTree.includes('Style Guide'));
    assert.ok(asReversed.includes('Style Guide') && !asReversed.includes('Craft Your Experience'));
    assert.deepEqual(asReversed, fromNodes(xf, null));
  });

  it('a small sibling listed after the pages is dropped with and without the view tree', () => {
    for (const [dump, top, pkg] of [
      ['rn-screens-transparent-modal-uidump.xml', 'rn-screens-transparent-modal-activity-top.txt', STREAKS],
      ['xamarin-forms-modal-uidump.xml', 'xamarin-forms-modal-activity-top.txt', XAPPY],
    ]) {
      const nodes = parseUiDump(read(dump));
      const withProbe = [...nodes, probe(nodes, pageParent(nodes), 'PROBE-FAB')];
      const views = parseActivityTop(read(top), pkg);
      assert.ok(!fromNodes(withProbe, views).includes('PROBE-FAB'), dump);
      assert.ok(!fromNodes(withProbe, null).includes('PROBE-FAB'), dump);
    }
    const rn = parseUiDump(read('rn-screens-transparent-modal-uidump.xml'));
    const rnProbe = [...rn, probe(rn, pageParent(rn), 'PROBE-FAB')];
    const rnTree = parseActivityTop(read('rn-screens-transparent-modal-activity-top.txt'), STREAKS);
    assert.deepEqual(fromNodes(rnProbe, rnTree), fromNodes(rnProbe, null));
  });

  it('a labelled dialog smaller than 90 % of the screen is never taken for a page', () => {
    const full = { x: 0, y: 128, w: 1080, h: 2209 };
    const node = (parent: number, box: typeof full, desc = ''): UiNode => ({
      text: '',
      desc,
      id: '',
      cls: 'android.view.ViewGroup',
      pkg: 'com.example.app',
      ...box,
      parent,
    });
    const dialog = { x: 90, y: 900, w: 900, h: 600 };
    const labelA = { x: 40, y: 300, w: 400, h: 60 };
    const labelB = { x: 40, y: 500, w: 400, h: 60 };
    // [dialog, page A, page B] and [page A, dialog, page B], all siblings of one parent
    const build = (dialogFirst: boolean): UiNode[] => {
      const nodes: UiNode[] = [node(-1, { x: 0, y: 0, w: 1080, h: 2400 }), node(0, full)];
      const addPage = (box: typeof labelA, label: string) => {
        nodes.push(node(1, full));
        nodes.push(node(nodes.length - 1, box, label));
      };
      if (dialogFirst) nodes.push(node(1, dialog, 'Dialog'));
      addPage(labelA, 'Page A');
      if (!dialogFirst) nodes.push(node(1, dialog, 'Dialog'));
      addPage(labelB, 'Page B');
      return nodes;
    };
    const tree = (front: 'A' | 'B'): ViewNode[] => [
      { cls: 'A', ...labelA, path: [0, front === 'A' ? 2 : 1, 0] },
      { cls: 'B', ...labelB, path: [0, front === 'B' ? 2 : 1, 0] },
      { cls: 'Dialog', ...dialog, path: [0, 3] },
    ];
    for (const dialogFirst of [true, false]) {
      const nodes = build(dialogFirst);
      const b = fromNodes(nodes, tree('B'));
      assert.ok(b.includes('Dialog') && b.includes('Page B') && !b.includes('Page A'), b.join(' | '));
    }
    const nodes = build(true);
    for (const views of [tree('A'), null]) {
      const a = fromNodes(nodes, views);
      assert.ok(a.includes('Dialog') && a.includes('Page A') && !a.includes('Page B'), a.join(' | '));
    }
    assert.equal(dropCovered(nodes, screen, tree('B')).length, nodes.length - 2);
  });
});
