import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { walkHostTree } from '../packs/react-web-to-expo/snippets/rwa-rn-tree.js';
import type { Rect } from '../src/modes/app/structural/types.js';

/**
 * A web `<button>` paints its own box, so the web tree gives the button that box as its surface. A port usually draws a button as
 * `Pressable > View style={box}`: the Pressable paints nothing and its first child is the box. Twelfth sample: "the box behind
 * "New listing" (image) is not painted in the port" and "the box behind "Reset" (#d4eaf9) is not painted in the port", with both
 * drawn. The control's surface is now that first child when it covers the control (each edge within 2 dp).
 */
type F = {
  tag: number;
  type?: unknown;
  memoizedProps?: unknown;
  stateNode?: unknown;
  child?: F | null;
  sibling?: F | null;
};
const fr = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
const host = (type: string, props: Record<string, unknown>, ...kids: F[]): F => {
  const f: F = { tag: 5, type, memoizedProps: props, stateNode: { frame: props.__frame } };
  f.child = kids[0] ?? null;
  kids.forEach((k, i) => {
    k.sibling = kids[i + 1] ?? null;
  });
  return f;
};
const raw = (s: string): F => ({ tag: 6, memoizedProps: s });
const walk = (f: F) =>
  walkHostTree(f, {
    window: { w: 384, h: 800 },
    frameOf: (x) => (x.stateNode as { frame?: Rect } | undefined)?.frame ?? null,
  });
const page = (...kids: F[]) =>
  host('RCTView', { __frame: fr(0, 0, 384, 800), style: { backgroundColor: '#f5f6fb' } }, ...kids);
const pressable = (frame: Rect, ...kids: F[]) =>
  host(
    'RCTView',
    { __frame: frame, accessibilityRole: 'button', accessibilityLabel: 'Reset', accessible: true },
    ...kids,
  );
const label = (frame: Rect, s: string) => host('RCTText', { __frame: frame }, raw(s));

describe('the painted box of a control drawn as Pressable > View', () => {
  it('a skin that covers the control is the control surface', async () => {
    const nodes = await walk(
      page(
        pressable(
          fr(16, 100, 100, 45),
          host(
            'RCTView',
            { __frame: fr(17, 101, 98, 43), style: { backgroundColor: '#d4eaf9', borderRadius: 9.8 } },
            label(fr(40, 112, 50, 20), 'Reset'),
          ),
        ),
      ),
    );
    const button = nodes.find((x) => x.role === 'button');
    assert.deepEqual(button?.look?.surface, {
      rect: fr(17, 101, 98, 43),
      bg: '#d4eaf9',
      radius: 9.8,
      borders: {},
    });
    assert.equal(nodes.find((x) => x.text === 'Reset')?.look?.surface?.bg, '#d4eaf9');
  });

  it('a control that paints itself keeps its own box', async () => {
    const nodes = await walk(
      page(
        host(
          'RCTView',
          {
            __frame: fr(16, 100, 100, 45),
            accessibilityRole: 'button',
            accessible: true,
            style: { backgroundColor: '#ffffff' },
          },
          host(
            'RCTView',
            { __frame: fr(17, 101, 98, 43), style: { backgroundColor: '#d4eaf9' } },
            label(fr(40, 112, 50, 20), 'Go'),
          ),
        ),
      ),
    );
    assert.equal(nodes.find((x) => x.role === 'button')?.look?.surface?.bg, '#ffffff');
  });

  it('a first child smaller than the control (a dot, an icon tile) is not its surface', async () => {
    const nodes = await walk(
      page(
        pressable(
          fr(16, 100, 100, 45),
          host('RCTView', {
            __frame: fr(20, 104, 12, 12),
            style: { backgroundColor: '#ef4444', borderRadius: 6 },
          }),
          label(fr(40, 112, 50, 20), 'Reset'),
        ),
      ),
    );
    assert.equal(nodes.find((x) => x.role === 'button')?.look?.surface, undefined);
  });

  it('only the first host child counts: a later painted child is not the skin', async () => {
    const nodes = await walk(
      page(
        pressable(
          fr(16, 100, 100, 45),
          label(fr(40, 112, 50, 20), 'Reset'),
          host('RCTView', { __frame: fr(16, 100, 100, 45), style: { backgroundColor: '#d4eaf9' } }),
        ),
      ),
    );
    assert.equal(nodes.find((x) => x.role === 'button')?.look?.surface, undefined);
  });

  it('a count inside the control (a11y.11) is a text of the control', async () => {
    const nodes = await walk(
      page(
        host(
          'RCTView',
          {
            __frame: fr(300, 10, 36, 36),
            accessibilityRole: 'button',
            accessibilityLabel: 'Notifications',
            accessible: true,
          },
          host('RNSVGSvgView', { __frame: fr(309, 19, 18, 18) }),
          host(
            'RCTView',
            {
              __frame: fr(318, 12, 16, 16),
              style: { position: 'absolute', top: 2, right: 2, backgroundColor: '#ef4444' },
            },
            label(fr(322, 13, 8, 14), '3'),
          ),
        ),
      ),
    );
    const three = nodes.find((x) => x.text === '3');
    assert.equal(three?.look?.inControl, true);
    assert.equal(nodes.find((x) => x.role === 'button')?.name, 'Notifications');
  });
});
