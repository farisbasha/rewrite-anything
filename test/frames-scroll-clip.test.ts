import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { compareFrames, extractElements } from '../src/modes/app/comparators/frames.js';

// Maestro iOS hierarchy: nodes with `bounds` in pt. A UIScrollView shows up as a node whose direct children include UIKit's
// scroll indicators ("Vertical scroll bar, 2 pages"). Flutter's iOS semantics clip every rect to the scroll viewport
// (_SemanticsGeometry in rendering/object.dart); UIKit reports the full frame of a view the scroll view cuts.
type N = { attributes: Record<string, string>; children?: N[] };
const b = (x: number, y: number, w: number, h: number) => `[${x},${y}][${x + w},${y + h}]`;
const el = (label: string, x: number, y: number, w: number, h: number, children?: N[]): N => ({
  attributes: { accessibilityText: label, bounds: b(x, y, w, h) },
  ...(children ? { children } : {}),
});
const box = (x: number, y: number, w: number, h: number, children: N[]): N => el('', x, y, w, h, children);
const bar = (vp: [number, number, number, number]): N =>
  el('Vertical scroll bar, 2 pages', vp[0] + vp[2] - 33, vp[1], 30, vp[3]);
const screen = (children: N[]): N => ({
  attributes: { accessibilityText: '', bounds: '[0,0][0,0]' },
  children: [box(0, 0, 393, 852, children)],
});
const filter = { topPt: 59, bottomPt: 852 - 34 };

// The port (UIKit): a list that scrolls in [0,0 393x750] above a 102 pt navigation bar; its content is 939 pt high. The
// fourth tile starts at 689 and is 72 high, so the scroll view cuts it at 750.
const port = (tileY: number) =>
  screen([
    box(0, 0, 393, 750, [
      bar([0, 0, 393, 750]),
      box(0, 0, 393, 939, [
        el('Go for a run\n3 days streak', 20, 607, 353, 72),
        el('Meditate\n1 day streak', 20, tileY, 353, 72),
      ]),
    ]),
    el('Today\nTab 1 of 2', 0, 750, 196, 68),
  ]);
// The original (Flutter): the same tile already clipped by its semantics geometry.
const original = screen([
  el('Go for a run\n3 days streak', 20, 607, 353, 72),
  el('Meditate\n1 day streak', 20, 689, 353, 61),
  el('Today\nTab 1 of 2', 0, 750, 196, 68),
]);

describe('element frames clipped to the visible scroll viewport', () => {
  it('an element the scroll view cuts in half gets the same clipped frame on both sides', () => {
    const p = extractElements(port(689), filter).find((e) => e.label.startsWith('Meditate'));
    const o = extractElements(original, filter).find((e) => e.label.startsWith('Meditate'));
    assert.deepEqual([p?.x, p?.y, p?.w, p?.h], [20, 689, 353, 61]);
    assert.deepEqual([o?.x, o?.y, o?.w, o?.h], [20, 689, 353, 61]);
    const r = compareFrames(extractElements(original, filter), extractElements(port(689), filter), 2);
    assert.equal(r.rows.filter((x) => x.status !== 'ok').length, 0, JSON.stringify(r.rows));
  });

  it('a real offset inside the visible area still fails', () => {
    // the tile 6 pt lower: its top moves inside the viewport, so clipping cannot hide it
    const r = compareFrames(extractElements(original, filter), extractElements(port(695), filter), 2);
    const row = r.rows.find((x) => x.label.startsWith('Meditate'));
    assert.equal(row?.status, 'off');
  });

  it('an element scrolled fully out of view is not on screen', () => {
    const t = screen([
      box(0, 107, 393, 417, [
        bar([0, 107, 393, 417]),
        box(0, 107, 393, 558, [el('Goal', 20, 513, 31, 20), el('Add habit', 20, 613, 353, 52)]),
      ]),
    ]);
    const els = extractElements(t, filter);
    assert.deepEqual(
      els.map((e) => [e.label, e.x, e.y, e.w, e.h]),
      [['Goal', 20, 513, 31, 11]],
    );
  });

  it('a child drawn outside a plain view (no scroll indicators) keeps its full frame', () => {
    // UIKit draws overflowing subviews unless the view clips: a floating field label 9 pt above its box stays visible
    const t = screen([box(20, 155, 353, 56, [el('Name', 30, 146, 40, 16)])]);
    assert.deepEqual(
      extractElements(t, filter).map((e) => [e.label, e.x, e.y, e.w, e.h]),
      [['Name', 30, 146, 40, 16]],
    );
  });

  it('nested scroll views clip by each of them', () => {
    const t = screen([
      box(0, 100, 393, 400, [
        bar([0, 100, 393, 400]),
        box(0, 300, 200, 100, [
          {
            ...bar([0, 300, 200, 100]),
            attributes: { accessibilityText: 'Horizontal scroll bar, 3 pages', bounds: b(0, 370, 200, 30) },
          },
          el('Card', 150, 320, 120, 60),
        ]),
      ]),
    ]);
    assert.deepEqual(
      extractElements(t, filter).map((e) => [e.label, e.x, e.y, e.w, e.h]),
      [['Card', 150, 320, 50, 60]],
    );
  });

  it('a SwiftUI List without indicator nodes: its content, as wide as it and taller, marks it as the viewport', () => {
    // driftnote search (recorded): the RN side lists scroll indicators, the SwiftUI side does not; both must clip the same
    const swiftui = screen([
      box(0, 316, 393, 476, [box(0, 316, 393, 602, [el('Untitled Note, Quick idea', 16, 738, 361, 95)])]),
    ]);
    const rn = screen([
      box(0, 316, 393, 476, [
        bar([0, 316, 393, 476]),
        box(0, 316, 393, 726, [el('Untitled Note, Quick idea', 16, 738, 361, 95)]),
      ]),
    ]);
    const f = { topPt: 62, bottomPt: 852 - 34 };
    for (const t of [swiftui, rn])
      assert.deepEqual(
        extractElements(t, f).map((e) => [e.label, e.x, e.y, e.w, e.h]),
        [['Untitled Note, Quick idea', 16, 738, 361, 54]],
      );
  });
});
