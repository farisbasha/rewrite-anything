import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { PNG } from 'pngjs';

import { webCommand } from '../src/modes/app/web-cli.js';

/**
 * #1201: a change inside a step (`changes/<state>.<n>`, written by a flow action with `"changes": true`) that the original showed in
 * both of its captures and the port never did is a failing difference the judge found, not a capture that broke. Anything less certain
 * stays "not captured": the change missing on both sides, one capture of the original only, the port's state failed or not loaded,
 * the port's changes not followed (its `<state>.unfollowed.json` marker, or no `changes/` folder at all).
 */
const item = (text: string) => ({
  id: 'n0',
  role: 'text',
  name: '',
  text,
  rect: { x: 16, y: 16, w: 60, h: 24 },
  depth: 1,
  interactive: false,
  style: { fg: '#000000', bg: '#ffffff', fontSize: 16 },
});
const tree = (texts: string[]) => ({
  schema: 'rwa.element-tree.v0',
  source: 'web',
  viewport: { w: 384, h: 200, scale: 1 },
  contentTop: 0,
  contentBottom: 200,
  items: texts.map(item),
});
const png = PNG.sync.write(
  Object.assign(new PNG({ width: 384, height: 200 }), { data: Buffer.alloc(384 * 200 * 4, 255) }),
);
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-change-missing-'));

/** One side's capture folder: the state `save` (unless `state` says otherwise) and its `changes/`. */
function side(
  name: string,
  o: {
    changes: string[];
    state?: 'loaded' | 'blank' | 'failed' | 'failed-and-loaded' | 'absent' | 'in-changes';
    blankChanges?: boolean;
    unfollowed?: boolean;
    noChangesFolder?: boolean;
  },
): string {
  const d = path.join(root, name);
  const ch = path.join(d, 'changes');
  fs.mkdirSync(o.noChangesFolder ? d : ch, { recursive: true });
  const state = o.state ?? 'loaded';
  if (state === 'loaded' || state === 'blank' || state === 'failed-and-loaded' || state === 'in-changes') {
    const at = state === 'in-changes' ? ch : d;
    fs.writeFileSync(
      path.join(at, 'save.tree.json'),
      JSON.stringify(tree(state === 'blank' ? [] : ['Saved'])),
    );
    fs.writeFileSync(path.join(at, 'save.png'), png);
  }
  if (state === 'failed' || state === 'failed-and-loaded')
    fs.writeFileSync(path.join(d, 'save.failed.json'), JSON.stringify({ state: 'save', error: 'x' }));
  if (o.unfollowed)
    fs.writeFileSync(
      path.join(ch, 'save.unfollowed.json'),
      JSON.stringify({ state: 'save', reasons: ['never-settled'] }),
    );
  for (const c of o.changes) {
    fs.writeFileSync(
      path.join(ch, `${c}.tree.json`),
      JSON.stringify(tree(o.blankChanges ? [] : ['Saving', 'Toast'])),
    );
    fs.writeFileSync(path.join(ch, `${c}.png`), png);
  }
  return ch;
}

async function run(args: string[]) {
  const lines: string[] = [];
  const { log, error } = console;
  console.log = (...a: unknown[]) => void lines.push(a.join(' '));
  console.error = (...a: unknown[]) => void lines.push(a.join(' '));
  const out = path.join(root, 'out.json');
  fs.rmSync(out, { force: true });
  try {
    const code = await webCommand(['compare', ...args, '--out', out]);
    return { code, text: lines.join('\n'), report: JSON.parse(fs.readFileSync(out, 'utf8')) };
  } finally {
    console.log = log;
    console.error = error;
  }
}

const origA = side('orig-a', { changes: ['save.1'] });
const origB = side('orig-b', { changes: ['save.1'] });
const portSame = side('port-same', { changes: ['save.1'] });
const portSkips = side('port-skips', { changes: [] });
const portBlank = side('port-blank', { changes: [], state: 'blank' });
const portFailed = side('port-failed', { changes: [], state: 'failed' });
const portFailedLoaded = side('port-failed-loaded', { changes: [], state: 'failed-and-loaded' });
const portNoState = side('port-no-state', { changes: [], state: 'absent' });
const portStateInChanges = side('port-state-in-changes', { changes: [], state: 'in-changes' });
const portUnfollowed = side('port-unfollowed', { changes: [], unfollowed: true });
const portNoFolder = side('port-no-folder', { changes: [], noChangesFolder: true });
const portExtra = side('port-extra', { changes: ['save.1', 'save.2'] });
const origNone = side('orig-none', { changes: [] });
const origBlankA = side('orig-blank-a', { changes: ['save.1'], blankChanges: true });
const origBlankB = side('orig-blank-b', { changes: ['save.1'], blankChanges: true });
const unnumA = side('orig-unnumbered-a', { changes: ['save-toast'] });
const unnumB = side('orig-unnumbered-b', { changes: ['save-toast'] });
// for the noise disagreement: both noise captures share a change (`keep.1`), so the pixel check can measure their noise
const origKeepA = side('orig-keep-a', { changes: ['save.1', 'keep.1'] });
const origKeepB = side('orig-keep-b', { changes: ['keep.1'] });
const notChanges = path.join(root, 'plain');
fs.mkdirSync(notChanges);

for (const mode of [[], ['--pixel']] as string[][]) {
  describe(`rwa web compare ${mode.join(' ')}: a change inside a step the port never shows`, () => {
    const notCaptured = (st: { notCaptured?: boolean; changeMissing?: string }) => {
      assert.equal(st.notCaptured, true);
      assert.equal(st.changeMissing, undefined);
    };

    it('passes when both sides show the change', async () => {
      const r = await run([origA, portSame, '--noise', `${origA},${origB}`, ...mode]);
      assert.equal(r.code, 0, r.text);
      assert.equal(r.report.states['save.1'].verdict, 'pass');
    });

    it('fails as a judged difference (caught), not as "not captured", when the port loaded its state and skipped the change', async () => {
      const r = await run([origA, portSkips, '--noise', `${origA},${origB}`, ...mode]);
      assert.equal(r.code, 1, r.text);
      const st = r.report.states['save.1'];
      assert.equal(st.verdict, 'fail');
      assert.equal(st.notCaptured, undefined);
      assert.equal(st.changeMissing, 'port');
      if (mode.length === 0) assert.equal(st.findings[0].kind, 'change-missing');
      const message = mode.length ? st.reasons[0] : st.findings[0].message;
      assert.match(message, /the port has no change numbered 1 of state "save" \(it showed fewer changes/);
    });

    it('stays "not captured" without a second capture of the original (no --noise)', async () => {
      const r = await run([origA, portSkips, ...mode]);
      assert.equal(r.code, 1, r.text);
      notCaptured(r.report.states['save.1']);
    });

    for (const [what, port] of [
      ['the port did not load its state (blank page)', portBlank],
      ['the port failed to reach its state', portFailed],
      ['the port failed its state, even with a loaded tree beside it', portFailedLoaded],
      ['the port has no capture of the state', portNoState],
      ['the port has its state only inside changes/, not next to it', portStateInChanges],
      ['the port did not follow the changes of the state (its marker)', portUnfollowed],
      ['the port has no changes/ folder', portNoFolder],
    ] as const)
      it(`stays "not captured" when ${what}`, async () => {
        const r = await run([origA, port, '--noise', `${origA},${origB}`, ...mode]);
        assert.equal(r.code, 1, r.text);
        notCaptured(r.report.states['save.1']);
      });

    it('stays "not captured" when the change is missing on both sides', async () => {
      // no noise pair here: two empty folders have no state to measure noise on (the pixel check refuses such a pair)
      const r = await run([origNone, portSkips, '--state', 'save.1', ...mode]);
      assert.equal(r.code, 1, r.text);
      notCaptured(r.report.states['save.1']);
    });

    it('stays "not captured" when the original captured twice does not agree on the change (noise)', async () => {
      const r = await run([origKeepA, portSkips, '--noise', `${origKeepA},${origKeepB}`, ...mode]);
      assert.equal(r.code, 1, r.text);
      notCaptured(r.report.states['save.1']);
    });

    it('stays "not captured" when the change of the original shows nothing (a blank capture)', async () => {
      const r = await run([origBlankA, portSkips, '--noise', `${origBlankA},${origBlankB}`, ...mode]);
      assert.equal(r.code, 1, r.text);
      notCaptured(r.report.states['save.1']);
    });

    it('stays "not captured" for a name that is not <state>.<n>', async () => {
      const r = await run([unnumA, portSkips, '--noise', `${unnumA},${unnumB}`, ...mode]);
      assert.equal(r.code, 1, r.text);
      notCaptured(r.report.states['save-toast']);
    });

    it('stays "not captured" for an extra change on the port (a change the original lacks is not judged here)', async () => {
      const r = await run([origA, portExtra, '--noise', `${origA},${origB}`, ...mode]);
      assert.equal(r.code, 1, r.text);
      assert.equal(r.report.states['save.1'].verdict, 'pass');
      notCaptured(r.report.states['save.2']);
    });

    it('stays "not captured" for folders that are not changes/ folders', async () => {
      const plainOrig = path.join(root, `plain-orig${mode.length}`);
      const plainOrigB = path.join(root, `plain-orig-b${mode.length}`);
      fs.cpSync(origA, plainOrig, { recursive: true });
      fs.cpSync(origB, plainOrigB, { recursive: true });
      const r = await run([plainOrig, notChanges, '--noise', `${plainOrig},${plainOrigB}`, ...mode]);
      notCaptured(r.report.states['save.1']);
    });
  });
}
