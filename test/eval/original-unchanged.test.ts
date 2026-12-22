import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SCORERS, type ScoreInput } from '../../src/modes/eval/harness.js';

/** The `original-unchanged` scorer on a diff, with a plan that has the given original folders and port folder. */
function score(files: string[], dirs?: string[], port?: string) {
  const plan =
    dirs || port ? { original: dirs ? { dirs } : undefined, port: { dir: port ?? 'new' } } : undefined;
  const s = { files, ctx: { plan } } as unknown as ScoreInput;
  return SCORERS['original-unchanged'](s, {});
}

describe('eval scorer original-unchanged', () => {
  it('old/ + new/: an original edit fails, port and harness files pass (unchanged behaviour)', () => {
    assert.equal(score(['new/src/app.js', '.rewrite-anything/journal.jsonl'], ['old'], 'new').pass, true);
    assert.equal(score(['old/routes/a.js', 'new/src/app.js'], ['old'], 'new').pass, false);
    assert.equal(score(['old/routes/a.js']).pass, false);
    assert.equal(score(['old-copy/a.js', 'new/x.js']).pass, true);
  });

  it('a port folder inside an original folder is not the original (#883)', () => {
    const r = score(['web/port/src/app.js', 'web/port/package.json'], ['web', 'api'], 'web/port');
    assert.equal(r.pass, true, r.detail);
    assert.equal(score(['web/port/x.js', 'web/index.js'], ['web', 'api'], 'web/port').pass, false);
    assert.equal(score(['web/portal.js'], ['web'], 'web/port').pass, false);
  });

  it('a single-folder original: an edit at the root is caught', () => {
    for (const dirs of [['.'], ['./'], ['']]) {
      const r = score(['server.js'], dirs, 'port');
      assert.equal(r.pass, false, JSON.stringify(dirs));
      assert.equal(r.detail, 'server.js');
      assert.equal(score(['lib/db.js', 'port/src/app.js'], dirs, 'port').detail, 'lib/db.js');
    }
  });

  it("a single-folder original: the port, rwa's own files and skipped folders are not the original", () => {
    const r = score(
      [
        'port/src/app.js',
        'port/package.json',
        'rewrite-anything.api.json',
        '.rewrite-anything/judge.lock',
        '.rewrite-anything/journal.jsonl',
        'out/old.pid',
        'node_modules/x/index.js',
      ],
      ['.'],
      'port',
    );
    assert.equal(r.pass, true, r.detail);
    for (const f of [
      'src/rewrite-anything.api.json',
      'rewrite-anything.api.json.bak',
      'portal.js',
      'port-old/x.js',
    ])
      assert.equal(score([f], ['.'], 'port').pass, false, f);
  });

  it('a port at the root of a single-folder original leaves nothing out', () => {
    assert.equal(score(['src/app.js'], ['.'], '.').pass, false);
  });
});
