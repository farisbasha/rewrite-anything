import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { compareTrees } from '../src/modes/app/structural/compare.js';
import type { ElementTree, ItemLook, TreeItem } from '../src/modes/app/structural/types.js';

/**
 * Two web trees from the same browser: a field matched by its accessible name is compared on its current value, an empty value on
 * one side included. Planted defect `comment-not-emptied` (class-components-to-hooks, run 51174650281): the port left the comment
 * box filled after the post, the original emptied it, and the structure check passed with 23 of 23 matched because the value was
 * only compared when both sides had one.
 */
let n = 0;
const field = (text: string, look?: ItemLook, kind = 'textarea'): TreeItem => ({
  id: `f${n++}`,
  role: 'textbox',
  name: 'Write a comment...',
  text,
  rect: { x: 10, y: 100, w: 300, h: 80 },
  depth: 2,
  interactive: true,
  kind,
  ...(look ? { look } : {}),
});
const heading = (): TreeItem => ({
  id: `h${n++}`,
  role: 'heading',
  name: 'Comments',
  text: 'Comments',
  rect: { x: 10, y: 20, w: 200, h: 30 },
  depth: 1,
  interactive: false,
});
const tree = (f: TreeItem): ElementTree => ({
  schema: 'rwa.element-tree.v0',
  source: 'web',
  viewport: { w: 1280, h: 800, scale: 1 },
  contentTop: 0,
  contentBottom: 800,
  items: [heading(), f],
});
const valueFindings = (a: TreeItem, b: TreeItem) =>
  compareTrees(tree(a), tree(b)).findings.filter((f) => f.kind === 'text');

describe('same-browser compare: the current value of a field', () => {
  it('fails a field the port leaves filled where the original emptied it', () => {
    const fs = valueFindings(field(''), field('Great article'));
    assert.equal(fs.length, 1);
    assert.match(
      fs[0].message,
      /field "Write a comment\.\.\." holds "Great article" in the port, nothing in the original/,
    );
  });

  it('fails a field the port empties where the original keeps its value', () => {
    const fs = valueFindings(field('Great article'), field(''));
    assert.equal(fs.length, 1);
    assert.match(fs[0].message, /holds nothing in the port, "Great article" in the original/);
  });

  it('fails two different values, and passes equal ones (empty included)', () => {
    assert.equal(valueFindings(field('a'), field('b')).length, 1);
    assert.equal(valueFindings(field('same'), field('same')).length, 0);
    assert.equal(valueFindings(field(''), field('')).length, 0);
    assert.equal(valueFindings(field(' two  words '), field('two words')).length, 0);
  });

  it('reads the value of a select from look.value, where its text is empty', () => {
    const sel = (v: string) => field('', { value: v }, 'select');
    assert.equal(valueFindings(sel('Draft'), sel('Draft')).length, 0);
    const fs = valueFindings(sel('Draft'), sel('Published'));
    assert.equal(fs.length, 1);
    assert.match(fs[0].message, /holds "Published" in the port, "Draft" in the original/);
  });

  it('never quotes a value the driver keeps out of look (a password)', () => {
    const pw = (v: string) => field(v, { runs: [] }, 'input');
    const fs = valueFindings(pw(''), pw('hunter2'));
    assert.equal(fs.length, 1);
    assert.doesNotMatch(fs[0].message, /hunter2/);
    assert.match(fs[0].message, /holds a value in the port, nothing in the original/);
  });

  it('keeps a button compared on its text only when both sides have one', () => {
    const btn = (text: string): TreeItem => ({
      ...field(text),
      role: 'button',
      name: 'Post Comment',
      kind: 'button',
    });
    assert.equal(valueFindings(btn(''), btn('Post Comment')).length, 0);
  });
});
