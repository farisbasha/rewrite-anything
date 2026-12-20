import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { walkHostTree } from '../packs/react-web-to-expo/snippets/rwa-rn-tree.js';
import { type RnDump, rnTreeToTree } from '../src/modes/app/structural/adapters/rn-tree.js';
import { compareTrees } from '../src/modes/app/structural/compare.js';
import type { ElementTree, LookSurface, Rect } from '../src/modes/app/structural/types.js';

/**
 * The walker reports the colour the port really paints (a control's skin, a gradient fill), so a wrong one is still a finding.
 * A web button that paints its own box against ports drawn as `Pressable > View` and with expo-linear-gradient, through the
 * walker, the adapter and the check.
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
const comp = (...kids: F[]): F => link({ tag: 0, type: () => null, memoizedProps: {} }, kids);
const raw = (s: string): F => ({ tag: 6, memoizedProps: s });
const FILL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };
const NATIVE = 'ViewManagerAdapter_ExpoLinearGradient';

const BTN = fr(16, 100, 120, 44);
const TEXT = fr(46, 112, 60, 20);
const run = { text: 'Reset', fg: '#ffffff', fontSize: 15, fontWeight: 600 };

/** The original: `<button>` painting its own box (a colour or `image` for a gradient), its text on it. */
function web(bg: string): ElementTree {
  const surface: LookSurface = { rect: BTN, bg, radius: 10, borders: {} };
  return {
    schema: 'rwa.element-tree.v0',
    source: 'web',
    viewport: { w: 384, h: 800, scale: 2 },
    contentTop: 0,
    contentBottom: 800,
    capabilities: { textBox: 'lines', look: true },
    items: [
      {
        id: 'b',
        role: 'button',
        name: 'Reset',
        text: 'Reset',
        rect: BTN,
        depth: 1,
        interactive: true,
        look: { bg, surface, runs: [run], lines: 1, align: 'center', textRect: TEXT },
      },
    ],
  };
}

async function port(...kids: F[]): Promise<ElementTree> {
  const root = host(
    'RCTView',
    { __frame: fr(0, 0, 384, 800), style: { backgroundColor: '#f5f6fb' } },
    host(
      'RCTView',
      { __frame: BTN, accessibilityRole: 'button', accessibilityLabel: 'Reset', accessible: true },
      ...kids,
    ),
  );
  const nodes = await walkHostTree(root, {
    window: { w: 384, h: 800 },
    frameOf: (x) => (x.stateNode as { frame?: Rect } | undefined)?.frame ?? null,
  });
  const dump: RnDump = {
    schema: 'rwa.rn-tree.v0',
    producer: { look: true },
    window: { w: 384, h: 800, scale: 2, fontScale: 1 },
    root: fr(0, 0, 384, 800),
    nodes: nodes as RnDump['nodes'],
  };
  return rnTreeToTree(dump, {
    scale: 2,
    screen: { w: 768, h: 1600 },
    statusBarDp: 0,
    navBarDp: 0,
    origin: { x: 0, y: 0 },
  });
}
const label = () =>
  host(
    'RCTText',
    { __frame: TEXT, style: { color: '#ffffff', fontSize: 15, fontWeight: '600' } },
    raw('Reset'),
  );
const skin = (bg: string, frame = BTN) =>
  host('RCTView', { __frame: frame, style: { backgroundColor: bg, borderRadius: 10 } }, label());
const gradient = (frame = BTN) =>
  host(
    'RCTView',
    { __frame: frame, style: { borderRadius: 10 } },
    comp(host(NATIVE, { __frame: frame, style: FILL })),
    label(),
  );

const boxFindings = async (original: string, ...kids: F[]) =>
  compareTrees(web(original), await port(...kids))
    .findings.filter((f) => f.kind === 'background')
    .map((f) => f.message);

describe('a control skin and a gradient fill against a web button that paints itself', () => {
  it('the same colour: no finding', async () => {
    assert.deepEqual(await boxFindings('#d4eaf9', skin('#d4eaf9')), []);
  });

  it('a skin of the wrong colour is still a finding', async () => {
    const found = await boxFindings('#d4eaf9', skin('#ff0000'));
    assert.equal(found.length, 1, found.join('\n'));
    assert.match(found[0], /#ff0000 in the port, #d4eaf9 in the original/);
  });

  it('a skin 3 dp short on one edge is not the control: the box is reported not painted, as before', async () => {
    const found = await boxFindings('#d4eaf9', skin('#d4eaf9', fr(16, 100, 117, 44)));
    assert.ok(
      found.some((m) => /not painted in the port/.test(m)),
      found.join('\n'),
    );
  });

  it('a gradient against a web gradient: no finding', async () => {
    assert.deepEqual(await boxFindings('image', gradient()), []);
  });

  it('a gradient fill against a web solid colour is still a finding', async () => {
    const found = await boxFindings('#d4eaf9', gradient());
    assert.equal(found.length, 1, found.join('\n'));
    assert.match(found[0], /is a gradient or picture in the port, #d4eaf9 in the original/);
  });

  it('a gradient that has children, or is not the first host child, does not paint the view around it', async () => {
    const withKids = host(
      'RCTView',
      { __frame: BTN, style: { borderRadius: 10 } },
      host(NATIVE, { __frame: BTN, style: FILL }, host('RCTView', { __frame: fr(20, 104, 4, 4) })),
      label(),
    );
    const notFirst = host(
      'RCTView',
      { __frame: BTN, style: { borderRadius: 10 } },
      label(),
      host(NATIVE, { __frame: BTN, style: FILL }),
    );
    for (const view of [withKids, notFirst]) {
      const tree = await port(view);
      const text = tree.items.find((i) => i.text === 'Reset');
      assert.equal(text?.look?.bg, '#f5f6fb', JSON.stringify(text?.look));
    }
  });
});
