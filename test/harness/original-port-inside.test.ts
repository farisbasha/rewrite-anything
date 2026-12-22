import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  inOriginal,
  listFiles,
  OWN_ROOT_FILES,
  originalFingerprint,
  portInsideOriginal,
} from '../../src/core/harness/fingerprint.js';
import { appendEvent } from '../../src/core/harness/journal.js';
import { deriveState, loadContext } from '../../src/core/harness/state.js';
import { makeProject } from './project.js';

/**
 * A single-folder original (issue #883): the app sits at the root, discovery names '.', and gate G3 is recorded
 * before the plan exists. The plan then puts the port in a subfolder.
 */
function singleFolder(opts: { git?: boolean; portAtG3?: boolean; configAtG3?: boolean } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-g13-'));
  const write = (rel: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  };
  write('package.json', '{"name":"notes","main":"server.js"}\n');
  write('server.js', "app.get('/notes', list);\n");
  if (opts.configAtG3 !== false)
    write('rewrite-anything.api.json', JSON.stringify({ old: {}, new: {}, corpus: [] }));
  write(
    '.rewrite-anything/discovery.json',
    JSON.stringify({ schema: 'rewrite-anything/discovery@0', stacks: [{ dir: '.' }] }),
  );
  if (opts.portAtG3) write('port/src/app.js', 'module.exports = 0;\n');
  if (opts.git) {
    spawnSync('git', ['init', '-q'], { cwd: root });
    spawnSync('git', ['add', '-A'], { cwd: root });
  }
  appendEvent(root, 'migration-started', { approvals: 'human' });
  appendEvent(root, 'gate-passed', { gate: 'G3', original: loadContext(root).now.original, dirs: ['.'] });
  const plan = (portDir: string) =>
    write(
      '.rewrite-anything/plan.json',
      JSON.stringify({
        schema: 'rewrite-anything/plan@0',
        mode: 'api',
        original: { dirs: ['.'] },
        port: { dir: portDir },
        units: [
          {
            id: 'notes',
            kind: 'endpoint-group',
            covers: ['GET /notes'],
            proof: { items: ['notes/*'] },
            port_paths: ['src/notes.js'],
          },
        ],
        shared_paths: ['src/app.js'],
      }),
    );
  const problems = () =>
    deriveState(loadContext(root)).problems.filter((p) => p.startsWith('original-changed'));
  return { root, write, plan, problems, done: () => fs.rmSync(root, { recursive: true, force: true }) };
}

describe('G13 with the port folder inside a single-folder original (#883)', () => {
  for (const git of [false, true]) {
    it(`a port written in a subfolder after G3 is not a change of the original (${git ? 'git' : 'walk'})`, () => {
      const p = singleFolder({ git });
      p.plan('port');
      p.write('port/src/app.js', 'module.exports = 1;\n');
      p.write('port/src/notes.js', 'module.exports = 2;\n');
      p.write('port/package.json', '{"name":"notes-port"}\n');
      assert.deepEqual(p.problems(), []);
      p.done();
    });

    it(`an edit to a real original file is still caught (${git ? 'git' : 'walk'})`, () => {
      const p = singleFolder({ git });
      p.plan('./port/');
      p.write('port/src/app.js', 'module.exports = 1;\n');
      p.write('server.js', "app.get('/notes', listAll);\n");
      assert.equal(p.problems().length, 1);
      p.done();
    });
  }

  it('a new original file next to the port, with a similar name, is still caught', () => {
    for (const rel of ['port-old/x.js', 'portal.js', 'src/port/x.js']) {
      const p = singleFolder();
      p.plan('port');
      p.write(rel, 'module.exports = 1;\n');
      assert.equal(p.problems().length, 1, rel);
      p.done();
    }
  });

  it('files already under the port folder at G3 still count once the plan claims it (fails closed)', () => {
    const p = singleFolder({ portAtG3: true });
    assert.deepEqual(p.problems(), []);
    p.plan('port');
    assert.equal(p.problems().length, 1);
    p.done();
  });

  it('a port at the root of the original leaves nothing out', () => {
    const p = singleFolder();
    p.plan('.');
    p.write('src/app.js', 'module.exports = 1;\n');
    assert.equal(p.problems().length, 1);
    p.done();
  });

  it('a port outside the original keeps the fingerprint byte-for-byte as before', () => {
    const p = makeProject();
    const dirs = ['old'];
    const before = originalFingerprint(p.root, dirs);
    assert.deepEqual(portInsideOriginal(dirs, 'new'), []);
    assert.equal(loadContext(p.root).now.original, before);
    assert.equal(before, originalFingerprint(p.root, dirs, portInsideOriginal(dirs, 'new')));
    assert.deepEqual(listFiles(p.root, 'old'), ['old/routes/a.js', 'old/routes/b.js']);
    p.done();
  });
});

describe('portInsideOriginal', () => {
  it('leaves out only a port folder strictly inside an original folder', () => {
    assert.deepEqual(portInsideOriginal(['.'], 'port'), ['port']);
    assert.deepEqual(portInsideOriginal(['.'], './port/'), ['port']);
    assert.deepEqual(portInsideOriginal(['./'], 'apps/port'), ['apps/port']);
    assert.deepEqual(portInsideOriginal(['web', 'api'], 'web/port'), ['web/port']);
    assert.deepEqual(portInsideOriginal(['old'], 'new'), []);
    assert.deepEqual(portInsideOriginal(['old'], 'old-port'), []);
    assert.deepEqual(portInsideOriginal(['.'], '.'), []);
    assert.deepEqual(portInsideOriginal(['app'], 'app'), []);
    assert.deepEqual(portInsideOriginal(['app/server'], 'app'), []);
    assert.deepEqual(portInsideOriginal(['web', 'api/v1'], 'api'), []);
    assert.deepEqual(portInsideOriginal(['.'], '../port'), []);
    assert.deepEqual(portInsideOriginal(['.'], undefined), []);
  });

  it('an exclude of the root itself leaves nothing out', () => {
    const p = makeProject();
    assert.equal(originalFingerprint(p.root, ['old'], ['.']), originalFingerprint(p.root, ['old']));
    p.done();
  });
});

describe("G13 with rwa's own files at the root of a single-folder original (#925)", () => {
  for (const git of [false, true]) {
    const mode = git ? 'git' : 'walk';
    it(`a judge config written after G3 is not a change of the original (${mode})`, () => {
      const p = singleFolder({ git, configAtG3: false });
      p.plan('port');
      for (const f of OWN_ROOT_FILES) p.write(f, '{"corpus":[]}\n');
      p.write('.rewrite-anything/judge.lock', '{}\n');
      assert.deepEqual(p.problems(), []);
      p.write('rewrite-anything.api.json', '{"corpus":[{"id":"x"}]}\n');
      assert.deepEqual(p.problems(), []);
      p.done();
    });

    it(`with the judge config written, a real original edit is still caught (${mode})`, () => {
      const p = singleFolder({ git, configAtG3: false });
      p.plan('port');
      p.write('rewrite-anything.api.json', '{"corpus":[]}\n');
      p.write('server.js', "app.get('/notes', listAll);\n");
      assert.equal(p.problems().length, 1);
      p.done();
    });

    it(`the same names below the root, or similar names at the root, still count (${mode})`, () => {
      for (const rel of [
        'src/rewrite-anything.api.json',
        'config/rewrite-anything.config.json',
        'rewrite-anything.api.json.bak',
        'rewrite-anything.api.jsonc',
        'my-rewrite-anything.api.json',
        'rewrite-anything.json',
      ]) {
        const p = singleFolder({ git, configAtG3: false });
        p.plan('port');
        p.write(rel, '{}\n');
        assert.equal(p.problems().length, 1, rel);
        p.done();
      }
    });
  }

  it('the own files are exactly the judge config names of the three modes', () => {
    assert.deepEqual(OWN_ROOT_FILES, [
      'rewrite-anything.api.json',
      'rewrite-anything.config.json',
      'rewrite-anything.flow.json',
    ]);
  });

  it('a multi-folder original is unaffected', () => {
    const p = makeProject();
    const before = originalFingerprint(p.root, ['old']);
    fs.writeFileSync(path.join(p.root, 'rewrite-anything.api.json'), '{}\n');
    assert.equal(originalFingerprint(p.root, ['old']), before);
    fs.writeFileSync(path.join(p.root, 'old', 'rewrite-anything.api.json'), '{}\n');
    assert.notEqual(originalFingerprint(p.root, ['old']), before);
    p.done();
  });
});

describe('inOriginal (the same files as originalFingerprint, for a diff)', () => {
  it('agrees with the fingerprint listing of a single-folder original with a port inside', () => {
    const p = singleFolder({ configAtG3: false });
    p.plan('port');
    p.write('port/src/app.js', 'module.exports = 1;\n');
    p.write('rewrite-anything.api.json', '{}\n');
    p.write('lib/db.js', 'module.exports = 2;\n');
    p.write('node_modules/x/index.js', '0;\n');
    const exclude = portInsideOriginal(['.'], 'port');
    const all = listFiles(p.root, '.');
    const counted = all.filter((f) => inOriginal(f, ['.'], exclude));
    assert.deepEqual(counted, ['lib/db.js', 'package.json', 'server.js']);
    p.done();
  });

  it('skipped folder names count only below an original folder, not as the folder itself', () => {
    assert.equal(inOriginal('build/app.js', ['build']), true);
    assert.equal(inOriginal('build/node_modules/x.js', ['build']), false);
    assert.equal(inOriginal('old/dist/x.js', ['old']), false);
    assert.equal(inOriginal('old', ['old']), true);
    assert.equal(inOriginal('../old/x.js', ['.']), false);
    assert.equal(inOriginal('new/x.js', ['old']), false);
  });
});
