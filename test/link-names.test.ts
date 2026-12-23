import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { findChrome, PROFILES, serveStatic, WebSession } from '../src/modes/app/drivers/web/capture.js';

/**
 * The name of a link or button from its content follows Chrome's accessibility tree (#961): an <img> inside adds its alt (aria-label
 * first, nothing for alt="" or role=presentation), and a <noscript> adds nothing while scripting is on (its content is the raw source
 * of the fallback, never rendered). gatsby-to-astro run 51205082803: the original's avatar link was named by the HTML source of its
 * <noscript> picture, the port's link (one <img alt="John Doe">) was named "". With scripting off the browser renders the
 * <noscript> content, and the name follows what Chrome says then too.
 */
const repo = path.resolve(import.meta.dirname, '../..');
const chrome = (() => {
  try {
    return findChrome();
  } catch {
    return null;
  }
})();
const ids = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'b1', 'l7'];

type Send = (m: string, p?: object) => Promise<Record<string, unknown>>;
type DomNode = { backendNodeId: number; attributes?: string[]; children?: DomNode[] };

/** Chrome's own accessible name of every element with an id, from its accessibility tree. */
async function chromeNames(send: Send): Promise<Map<string, string>> {
  const ax = (await send('Accessibility.getFullAXTree', {})) as {
    nodes: { backendDOMNodeId?: number; name?: { value: string } }[];
  };
  const dom = (await send('DOM.getDocument', { depth: -1, pierce: true })) as { root: DomNode };
  const byId = new Map<number, string>();
  const walk = (n: DomNode) => {
    const i = n.attributes?.indexOf('id') ?? -1;
    if (n.attributes && i >= 0) byId.set(n.backendNodeId, n.attributes[i + 1]);
    for (const k of n.children ?? []) walk(k);
  };
  walk(dom.root);
  const out = new Map<string, string>();
  for (const n of ax.nodes) {
    const id = n.backendDOMNodeId !== undefined ? byId.get(n.backendDOMNodeId) : undefined;
    if (id && n.name) out.set(id, n.name.value);
  }
  return out;
}

async function namesOf(scripting: boolean): Promise<{ ours: string[]; chrome: string[] }> {
  const srv = await serveStatic(path.join(repo, 'test/fixtures/web'));
  try {
    const s = await WebSession.open({ profile: PROFILES['desktop-1280'] });
    try {
      const send = (s as unknown as { send: Send }).send.bind(s);
      await s.goto(`${srv.url}/link-names.html`);
      let tree: Awaited<ReturnType<WebSession['tree']>>;
      if (scripting) tree = await s.tree();
      else {
        // the driver's own no-script capture: the same address loaded again with scripts off
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-link-names-'));
        try {
          tree = await s.captureWithoutJs(path.join(dir, 'nojs'));
        } finally {
          fs.rmSync(dir, { recursive: true, force: true });
        }
      }
      const ours = tree.items.filter((i) => i.role === 'link' || i.role === 'button').map((i) => i.name);
      const names = await chromeNames(send);
      // Chrome keeps the white space around a name (" Home" after an image with alt=""); the tree collapses it
      const collapse = (t: string) => t.replace(/\s+/g, ' ').trim();
      return { ours, chrome: ids.map((id) => collapse(names.get(id) ?? '')) };
    } finally {
      await s.close();
    }
  } finally {
    await srv.close();
  }
}

describe('link and button names from content follow Chrome', {
  skip: chrome ? false : 'Chrome not installed',
}, () => {
  it('scripting on: img alt counts, noscript content does not', async () => {
    const { ours, chrome } = await namesOf(true);
    assert.deepEqual(ours, chrome);
    assert.deepEqual(ours, [
      'John Doe',
      'John Doe',
      'Read the post now',
      'Home',
      'About',
      'Profile',
      'Close',
      'Plain',
    ]);
  });

  it('scripting off: the rendered noscript content counts, as Chrome says', async () => {
    const { ours, chrome } = await namesOf(false);
    assert.deepEqual(ours, chrome);
    assert.equal(ours[0], 'John Doe John Doe');
    assert.equal(ours[7], 'Plain fallback');
  });
});
