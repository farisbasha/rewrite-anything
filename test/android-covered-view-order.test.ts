import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { extractAndroidElements, parseUiDump } from '../src/modes/app/drivers/android/uidump.js';
import { comparePaths, frontViewTree, parseActivityTop } from '../src/modes/app/drivers/android/viewtree.js';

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
