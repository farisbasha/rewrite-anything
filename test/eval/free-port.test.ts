import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';

import { freePort, reservePort } from '../../src/modes/eval/harness.js';

const harnessJs = pathToFileURL(path.resolve(import.meta.dirname, '../../src/modes/eval/harness.js')).href;

/** reservePort(port, dir) in a separate node process, as a second harness run on the same machine would call it. */
function reserveInOtherProcess(port: number, dir: string): boolean {
  const code = `const h = await import(${JSON.stringify(harnessJs)}); console.log(h.reservePort(${port}, ${JSON.stringify(dir)}));`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim() === 'true';
}

describe('harness ports', () => {
  it('a port freePort hands out is not handed to another process before this one binds it', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-ports-'));
    const p = await freePort(dir);
    // the race CI hit: the port is free at the OS, so a background eval asking for one could be given it
    assert.equal(reserveInOtherProcess(p, dir), false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('two calls in one process never return the same port', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-ports-'));
    const ports = new Set<number>();
    for (let i = 0; i < 20; i++) ports.add(await freePort(dir));
    assert.equal(ports.size, 20);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('a reservation left by a process that died an hour ago is taken over', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-ports-'));
    const f = path.join(dir, '45678');
    fs.writeFileSync(f, '1');
    const old = new Date(Date.now() - 2 * 60 * 60 * 1000);
    fs.utimesSync(f, old, old);
    assert.equal(reservePort(45678, dir), true);
    fs.writeFileSync(path.join(dir, '45679'), '1');
    assert.equal(reservePort(45679, dir), false);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('the reservations of a process are removed when it exits', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-ports-'));
    assert.equal(reserveInOtherProcess(45680, dir), true);
    assert.equal(fs.existsSync(path.join(dir, '45680')), false);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
