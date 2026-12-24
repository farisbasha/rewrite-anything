import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

// A native iOS port (SwiftUI compiled by swiftc) has no JS bundle: ios-defects.sh compares the app's main executable instead, so a
// defect build that changes the binary is proved, and one that leaves it as it was is still left without a run.
describe('ios-defects.sh: a native port is checked by its main executable', () => {
  it('proves a defect that changed the executable and skips one that did not', () => {
    const repo = path.resolve(import.meta.dirname, '../..');
    const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-idefn-')));
    const out = path.join(dir, 'out');
    const app = path.join(dir, 'Port.app');
    fs.mkdirSync(app);
    fs.writeFileSync(
      path.join(app, 'Info.plist'),
      '<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleExecutable</key><string>Port</string></dict></plist>',
    );
    fs.writeFileSync(path.join(app, 'Port'), 'faithful');
    fs.writeFileSync(
      path.join(dir, 'defects.json'),
      JSON.stringify({
        defects: [
          { id: 'd1', screen: 'today', what: 'changes the binary' },
          { id: 'd2', screen: 'today', what: 'leaves the binary as it was' },
        ],
      }),
    );
    // d1 writes its id into the executable; any other id (d2, and the faithful rebuild) writes the faithful bytes
    const exe = path.join(app, 'Port');
    fs.writeFileSync(
      path.join(dir, 'ci.config.json'),
      JSON.stringify({
        screens: [{ name: 'today', route: '/' }],
        native: {
          app,
          build: `if [ "$RWA_DEFECT" = d1 ]; then printf d1 > ${exe}; else printf faithful > ${exe}; fi`,
        },
      }),
    );
    // a `rwa` that fails before it writes an iteration: reaching it is what shows the defect was proved
    fs.mkdirSync(path.join(dir, 'ws/dist/src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'ws/dist/src/cli.js'), "console.error('error: stub'); process.exit(1);");
    fs.mkdirSync(path.join(dir, 'ws/scripts'), { recursive: true });
    fs.copyFileSync(
      path.join(repo, 'scripts/android-defects.mjs'),
      path.join(dir, 'ws/scripts/android-defects.mjs'),
    );
    const r = spawnSync('bash', [path.join(repo, 'scripts/ios-defects.sh')], {
      env: {
        ...process.env,
        CI_DIR: dir,
        CI_CONFIG: path.join(dir, 'ci.config.json'),
        REWRITE_ANYTHING_OUT_DIR: out,
        GITHUB_WORKSPACE: path.join(dir, 'ws'),
        GITHUB_STEP_SUMMARY: '',
      },
      encoding: 'utf8',
    });
    assert.doesNotMatch(r.stdout, /faithful bundle: none/, r.stdout + r.stderr);
    assert.match(r.stdout, /no new iteration for d1/, r.stdout + r.stderr);
    assert.match(r.stdout, /defect d2: the bundle did not change/, r.stdout + r.stderr);
  });
});
