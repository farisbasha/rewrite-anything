import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import type { RwaConfig, ScreenConfig } from '../src/core/config.js';
import { loadRuns, type RunRecord, refDir, runDir, runsDir } from '../src/core/records.js';

let tmp: string;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-records-'));
});
afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

const screen = (name: string) => ({ name, route: `/${name}` }) as ScreenConfig;
const config = (names: string[]) => ({ outDir: tmp, screens: names.map(screen) }) as unknown as RwaConfig;
const record = (name: string, iteration: number): RunRecord => ({
  screen: name,
  route: `/${name}`,
  iteration,
  at: '2026-12-24T00:00:00.000Z',
  status: 'pass',
  reasons: [],
  pixel: {} as RunRecord['pixel'],
  frames: null,
  offsets: [],
  timings: {},
  referenceDay: '2026-12-24',
});
const write = (cfg: RwaConfig, name: string, iteration: number, rec: RunRecord = record(name, iteration)) => {
  const dir = runDir(cfg, name, iteration);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify(rec));
};

describe('run record paths', () => {
  it('runDir zero-pads the iteration to four digits under runs/<screen>', () => {
    const cfg = config(['today']);
    assert.equal(runDir(cfg, 'today', 1), path.join(tmp, 'runs', 'today', '0001'));
    assert.equal(runDir(cfg, 'today', 42), path.join(tmp, 'runs', 'today', '0042'));
    assert.equal(runDir(cfg, 'today', 12345), path.join(tmp, 'runs', 'today', '12345'));
  });
  it('refDir and runsDir are per screen and share the outDir', () => {
    const cfg = config(['a', 'b']);
    assert.equal(refDir(cfg, screen('a')), path.join(tmp, 'ref', 'a'));
    assert.equal(runsDir(cfg, screen('b')), path.join(tmp, 'runs', 'b'));
  });
});

describe('loadRuns', () => {
  it('gives an empty list for a screen that has never run, and keeps every configured screen', () => {
    const runs = loadRuns(config(['today', 'habit']));
    assert.deepEqual([...runs.keys()], ['today', 'habit']);
    assert.deepEqual(runs.get('today'), []);
    assert.deepEqual(runs.get('habit'), []);
  });
  it('reads several screens separately, each sorted by iteration (not by write order)', () => {
    const cfg = config(['today', 'habit']);
    for (const i of [3, 1, 2]) write(cfg, 'today', i);
    write(cfg, 'habit', 2);
    write(cfg, 'habit', 1);
    const runs = loadRuns(cfg);
    assert.deepEqual(
      runs.get('today')?.map((r) => r.iteration),
      [1, 2, 3],
    );
    assert.deepEqual(
      runs.get('habit')?.map((r) => r.iteration),
      [1, 2],
    );
    assert.ok(runs.get('habit')?.every((r) => r.screen === 'habit'));
  });
  it('keeps iteration 10 after iteration 9 (zero padding makes the folder sort numeric)', () => {
    const cfg = config(['today']);
    for (const i of [10, 9, 2, 1]) write(cfg, 'today', i);
    assert.deepEqual(
      loadRuns(cfg)
        .get('today')
        ?.map((r) => r.iteration),
      [1, 2, 9, 10],
    );
  });
  it('returns what was written, field for field', () => {
    const cfg = config(['today']);
    const rec = { ...record('today', 1), status: 'close', reasons: ['pixel'], note: 'n' } satisfies RunRecord;
    write(cfg, 'today', 1, rec);
    assert.deepEqual(loadRuns(cfg).get('today'), [rec]);
  });
  it('skips folders without a result.json (a run that was interrupted) and stray files', () => {
    const cfg = config(['today']);
    write(cfg, 'today', 1);
    fs.mkdirSync(runDir(cfg, 'today', 2), { recursive: true });
    fs.writeFileSync(path.join(runsDir(cfg, screen('today')), 'notes.txt'), 'x');
    assert.deepEqual(
      loadRuns(cfg)
        .get('today')
        ?.map((r) => r.iteration),
      [1],
    );
  });
  it('ignores runs of screens that are not in the config', () => {
    const cfg = config(['today']);
    write(cfg, 'today', 1);
    write(cfg, 'removed', 1);
    assert.deepEqual([...loadRuns(cfg).keys()], ['today']);
  });
  it('throws on a broken result.json instead of dropping that run quietly, and names the file', () => {
    const cfg = config(['today']);
    write(cfg, 'today', 1);
    fs.mkdirSync(runDir(cfg, 'today', 2), { recursive: true });
    const broken = path.join(runDir(cfg, 'today', 2), 'result.json');
    fs.writeFileSync(broken, '{"screen": ');
    assert.throws(
      () => loadRuns(cfg),
      (e: unknown) =>
        e instanceof SyntaxError && e.message.includes(broken) && e.cause instanceof SyntaxError,
    );
  });
  it('keeps iteration 10000 after iteration 9999 (folders wider than the 4-digit padding)', () => {
    const cfg = config(['today']);
    for (const i of [10000, 9999, 10001, 2]) write(cfg, 'today', i);
    assert.deepEqual(
      loadRuns(cfg)
        .get('today')
        ?.map((r) => r.iteration),
      [2, 9999, 10000, 10001],
    );
  });
});
