import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { findChrome } from '../src/modes/app/drivers/web/capture.js';
import { captureFlow, VUE3_FROZEN_CLOCK_WARNING } from '../src/modes/app/drivers/web/flow.js';

// Vue 3 marks the element it mounts to with `__vue_app__`; the page below fakes that mark, which is all the warning reads.
const PAGE = (vue: boolean) => `<!doctype html><title>t</title><div id="app"><button id="b">Go</button></div>
<script>${vue ? "document.getElementById('app').__vue_app__ = {};" : ''}</script>`;

describe('web flow: Vue 3 page under the frozen clock (Chrome)', () => {
  const haveChrome = (() => {
    try {
      return Boolean(findChrome());
    } catch {
      return false;
    }
  })();
  const run = async (html: string, clock?: 'running') => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-vue3-'));
    const warnings: string[] = [];
    try {
      fs.writeFileSync(path.join(dir, 'index.html'), html);
      await captureFlow({
        target: dir,
        outDir: path.join(dir, 'out'),
        device: 'desktop-1280',
        warn: (m) => warnings.push(m),
        flow: { ...(clock ? { clock } : {}), states: [{ name: 's', actions: [{ click: '#b' }] }] },
      });
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    return warnings;
  };
  const opts = { skip: haveChrome ? false : 'no Chrome on this machine', timeout: 120_000 };

  it('warns once when a click runs on a Vue 3 page with a frozen clock', opts, async () => {
    assert.deepEqual(await run(PAGE(true)), [VUE3_FROZEN_CLOCK_WARNING]);
  });
  it('does not warn with a running clock or on a page without Vue 3', opts, async () => {
    assert.deepEqual(await run(PAGE(true), 'running'), []);
    assert.deepEqual(await run(PAGE(false)), []);
  });
});
