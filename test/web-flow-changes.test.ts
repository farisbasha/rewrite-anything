import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { findChrome } from '../src/modes/app/drivers/web/capture.js';
import { captureFlow, loadFlow } from '../src/modes/app/drivers/web/flow.js';

const haveChrome = (() => {
  try {
    return Boolean(findChrome());
  } catch {
    return false;
  }
})();

// Save: "Saving…" for 200 ms, then the row is added with a toast, and the toast removes itself after 1.5 s.
const page = (
  toast: boolean,
) => `<!doctype html><title>t</title><ul id="list"><li>row 1</li></ul><button id="save">Save</button><p id="status"></p><div id="toasts"></div>
<script>
document.getElementById('save').onclick = () => {
  const status = document.getElementById('status');
  status.textContent = 'Saving…';
  setTimeout(() => {
    status.textContent = '';
    const li = document.createElement('li'); li.textContent = 'row 2'; document.getElementById('list').appendChild(li);
    ${toast ? "const t = document.createElement('div'); t.textContent = 'Saved'; document.getElementById('toasts').appendChild(t); setTimeout(() => t.remove(), 1500);" : ''}
  }, 200);
};
</script>`;

const texts = (file: string) =>
  (JSON.parse(fs.readFileSync(file, 'utf8')) as { items: { text?: string }[] }).items
    .map((i) => i.text)
    .filter(Boolean);

describe('web flow: changes inside a step (Chrome)', () => {
  it('captures each settled state of an action in order, without the state it ends in', {
    skip: haveChrome ? false : 'no Chrome on this machine',
    timeout: 180_000,
  }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-changes-'));
    try {
      for (const [side, toast] of [
        ['with-toast', true],
        ['without-toast', false],
      ] as const) {
        fs.mkdirSync(path.join(dir, side));
        fs.writeFileSync(path.join(dir, side, 'index.html'), page(toast));
      }
      const flow = {
        states: [
          { name: 'saved', actions: [{ tap: 'Save', changes: true }] },
          { name: 'plain', actions: [{ tap: 'Save' }] },
        ],
      };
      const out = path.join(dir, 'out-a');
      const trees = await captureFlow({
        target: path.join(dir, 'with-toast'),
        outDir: out,
        device: 'desktop-1280',
        flow,
      });
      const changes = path.join(out, 'changes');
      // `plain` has no action with the option: its marker says so, and the judge never reads a change it lacks as a skipped one
      assert.deepEqual(fs.readdirSync(changes).sort(), [
        'plain.unfollowed.json',
        'saved.1.png',
        'saved.1.tree.json',
        'saved.2.png',
        'saved.2.tree.json',
      ]);
      assert.deepEqual(JSON.parse(fs.readFileSync(path.join(changes, 'plain.unfollowed.json'), 'utf8')), {
        state: 'plain',
        reasons: ['no-changes-option'],
      });
      assert.ok(texts(path.join(changes, 'saved.1.tree.json')).includes('Saving…'));
      const second = texts(path.join(changes, 'saved.2.tree.json'));
      assert.ok(
        second.includes('Saved') && second.includes('row 2') && !second.includes('Saving…'),
        second.join(' | '),
      );
      // the state's own capture still waits for the toast's timeout, as without the option
      const end = trees.saved.items.map((i) => i.text).filter(Boolean);
      assert.ok(end.includes('row 2') && !end.includes('Saved'), end.join(' | '));
      assert.ok(!fs.readdirSync(changes).some((f) => /^plain\.\d/.test(f)), 'no changes without the option');

      // the same flow on a page without the toast: one change fewer, so the sequences differ
      const outB = path.join(dir, 'out-b');
      await captureFlow({
        target: path.join(dir, 'without-toast'),
        outDir: outB,
        device: 'desktop-1280',
        flow,
      });
      assert.deepEqual(fs.readdirSync(path.join(outB, 'changes')).sort(), [
        'plain.unfollowed.json',
        'saved.1.png',
        'saved.1.tree.json',
      ]);

      // a capture again into the same folder replaces the old changes of the state
      await captureFlow({
        target: path.join(dir, 'without-toast'),
        outDir: out,
        device: 'desktop-1280',
        flow,
      });
      assert.deepEqual(fs.readdirSync(changes).sort(), [
        'plain.unfollowed.json',
        'saved.1.png',
        'saved.1.tree.json',
      ]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('web flow: timers paused while a change is captured (Chrome)', () => {
  const run = async (html: string, flow: Parameters<typeof captureFlow>[0]['flow']) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-changes-pause-'));
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    const out = path.join(dir, 'out');
    return {
      dir,
      out,
      done: captureFlow({ target: dir, outDir: out, device: 'desktop-1280', flow }),
    };
  };
  // 2,000 rows make every capture take a while (the element tree of each), longer than the 100 ms between the two timeouts
  const rows = Array.from({ length: 2000 }, (_, i) => `<li>row ${i}</li>`).join('');

  it('gives two timeouts 100 ms apart two changes, however long a capture takes', {
    skip: haveChrome ? false : 'no Chrome on this machine',
    timeout: 180_000,
  }, async () => {
    const r = await run(
      `<!doctype html><title>t</title><button id="go">Go</button><p id="a"></p><p id="b"></p><ul>${rows}</ul>
<script>
document.getElementById('go').onclick = () => {
  document.getElementById('a').textContent = 'started';
  setTimeout(() => { document.getElementById('a').textContent = 'first'; }, 200);
  setTimeout(() => { document.getElementById('b').textContent = 'second'; }, 300);
};
</script>`,
      { states: [{ name: 'go', actions: [{ tap: 'Go', changes: true }] }] },
    );
    try {
      await r.done;
      const changes = path.join(r.out, 'changes');
      assert.deepEqual(fs.readdirSync(changes).sort(), [
        'go.1.png',
        'go.1.tree.json',
        'go.2.png',
        'go.2.tree.json',
      ]);
      const one = texts(path.join(changes, 'go.1.tree.json'));
      const two = texts(path.join(changes, 'go.2.tree.json'));
      assert.ok(one.includes('started') && !one.includes('second'), one.slice(0, 5).join(' | '));
      assert.ok(two.includes('first') && !two.includes('second'), two.slice(0, 5).join(' | '));
    } finally {
      fs.rmSync(r.dir, { recursive: true, force: true });
    }
  });

  it('pauses an interval too: each tick is its own change, in order', {
    skip: haveChrome ? false : 'no Chrome on this machine',
    timeout: 180_000,
  }, async () => {
    const r = await run(
      `<!doctype html><title>t</title><button id="go">Go</button><p id="n"></p><ul>${rows}</ul>
<script>
document.getElementById('go').onclick = () => {
  let n = 0;
  const id = setInterval(() => { n++; document.getElementById('n').textContent = 'tick ' + n; if (n === 5) clearInterval(id); }, 200);
};
</script>`,
      { states: [{ name: 'ticks', actions: [{ tap: 'Go', changes: true }] }] },
    );
    try {
      const trees = await r.done;
      const changes = path.join(r.out, 'changes');
      const got = [1, 2, 3, 4].map((i) =>
        texts(path.join(changes, `ticks.${i}.tree.json`)).find((t) => t?.startsWith('tick')),
      );
      assert.deepEqual(got, ['tick 1', 'tick 2', 'tick 3', 'tick 4']);
      assert.ok(
        !fs.existsSync(path.join(changes, 'ticks.5.tree.json')),
        'the end state is the state capture',
      );
      assert.ok(trees.ticks.items.some((i) => i.text === 'tick 5'));
    } finally {
      fs.rmSync(r.dir, { recursive: true, force: true });
    }
  });

  it('fails a state whose action shows more than 20 changes, and writes no changes folder without the option', {
    skip: haveChrome ? false : 'no Chrome on this machine',
    timeout: 180_000,
  }, async () => {
    const html = `<!doctype html><title>t</title><button id="go">Go</button><p id="n"></p>
<script>
document.getElementById('go').onclick = () => {
  let n = 0;
  const id = setInterval(() => { n++; document.getElementById('n').textContent = 'tick ' + n; if (n === 30) clearInterval(id); }, 50);
};
</script>`;
    const many = await run(html, { states: [{ name: 'many', actions: [{ tap: 'Go', changes: true }] }] });
    const plain = await run(html, { states: [{ name: 'plain', actions: [{ tap: 'Go' }] }] });
    try {
      await assert.rejects(many.done, /changed more than 20 times/);
      assert.deepEqual(
        fs.existsSync(path.join(many.out, 'changes')) ? fs.readdirSync(path.join(many.out, 'changes')) : [],
        [],
        'a state that failed leaves no changes',
      );
      await plain.done;
      assert.ok(!fs.existsSync(path.join(plain.out, 'changes')));
    } finally {
      fs.rmSync(many.dir, { recursive: true, force: true });
      fs.rmSync(plain.dir, { recursive: true, force: true });
    }
  });
});

describe('web flow: a string interval with changes (Chrome)', () => {
  it('keeps running as a real interval: it is not paused, and it fires more than once', {
    skip: haveChrome ? false : 'no Chrome on this machine',
    timeout: 180_000,
  }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-changes-string-'));
    fs.writeFileSync(
      path.join(dir, 'index.html'),
      `<!doctype html><title>t</title><button id="go">Go</button><p id="n"></p>
<script>
document.getElementById('go').onclick = () => {
  window.__n = 0;
  window.__id = setInterval("window.__n++; document.getElementById('n').textContent = 's' + window.__n; if (window.__n >= 4) clearInterval(window.__id);", 100);
};
</script>`,
    );
    try {
      const trees = await captureFlow({
        target: dir,
        outDir: path.join(dir, 'out'),
        device: 'desktop-1280',
        flow: { states: [{ name: 's', actions: [{ tap: 'Go', changes: true }, { wait: 300 }] }] },
      });
      assert.ok(
        trees.s.items.some((i) => i.text === 's4'),
        trees.s.items
          .map((i) => i.text)
          .filter(Boolean)
          .join(' | '),
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('web flow: the wait after an action with changes is capped (Chrome)', () => {
  it('warns when the wait uses its whole extension for paused timers', {
    skip: haveChrome ? false : 'no Chrome on this machine',
    timeout: 120_000,
  }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-changes-capped-'));
    // A fixed fake instead of a slow page: from the click on, the page reports a timeout always due and 1 s more paused time at
    // every reading, so the settle of that action uses its whole 5 s extension after a few readings, however fast the runner is
    // (each settle then takes 10.5 s: the action's, and the state capture's after it).
    fs.writeFileSync(
      path.join(dir, 'index.html'),
      `<!doctype html><title>t</title><button id="go">Go</button>
<script>
document.getElementById('go').onclick = () => {
  let held = 0;
  window.__rwaHeldMs = () => (held += 1000);
  window.__rwaTimersDue = () => 40;
};
</script>`,
    );
    const warnings: string[] = [];
    try {
      await captureFlow({
        target: dir,
        outDir: path.join(dir, 'out'),
        device: 'desktop-1280',
        warn: (m) => warnings.push(m),
        flow: { states: [{ name: 's', actions: [{ tap: 'Go', changes: true }] }] },
      });
      assert.ok(
        warnings.some((w) => /whole 5 s extension/.test(w)),
        warnings.join('\n') || 'no warning',
      );
      // and marks the state's changes as not all followed, so the judge never reads one missing here as skipped
      const marker = path.join(dir, 'out', 'changes', 's.unfollowed.json');
      assert.ok(fs.existsSync(marker), 'no marker');
      assert.ok(JSON.parse(fs.readFileSync(marker, 'utf8')).reasons.includes('capped'));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('does not warn when the wait ends before its extension is used', {
    skip: haveChrome ? false : 'no Chrome on this machine',
    timeout: 120_000,
  }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-changes-uncapped-'));
    fs.writeFileSync(
      path.join(dir, 'index.html'),
      `<!doctype html><title>t</title><button id="go">Go</button><p id="m"></p>
<script>
document.getElementById('go').onclick = () => { setTimeout(() => { document.getElementById('m').textContent = 'done'; }, 200); };
</script>`,
    );
    const warnings: string[] = [];
    try {
      await captureFlow({
        target: dir,
        outDir: path.join(dir, 'out'),
        device: 'desktop-1280',
        warn: (m) => warnings.push(m),
        flow: { states: [{ name: 's', actions: [{ tap: 'Go', changes: true }] }] },
      });
      assert.ok(!warnings.some((w) => /extension/.test(w)), warnings.join('\n'));
      assert.ok(
        !fs.existsSync(path.join(dir, 'out', 'changes', 's.unfollowed.json')),
        'a marker without a reason',
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('web flow: a page that never stays still during an action with changes (Chrome)', () => {
  it('captures no change, warns, and marks the state never-settled', {
    skip: haveChrome ? false : 'no Chrome on this machine',
    timeout: 120_000,
  }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-changes-never-settled-'));
    // A requestAnimationFrame ticker that redraws on every frame while the action is watched. It stops once the watch stops
    // (`__rwaChangesOn` turns false), so the state's own capture after the action sees a still page.
    fs.writeFileSync(
      path.join(dir, 'index.html'),
      `<!doctype html><title>t</title><button id="go">Go</button><p id="n"></p>
<script>
document.getElementById('go').onclick = () => {
  let n = 0;
  const tick = () => {
    if (window.__rwaChangesOn === false) return;
    document.getElementById('n').textContent = 'frame ' + ++n;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
</script>`,
    );
    const warnings: string[] = [];
    try {
      await captureFlow({
        target: dir,
        outDir: path.join(dir, 'out'),
        device: 'desktop-1280',
        warn: (m) => warnings.push(m),
        flow: { states: [{ name: 's', actions: [{ tap: 'Go', changes: true }] }] },
      });
      const changes = path.join(dir, 'out', 'changes');
      assert.deepEqual(
        fs.readdirSync(changes).filter((f) => f.endsWith('.png')),
        [],
      );
      const marker = JSON.parse(fs.readFileSync(path.join(changes, 's.unfollowed.json'), 'utf8'));
      assert.ok(marker.reasons.includes('never-settled'), JSON.stringify(marker));
      assert.ok(
        warnings.some((w) => /never stayed still/.test(w)),
        warnings.join('\n') || 'no warning',
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('web flow: changes needs the deterministic page', () => {
  it('is refused with determinism off, before anything is served', async () => {
    await assert.rejects(
      captureFlow({
        target: os.tmpdir(),
        outDir: path.join(os.tmpdir(), 'rwa-never-written'),
        determinism: false,
        flow: { states: [{ name: 's', actions: [{ tap: 'Save', changes: true }] }] },
      }),
      /needs the deterministic page/,
    );
  });
});

describe('web flow: the changes option in a flow file', () => {
  const write = (flow: unknown) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-changes-flow-'));
    const f = path.join(dir, 'flow.json');
    fs.writeFileSync(f, JSON.stringify(flow));
    return f;
  };
  it('is read on any action', () => {
    const f = loadFlow(
      write({ states: [{ name: 's', actions: [{ tap: 'Save', changes: true }, { wait: 100 }] }] }),
    );
    assert.equal(f.states[0].actions?.[0].changes, true);
  });
  it('must be true or false', () => {
    assert.throws(
      () => loadFlow(write({ states: [{ name: 's', actions: [{ tap: 'Save', changes: 'yes' }] }] })),
      /"changes" must be true or false/,
    );
  });
  it('refuses an unknown key on an action, such as a misspelt option', () => {
    assert.throws(
      () => loadFlow(write({ states: [{ name: 's', actions: [{ tap: 'Save', change: true }] }] })),
      /unknown key "change"/,
    );
  });
  it('is refused with timeouts no-wait', () => {
    assert.throws(
      () =>
        loadFlow(
          write({ timeouts: 'no-wait', states: [{ name: 's', actions: [{ tap: 'Save', changes: true }] }] }),
        ),
      /"changes" needs "timeouts": "wait"/,
    );
  });
});
