import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { walkHostTree } from '../packs/react-web-to-expo/snippets/rwa-rn-tree.js';
import type { Rect } from '../src/modes/app/structural/types.js';

/**
 * expo-linear-gradient on Android (58.x, NativeLinearGradient.android.js) renders a plain View with the native gradient as an
 * absolute-fill first child and the content as its siblings. On iOS the native gradient view holds the content. Either way
 * the content sits on the gradient. Twelfth sample: the hero and the primary buttons were drawn on their gradients, and the
 * walker reported them on the page colour.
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
const link = (f: F, kids: F[]): F => {
  f.child = kids[0] ?? null;
  kids.forEach((k, i) => {
    k.sibling = kids[i + 1] ?? null;
  });
  return f;
};
const host = (type: string, props: Record<string, unknown>, ...kids: F[]): F =>
  link({ tag: 5, type, memoizedProps: props, stateNode: { frame: props.__frame } }, kids);
/** A function or class component: no host view of its own. */
const comp = (...kids: F[]): F => link({ tag: 0, type: () => null, memoizedProps: {} }, kids);
const raw = (s: string): F => ({ tag: 6, memoizedProps: s });
const walk = (f: F) =>
  walkHostTree(f, {
    window: { w: 384, h: 800 },
    frameOf: (x) => (x.stateNode as { frame?: Rect } | undefined)?.frame ?? null,
  });
const FILL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };
const NATIVE = 'ViewManagerAdapter_ExpoLinearGradient';
const page = (...kids: F[]) =>
  host('RCTView', { __frame: fr(0, 0, 384, 800), style: { backgroundColor: '#f5f6fb' } }, ...kids);
const title = () => host('RCTText', { __frame: fr(40, 40, 200, 30) }, raw('Hey'));

describe('a gradient view in the in-app tree', () => {
  it('Android shape: the content beside an absolute-fill gradient sits on it', async () => {
    const [t] = await walk(
      page(
        comp(
          host(
            'RCTView',
            { __frame: fr(16, 16, 352, 300), style: { borderRadius: 19.6, padding: 28 } },
            comp(host(NATIVE, { __frame: fr(16, 16, 352, 300), style: FILL, colors: [1, 2] })),
            host('RCTView', { __frame: fr(40, 40, 300, 60) }, title()),
          ),
        ),
      ),
    );
    assert.equal(t.text, 'Hey');
    assert.equal(t.look?.bg, 'image');
    assert.deepEqual(t.look?.surface, { rect: fr(16, 16, 352, 300), bg: 'image', radius: 19.6, borders: {} });
  });

  it('iOS shape: the content inside the gradient view sits on it', async () => {
    const [t] = await walk(
      page(host(NATIVE, { __frame: fr(16, 16, 352, 300), style: { borderRadius: 8 } }, title())),
    );
    assert.equal(t.look?.bg, 'image');
    assert.equal(t.look?.surface?.bg, 'image');
  });

  it('a gradient that is not a fill (a stripe, a small swatch) does not paint the view around it', async () => {
    const [t] = await walk(
      page(
        host(
          'RCTView',
          { __frame: fr(16, 16, 352, 300) },
          host(NATIVE, { __frame: fr(16, 16, 352, 4), style: { height: 4 } }),
          title(),
        ),
      ),
    );
    assert.equal(t.look?.bg, '#f5f6fb');
    assert.equal(t.look?.surface, undefined);
  });

  it('a gradient button: the label is on the gradient and the fill is not listed as a mark of the button', async () => {
    const nodes = await walk(
      page(
        host(
          'RCTView',
          {
            __frame: fr(16, 16, 137, 45),
            accessibilityRole: 'button',
            accessibilityLabel: 'New listing',
            accessible: true,
          },
          host(
            'RCTView',
            { __frame: fr(16, 16, 137, 45), style: { borderRadius: 10, paddingHorizontal: 18 } },
            comp(host(NATIVE, { __frame: fr(16, 16, 137, 45), style: FILL })),
            host('RCTText', { __frame: fr(34, 28, 100, 20) }, raw('New listing')),
          ),
        ),
      ),
    );
    const button = nodes.find((x) => x.role === 'button');
    assert.ok(button, JSON.stringify(nodes));
    assert.equal(button.look?.marks, undefined);
    const label = nodes.find((x) => x.text === 'New listing');
    assert.equal(label?.look?.bg, 'image');
    assert.deepEqual(label?.look?.surface?.rect, fr(16, 16, 137, 45));
    // the web's <button> paints its own box: the port's control has the gradient as its surface too
    assert.deepEqual(button.look?.surface, {
      rect: fr(16, 16, 137, 45),
      bg: 'image',
      radius: 10,
      borders: {},
    });
  });
});
