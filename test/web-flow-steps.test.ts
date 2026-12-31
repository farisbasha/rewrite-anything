import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { DEFAULT_DETERMINISM, determinismScript, findChrome } from '../src/modes/app/drivers/web/capture.js';
import { captureFlow, type Flow, loadFlow, type StepsFile } from '../src/modes/app/drivers/web/flow.js';

const haveChrome = (() => {
  try {
    return Boolean(findChrome());
  } catch {
    return false;
  }
})();
const chrome = { skip: haveChrome ? false : 'no Chrome on this machine', timeout: 180_000 };

/** Captures a page with a flow of one state, `s`, and gives back its readings. */
async function steps(html: string, actions: Flow['states'][0]['actions']) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-steps-'));
  try {
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    const out = path.join(dir, 'out');
    const warnings: string[] = [];
    const trees = await captureFlow({
      target: dir,
      outDir: out,
      device: 'desktop-1280',
      flow: { states: [{ name: 's', actions }] },
      warn: (m) => warnings.push(m),
    });
    const file = JSON.parse(fs.readFileSync(path.join(out, 's.steps.json'), 'utf8')) as StepsFile;
    return { file, warnings, texts: trees.s.items.map((i) => i.text).filter(Boolean) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const first = (f: StepsFile, selector: string, run = 0) =>
  f.runs[run].reads.find((r) => r.selector === selector)?.first;

// A search box with a debounce that checks the clock when its timer fires and re-arms itself when too little time has passed, as
// lodash's does, and a counter on an interval that starts when the page loads.
const search = (
  debounce: number,
) => `<!doctype html><title>t</title><input id="q"><p id="results"></p><p id="ticks">0</p>
<script>
const results = document.getElementById('results');
let last = 0, timer;
const check = () => {
  const left = ${debounce} - (Date.now() - last);
  if (left > 0) { timer = setTimeout(check, left); return; }
  timer = undefined;
  results.textContent = 'results for ' + document.getElementById('q').value;
};
document.getElementById('q').addEventListener('input', () => {
  last = Date.now();
  if (!timer) timer = setTimeout(check, ${debounce});
});
let n = 0;
setInterval(() => { document.getElementById('ticks').textContent = String(++n); }, 100);
</script>`;

const typed = {
  keys: { selector: '#q', text: 'ab' },
  steps: { ms: 25, count: 24, read: ['#results', '#ticks'] },
};

describe('web flow: stepped timers (Chrome)', () => {
  it('lands on the same step every time, and on another one when the debounce changes', chrome, async () => {
    const [a, b, c, slower] = await Promise.all([
      steps(search(300), [typed]),
      steps(search(300), [typed]),
      steps(search(300), [typed]),
      steps(search(500), [typed]),
    ]);
    assert.equal(first(a.file, '#results'), 12); // 300 ms / 25 ms
    assert.equal(first(slower.file, '#results'), 20); // 500 ms / 25 ms
    // the interval was running before the action: it counts from its whole period, so its ticks land on the same steps too
    const ticks = a.file.runs[0].reads[1].changes.map((x) => x.step);
    assert.deepEqual(ticks, [4, 8, 12, 16, 20, 24]);
    const readings = (f: StepsFile) =>
      f.runs[0].reads.map((r) => ({ first: r.first, steps: r.changes.map((x) => x.step) }));
    assert.deepEqual(readings(b.file), readings(a.file));
    assert.deepEqual(readings(c.file), readings(a.file));
    // the state's own capture is taken after the steps, as without the option
    assert.ok(a.texts.includes('results for ab'), a.texts.join(' | '));
  });

  it('fires the timers due inside one step in order, each at its own time', chrome, async () => {
    const { file } = await steps(
      `<!doctype html><title>t</title><button id="go">Go</button><p id="log"></p><p id="late"></p>
<script>
const log = (s) => { document.getElementById('log').textContent += s + '@' + (Date.now() - t0) + ' '; };
let t0 = 0;
document.getElementById('go').onclick = () => {
  t0 = Date.now();
  setTimeout(() => log('c'), 90);
  setTimeout(() => { log('a'); setTimeout(() => log('b'), 20); }, 60);
  // set by a timer that is due inside step 1, due itself at 110 ms: step 2, not step 3
  setTimeout(() => setTimeout(() => { document.getElementById('late').textContent = 'late'; }, 100), 10);
};
</script>`,
      [{ tap: 'Go', steps: { ms: 100, count: 3, read: ['#log', '#late'] } }],
    );
    assert.deepEqual(file.runs[0].reads[0].changes, [{ step: 1, text: ['a@60 b@80 c@90'] }]);
    assert.equal(first(file, '#late'), 2);
  });

  it(
    'reads after 0 ms timeouts, a string handler and two frames, and sees text that is shown or hidden',
    chrome,
    async () => {
      const { file, warnings } = await steps(
        `<!doctype html><title>t</title><button id="go">Go</button><p id="now"></p><p id="zero"></p><p id="frame"></p><p id="toast" style="display:none">Saved</p>
<script>
const set = (id, s) => { document.getElementById(id).textContent = s; };
document.getElementById('go').onclick = () => {
  set('now', 'at once');
  setTimeout(() => {
    setTimeout(() => setTimeout("set('zero', 'done')", 0), 0);
    requestAnimationFrame(() => requestAnimationFrame(() => set('frame', 'done')));
    document.getElementById('toast').style.display = '';
  }, 50);
  setTimeout(() => { document.getElementById('toast').style.display = 'none'; }, 150);
};
</script>`,
        [{ tap: 'Go', steps: { ms: 50, count: 4, read: ['#now', '#zero', '#frame', '#toast', '#typo'] } }],
      );
      assert.equal(first(file, '#now'), 0);
      assert.equal(first(file, '#zero'), 1);
      assert.equal(first(file, '#frame'), 1);
      assert.deepEqual(file.runs[0].reads[3].changes, [
        { step: 1, text: ['Saved'] },
        { step: 3, text: [] },
      ]);
      assert.equal(first(file, '#typo'), null);
      assert.ok(
        warnings.some((w) => w.includes('"#typo"')),
        warnings.join('\n'),
      );
    },
  );

  it(
    'lets the timers go on after the steps, and steps a second action from where the clock stopped',
    chrome,
    async () => {
      const { file, texts } = await steps(
        `<!doctype html><title>t</title><button id="go">Go</button><p id="a"></p><p id="clock"></p>
<script>
const t0 = Date.now();
document.getElementById('go').onclick = () => {
  document.getElementById('clock').textContent = String(Date.now() - t0);
  setTimeout(() => { document.getElementById('a').textContent += 'x'; }, 300);
};
</script>`,
        [
          { tap: 'Go', steps: { ms: 50, count: 2, read: ['#a', '#clock'] } },
          { tap: 'Go', steps: { ms: 50, count: 8, read: ['#a', '#clock'] } },
        ],
      );
      assert.equal(first(file, '#a'), null); // 300 ms is past the two steps
      assert.deepEqual(
        file.runs.map((r) => r.reads[1].changes),
        [[{ step: 0, text: ['0'] }], [{ step: 0, text: ['100'] }]],
      );
      assert.equal(first(file, '#a', 1), 6);
      assert.ok(texts.includes('xx'), texts.join(' | '));
    },
  );

  it('fails the state when the action loads another page', chrome, async () => {
    await assert.rejects(
      steps('<!doctype html><title>t</title><button id="go" onclick="location.href=\'/?b\'">Go</button>', [
        { tap: 'Go', steps: { ms: 25, count: 2, read: ['#a'] } },
      ]),
      /loaded another page/,
    );
  });
});

describe('web flow: the "steps" option', () => {
  const load = (flow: object) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-steps-flow-'));
    try {
      const file = path.join(dir, 'flow.json');
      fs.writeFileSync(file, JSON.stringify(flow));
      return loadFlow(file);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  const ok = { ms: 25, count: 40, read: ['#results'] };
  const withSteps = (s: unknown, action: object = { tap: 'Go' }, flow: object = {}) => ({
    ...flow,
    states: [{ name: 's', actions: [{ ...action, steps: s }] }],
  });

  it('accepts a step size, a number of steps and what to read', () => {
    assert.deepEqual(load(withSteps(ok)).states[0].actions, [{ tap: 'Go', steps: ok }]);
  });

  it('refuses a bad value, and what it cannot be combined with', () => {
    for (const bad of [
      true,
      null,
      [],
      {},
      { ...ok, ms: 0 },
      { ...ok, ms: 2.5 },
      { ...ok, count: 0 },
      { ...ok, count: 401 },
      { ...ok, read: [] },
      { ...ok, read: '#a' },
      { ...ok, read: [''] },
      { ...ok, reads: ['#a'] },
    ])
      assert.throws(() => load(withSteps(bad)), /"steps"/, JSON.stringify(bad));
    assert.throws(() => load(withSteps(ok, {}, { clock: 'running' })), /exactly one of/);
    assert.throws(() => load(withSteps(ok, { tap: 'Go' }, { clock: 'running' })), /"clock": "running"/);
    assert.throws(() => load(withSteps(ok, { tap: 'Go' }, { timeouts: 'no-wait' })), /"timeouts": "wait"/);
    assert.throws(() => load(withSteps(ok, { tap: 'Go', changes: true })), /"changes"/);
    assert.throws(() => load(withSteps(ok, { goto: '/b' })), /"goto"/);
  });

  it('refuses a capture without the deterministic page', async () => {
    await assert.rejects(
      captureFlow({ target: '.', outDir: '.', flow: withSteps(ok) as Flow, determinism: false }),
      /needs the deterministic page/,
    );
    await assert.rejects(
      captureFlow({
        target: '.',
        outDir: '.',
        flow: withSteps(ok) as Flow,
        determinism: { ...DEFAULT_DETERMINISM, clock: 'running' },
      }),
      /"clock": "running"/,
    );
  });

  it('leaves the page script of every other flow without it', () => {
    for (const d of [DEFAULT_DETERMINISM, { ...DEFAULT_DETERMINISM, pauseTimers: true }]) {
      assert.ok(!determinismScript(d).includes('__rwaStep'));
      assert.ok(!determinismScript(d).includes('elapsed'));
    }
  });
});
