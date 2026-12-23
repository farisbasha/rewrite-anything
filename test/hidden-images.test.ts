import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';

import { findChrome, PROFILES, serveStatic, WebSession } from '../src/modes/app/drivers/web/capture.js';
import { compareTrees } from '../src/modes/app/structural/compare.js';
import { type ElementTree, TREE_SCHEMA, type TreeItem } from '../src/modes/app/structural/types.js';

/**
 * An image is an image item of the structural check only when Chrome's accessibility tree has it (the follow-up of #961/#971 for
 * images). GatsbyImage draws a sizer <img aria-hidden="true" role="presentation" alt=""> next to the real picture: gatsby-to-astro
 * counted it as a second image and paired the port's one image with it ("image missing", "image (no name) is named John Doe").
 * The driver marks such an image `axIgnored`; which images those are is checked here against Chrome's own tree.
 */
const repo = path.resolve(import.meta.dirname, '../..');
const chrome = (() => {
  try {
    return findChrome();
  } catch {
    return null;
  }
})();
const ids = Array.from({ length: 21 }, (_, i) => `i${i + 1}`);

type Send = (m: string, p?: object) => Promise<Record<string, unknown>>;
type DomNode = { backendNodeId: number; attributes?: string[]; children?: DomNode[] };
type AxNode = { backendDOMNodeId?: number; ignored?: boolean; role?: { value: string } };

/** For every fixture id: does Chrome's accessibility tree expose the element (not ignored, not role none/generic)? */
async function chromeExposed(send: Send): Promise<Map<string, boolean>> {
  const ax = (await send('Accessibility.getFullAXTree', {})) as { nodes: AxNode[] };
  const dom = (await send('DOM.getDocument', { depth: -1, pierce: true })) as { root: DomNode };
  const byId = new Map<number, string>();
  const walk = (n: DomNode) => {
    const i = n.attributes?.indexOf('id') ?? -1;
    if (n.attributes && i >= 0) byId.set(n.backendNodeId, n.attributes[i + 1]);
    for (const k of n.children ?? []) walk(k);
  };
  walk(dom.root);
  const out = new Map<string, boolean>();
  for (const n of ax.nodes) {
    const id = n.backendDOMNodeId !== undefined ? byId.get(n.backendDOMNodeId) : undefined;
    if (!id) continue;
    const role = n.role?.value ?? '';
    out.set(
      id,
      !n.ignored && role !== 'none' && role !== 'presentation' && role !== 'generic' && role !== '',
    );
  }
  return out;
}

describe('images out of the accessibility tree follow Chrome', {
  skip: chrome ? false : 'Chrome not installed',
}, () => {
  it('marks axIgnored exactly the images Chrome leaves out', async () => {
    const srv = await serveStatic(path.join(repo, 'test/fixtures/web'));
    try {
      const s = await WebSession.open({ profile: PROFILES['desktop-1280'] });
      try {
        const send = (s as unknown as { send: Send }).send.bind(s);
        await s.goto(`${srv.url}/hidden-images.html`);
        const tree = await s.tree();
        // each fixture element by its box: tree items carry no DOM id
        const r = (await send('Runtime.evaluate', {
          returnByValue: true,
          expression: `JSON.stringify(${JSON.stringify(ids)}.map((id) => { const b = document.getElementById(id).getBoundingClientRect(); return [id, Math.round(b.x), Math.round(b.y)]; }))`,
        })) as { result: { value: string } };
        const at = JSON.parse(r.result.value) as [string, number, number][];
        const images = tree.items.filter((i) => i.role === 'image');
        const ours = at.map(([id, x, y]) => {
          const it = images.find((i) => Math.round(i.rect.x) === x && Math.round(i.rect.y) === y);
          assert.ok(it, `${id} is an image item of the tree`);
          return `${id}:${it.axIgnored ? 'out' : 'in'}`;
        });
        const exposed = await chromeExposed(send);
        const theirs = ids.map((id) => `${id}:${exposed.get(id) ? 'in' : 'out'}`);
        assert.deepEqual(ours, theirs);
        // the GatsbyImage sizer is out, the picture next to it is in
        assert.equal(ours[0], 'i1:out');
        assert.equal(ours[1], 'i2:in');
      } finally {
        await s.close();
      }
    } finally {
      await srv.close();
    }
  });
});

const img = (id: string, x: number, name: string, extra: Partial<TreeItem> = {}): TreeItem => ({
  id,
  role: 'image',
  name,
  text: '',
  rect: { x, y: 40, w: 64, h: 64 },
  depth: 2,
  interactive: false,
  kind: 'img',
  ...extra,
});
const tree = (items: TreeItem[]): ElementTree => ({
  schema: TREE_SCHEMA,
  source: 'web',
  viewport: { w: 400, h: 800, scale: 1 },
  contentTop: 0,
  contentBottom: 800,
  items,
});

describe('the structural check counts only images in the accessibility tree', () => {
  it('a GatsbyImage sizer next to the picture is not a second image', () => {
    const ref = tree([img('n0', 100, '', { axIgnored: true, hidden: true }), img('n1', 100, 'John Doe')]);
    const cand = tree([img('n0', 100, 'John Doe')]);
    const res = compareTrees(ref, cand);
    const imageFindings = res.findings.filter((f) => /image/.test(f.message));
    assert.deepEqual(imageFindings, []);
  });

  it('an image the port leaves out is still missing, and a changed name still found', () => {
    const ref = tree([img('n0', 100, 'John Doe'), img('n1', 250, 'Logo')]);
    const cand = tree([img('n0', 100, 'Jane Doe')]);
    const msgs = compareTrees(ref, cand).findings.map((f) => f.message);
    assert.ok(
      msgs.some((m) =>
        /image .* in the original but not in the port|image is in the original but not/.test(m),
      ),
      msgs.join('\n'),
    );
    assert.ok(
      msgs.some((m) => /named "Jane Doe"/.test(m)),
      msgs.join('\n'),
    );
  });

  it('a named image the port turns into alt="" is missing from the port', () => {
    const ref = tree([img('n0', 100, 'John Doe')]);
    const cand = tree([img('n0', 100, '', { axIgnored: true })]);
    const msgs = compareTrees(ref, cand).findings.map((f) => f.message);
    assert.ok(
      msgs.some((m) => /is in the original but not in the port/.test(m)),
      msgs.join('\n'),
    );
  });
});
