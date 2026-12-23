import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { compareTrees } from '../src/modes/app/structural/compare.js';
import type { ElementTree, TreeItem } from '../src/modes/app/structural/types.js';

/**
 * Two web trees from the same browser: a heading keeps its level (#988). styled-components-to-tailwind, planted defect
 * `as-prop-dropped` (run 51242018971): the Features title rendered as <h1> instead of <h2> with the same classes, so it looked the
 * same, sat in the same place, and passed structure, pixels and console.
 */
let n = 0;
const text = (over: Partial<TreeItem>): TreeItem => ({
  id: `t${n++}`,
  role: 'heading',
  name: 'Features',
  text: 'Features',
  rect: { x: 40, y: 200, w: 300, h: 40 },
  depth: 2,
  interactive: false,
  ...over,
});
const tree = (h: TreeItem, source: ElementTree['source'] = 'web'): ElementTree => ({
  schema: 'rwa.element-tree.v0',
  source,
  viewport: { w: 1280, h: 800, scale: 1 },
  contentTop: 0,
  contentBottom: 800,
  items: [text({ role: 'text', name: '', text: 'Build faster', rect: { x: 40, y: 100, w: 300, h: 24 } }), h],
});
const roleFindings = (a: TreeItem, b: TreeItem, source: ElementTree['source'] = 'web') =>
  compareTrees(tree(a, source), tree(b, source)).findings.filter((f) => f.kind === 'role');

describe('same-browser compare: heading level', () => {
  it('fails an h2 rendered as h1 with the same look (tag only, as recorded before `level`)', () => {
    const fs = roleFindings(text({ kind: 'h2' }), text({ kind: 'h1' }));
    assert.equal(fs.length, 1);
    assert.match(
      fs[0].message,
      /"Features" is a level 2 heading in the original and a level 1 heading in the port/,
    );
    assert.match(fs[0].hint ?? '', /<h2>/);
  });

  it('reads `level` first (aria-level on a role="heading" element)', () => {
    assert.equal(roleFindings(text({ kind: 'div', level: 3 }), text({ kind: 'h3' })).length, 0);
    assert.equal(roleFindings(text({ kind: 'h2', level: 2 }), text({ kind: 'div', level: 4 })).length, 1);
  });

  it('fails a heading that became plain text, and plain text that became a heading', () => {
    const plain = text({ role: 'text', name: '', kind: 'p' });
    const fs = roleFindings(text({ kind: 'h2' }), plain);
    assert.equal(fs.length, 1);
    assert.match(fs[0].message, /is a level 2 heading in the original and not a heading in the port/);
    assert.equal(roleFindings(plain, text({ kind: 'h2' })).length, 1);
  });

  it('passes the same level, and does not guess a level it cannot read', () => {
    assert.equal(roleFindings(text({ kind: 'h2' }), text({ kind: 'h2' })).length, 0);
    assert.equal(roleFindings(text({}), text({ kind: 'h1' })).length, 0);
  });

  it('is a web-to-web check only (a native tree has no heading level)', () => {
    assert.equal(roleFindings(text({ kind: 'h2' }), text({ kind: 'h1' }), 'ios').length, 0);
  });
});
