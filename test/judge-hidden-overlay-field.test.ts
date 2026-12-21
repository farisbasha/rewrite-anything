import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fieldTexts } from '../src/modes/app/drivers/android/field-texts.js';
import { compareTrees, hiddenLabels, normalise } from '../src/modes/app/structural/compare.js';
import { type ElementTree, TREE_SCHEMA, type TreeItem } from '../src/modes/app/structural/types.js';

// Three faults of run 50702843977 (Finora, thirteenth web-to-Expo sample), issue #838.

const tree = (items: TreeItem[], source = 'react-native-tree'): ElementTree => ({
  schema: TREE_SCHEMA,
  source,
  viewport: { w: 384, h: 808, scale: 2.8125 },
  contentTop: 0,
  contentBottom: 808,
  items,
});
let n = 0;
const item = (p: Partial<TreeItem> & Pick<TreeItem, 'role' | 'rect' | 'depth'>): TreeItem => ({
  id: `n${n++}`,
  name: '',
  text: '',
  interactive: false,
  ...p,
});

describe('hidden labels: an aria-hidden text is neither seen nor read', () => {
  const r = { x: 0, y: -20000, w: 13, h: 16 };
  it('skips a visually hidden text that is aria-hidden (a chart library measuring span)', () => {
    const t = tree(
      [item({ role: 'text', text: '₹0', rect: r, depth: 1, hidden: true, visuallyHidden: true })],
      'web',
    );
    assert.deepEqual(hiddenLabels(t), []);
  });
  it('still asks for a screen-reader-only text that is not aria-hidden (sr-only)', () => {
    const t = tree(
      [item({ role: 'text', text: 'Close menu', rect: r, depth: 1, visuallyHidden: true })],
      'web',
    );
    assert.deepEqual(hiddenLabels(t), ['Close menu']);
  });
});

describe('a text in a control: the control it is in, not the smallest one over it', () => {
  // the page's full-width button, its text, then a dialog whose smaller button lies over the page button's text
  const page = () => [
    item({
      role: 'button',
      name: 'Add Transaction',
      interactive: true,
      rect: { x: 16, y: 225, w: 352, h: 38 },
      depth: 9,
    }),
    item({
      role: 'text',
      text: 'Add Transaction',
      rect: { x: 148, y: 233, w: 112, h: 20 },
      depth: 10,
      look: { inControl: true },
    }),
  ];
  const overlay = () => [
    item({
      role: 'button',
      name: 'Income',
      interactive: true,
      rect: { x: 196, y: 232, w: 167, h: 40 },
      depth: 12,
    }),
    item({
      role: 'text',
      text: 'Income',
      rect: { x: 266, y: 241, w: 50, h: 20 },
      depth: 13,
      look: { inControl: true },
    }),
  ];
  const innerOf = (items: TreeItem[], label: string) =>
    normalise(tree(items), [], undefined, false, false, true)
      .find((x) => x.kind === 'control' && x.label === label)
      ?.inner?.map((x) => x.label);

  it('gives the page button its own text under a dialog', () => {
    const items = [...page(), ...overlay()];
    assert.deepEqual(innerOf(items, 'Add Transaction'), ['Add Transaction']);
    assert.deepEqual(innerOf(items, 'Income'), ['Income']);
  });
  it('gives a text inside the smaller control to that control', () => {
    // the smaller control is the text's parent: geometry and the tree agree
    const items = [...overlay(), ...page().slice(0, 1)];
    assert.deepEqual(innerOf(items, 'Income'), ['Income']);
  });
  it('falls back to the smallest control when the tree does not say (the text is no child of either)', () => {
    const [pb, pt] = page();
    const [ob] = overlay();
    const items = [pb, ob, { ...pt, depth: 1 }];
    assert.deepEqual(innerOf(items, 'Income'), ['Add Transaction']);
  });
});

describe('field texts from the screen: a name or a placeholder is not a value', () => {
  const field = (name: string, placeholder?: string): TreeItem =>
    item({
      role: 'textbox',
      name,
      interactive: true,
      rect: { x: 16, y: 345, w: 170, h: 38 },
      depth: 5,
      look: {
        value: '',
        runs: [{ text: '' }],
        ...(placeholder ? { placeholder: { text: placeholder } } : {}),
      },
    });
  const screen = (text: string) =>
    tree(
      [item({ role: 'textbox', name: text, text, rect: { x: 16, y: 345, w: 170, h: 38 }, depth: 1 })],
      'android-uiautomator',
    );

  it('leaves an empty labelled field empty when the screen shows its name', () => {
    const t = tree([field('From')]);
    fieldTexts(t, screen('From'));
    assert.equal(t.items[0].text, '');
    assert.equal(t.items[0].look?.value, '');
  });
  it('leaves an empty field empty when the screen shows its placeholder', () => {
    const t = tree([field('Search', 'Description, category')]);
    fieldTexts(t, screen('Description, category'));
    assert.equal(t.items[0].text, '');
  });
  it('still takes what was typed into an uncontrolled field', () => {
    const t = tree([field('Search', 'Description, category')]);
    fieldTexts(t, screen('zzzz'));
    assert.equal(t.items[0].text, 'zzzz');
    assert.equal(t.items[0].look?.value, 'zzzz');
    assert.equal(t.items[0].look?.valueFrom, 'screen');
  });
});

// Through the check, both sides: what the fixes must not hide (a real label the port drops, a text really missing under an overlay).
describe('through the check: real losses are still findings', () => {
  const PAGE = { x: 16, y: 225, w: 352, h: 38 };
  const PAGE_T = { x: 148, y: 233, w: 112, h: 20 };
  const INC = { x: 196, y: 232, w: 167, h: 40 };
  const INC_T = { x: 266, y: 241, w: 50, h: 20 };
  const run = (text: string) => ({ text, fg: '#101828', fontSize: 14, fontWeight: 500 });
  const web = (extra: TreeItem[] = []): ElementTree => ({
    ...tree(
      [
        item({
          role: 'button',
          name: 'Add Transaction',
          text: 'Add Transaction',
          interactive: true,
          rect: PAGE,
          depth: 3,
          look: { runs: [run('Add Transaction')], textRect: PAGE_T },
        }),
        item({
          role: 'button',
          name: 'Income',
          text: 'Income',
          interactive: true,
          rect: INC,
          depth: 6,
          look: { runs: [run('Income')], textRect: INC_T },
        }),
        ...extra,
      ],
      'web',
    ),
    capabilities: { textBox: 'lines', look: true },
  });
  const port = (pageText: boolean, extra: TreeItem[] = []): ElementTree => ({
    ...tree([
      item({ role: 'button', name: 'Add Transaction', interactive: true, rect: PAGE, depth: 9 }),
      ...(pageText
        ? [
            item({
              role: 'text',
              text: 'Add Transaction',
              rect: PAGE_T,
              depth: 10,
              look: { inControl: true, runs: [run('Add Transaction')] },
            }),
          ]
        : []),
      item({ role: 'button', name: 'Income', interactive: true, rect: INC, depth: 12 }),
      item({
        role: 'text',
        text: 'Income',
        rect: INC_T,
        depth: 13,
        look: { inControl: true, runs: [run('Income')] },
      }),
      ...extra,
    ]),
    capabilities: { textBox: 'lines', look: true },
  });
  const about = (r: ReturnType<typeof compareTrees>, re: RegExp) =>
    r.findings.filter((f) => re.test(f.message)).map((f) => f.message);

  it('a page button with its text under a dialog: no finding about either text', () => {
    assert.deepEqual(about(compareTrees(web(), port(true)), /Add Transaction|Income/), []);
  });
  it('a page button whose text the port does not draw, under a dialog: still a finding', () => {
    const found = about(compareTrees(web(), port(false)), /text "Add Transaction"/);
    assert.ok(found.length >= 1, 'no finding for the missing text');
  });
  it('a screen-reader-only label the port drops: still a finding', () => {
    const sr = item({
      role: 'text',
      text: 'Close menu',
      rect: { x: 0, y: 0, w: 1, h: 1 },
      depth: 2,
      visuallyHidden: true,
    });
    assert.deepEqual(about(compareTrees(web([sr]), port(true)), /accessibility label/), [
      'accessibility label "Close menu" (visually hidden in the original) is not in the port',
    ]);
  });
  it('an aria-hidden text that is seen (not visually hidden) and dropped by the port: still a finding', () => {
    const seen = item({
      role: 'text',
      text: 'Updated today',
      rect: { x: 16, y: 400, w: 120, h: 20 },
      depth: 2,
      hidden: true,
    });
    assert.ok(
      about(compareTrees(web([seen]), port(true)), /Updated today/).length >= 1,
      'no finding for the dropped text',
    );
  });
});

// Through the capture step and the check: a field whose typed value really differs is still a finding (C must not hide it).
describe('through the check: a typed value that differs is still a finding', () => {
  const R = { x: 16, y: 345, w: 170, h: 38 };
  const run = (text: string) => ({ text, fg: '#101828', fontSize: 14, fontWeight: 400 });
  const web = (name: string, value: string): ElementTree => ({
    ...tree(
      [
        item({
          role: 'textbox',
          name,
          text: value,
          interactive: true,
          rect: R,
          depth: 3,
          look: { value, runs: [run(value)], placeholder: { text: 'Description, category' } },
        }),
      ],
      'web',
    ),
    capabilities: { textBox: 'lines', look: true },
  });
  /** The port's in-app tree (the field is uncontrolled: empty there) after the capture reads the screen's text for it. */
  const port = (name: string, onScreen: string): ElementTree => {
    const t: ElementTree = {
      ...tree([
        item({
          role: 'textbox',
          name,
          interactive: true,
          rect: R,
          depth: 5,
          look: { value: '', runs: [run('')], placeholder: { text: 'Description, category' } },
        }),
      ]),
      capabilities: { textBox: 'lines', look: true },
    };
    fieldTexts(
      t,
      tree([item({ role: 'textbox', name, text: onScreen, rect: R, depth: 1 })], 'android-uiautomator'),
    );
    return t;
  };
  const fieldMsgs = (r: ReturnType<typeof compareTrees>) =>
    r.findings.filter((f) => /^field /.test(f.message)).map((f) => f.message);

  it('the same typed value: no field finding', () => {
    assert.deepEqual(fieldMsgs(compareTrees(web('Search', 'coffee'), port('Search', 'coffee'))), []);
  });
  it('a different typed value: still a finding', () => {
    assert.deepEqual(fieldMsgs(compareTrees(web('Search', 'coffee'), port('Search', 'coffe'))), [
      'field "Search" shows "coffe" in the port, "coffee" in the original',
    ]);
  });
  it('a typed value equal to the field name is read as empty: a finding, never a hidden one (the known limit of the rule)', () => {
    // uiautomator gives an empty EditText its content description as text, so the capture cannot tell typed "From" from an empty
    // field named "From"; it reads it as empty, and the check reports the field rather than passing it
    // (the original's field, whose name equals its value, is keyed as unnamed: compare.ts, #756)
    const r = compareTrees(web('From', 'From'), port('From', 'From'));
    assert.deepEqual(
      r.findings.map((f) => f.message),
      [
        'textbox "" is in the original but not in the port',
        'textbox "From" is in the port but not in the original',
      ],
    );
  });
});
