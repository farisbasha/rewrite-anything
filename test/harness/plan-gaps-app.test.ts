import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import { gapLines, planGaps } from '../../src/core/harness/gaps.js';
import { appendEvent } from '../../src/core/harness/journal.js';
import { loadContext } from '../../src/core/harness/state.js';
import '../../src/modes/app/screen-readers.js';
import { makeProject } from './project.js';

// Plan gaps of app stacks: the React Native, Expo and Flutter screen readers (`rwa inventory`) are run again at plan
// approval, like the web route readers.
const repo = path.resolve(import.meta.dirname, '../../..');
const fixture = (rel: string) => path.join(repo, 'test/fixtures', rel);
const cli = path.join(repo, 'dist/src/cli.js');
/** chmod 000 does not stop root, and Windows has no such mode. */
const cannotHideFiles = process.platform === 'win32' || process.getuid?.() === 0;

/** The API test project plus an app (a copy of a fixture) in `dir`, listed in discovery.json with these screens. */
function withApp(rel: string, dir: string, frameworkId: string, screens: { name: string; route: string }[]) {
  const p = makeProject();
  fs.cpSync(fixture(rel), path.join(p.root, dir), { recursive: true });
  const f = path.join(p.root, '.rewrite-anything/discovery.json');
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  d.stacks.push({ dir, frameworkId, surface: { source: 'rwa-inventory', screens } });
  fs.writeFileSync(f, JSON.stringify(d));
  return p;
}

const gapsOf = (root: string) => gapLines(planGaps(root, loadContext(root).plan));

describe('plan gaps: React Native and Expo (rwa inventory)', () => {
  it('Expo Router: reader warnings and screens not in discovery.json; a deep link counts as listed', () => {
    const p = withApp('expo-router-app', 'mobile', 'expo', [
      { name: 'home', route: '/' },
      { name: 'habit', route: 'fixturehabits://habit/{id}' },
      { name: 'settings', route: '/settings' },
    ]);
    try {
      assert.deepEqual(gapsOf(p.root), [
        'rwa inventory (mobile): dynamic routes need a seed fixture: the same record must exist in both apps (see `seed` in the config)',
        'rwa inventory (mobile): expo-dev-client is installed: build the original in Release so the dev launcher does not appear in captures',
        'rwa inventory (mobile): custom fonts present: bundle the font files into the native target and list them in Info.plist (UIAppFonts)',
        'not mapped (mobile): /{}: found by rwa inventory, not listed in discovery.json',
        'not mapped (mobile): /stats: found by rwa inventory, not listed in discovery.json',
      ]);
    } finally {
      p.done();
    }
  });

  it('React Navigation: a screen listed by its name counts as listed, an unlisted one is a gap', () => {
    const p = withApp('react-navigation-app', 'mobile', 'react-native', [{ name: 'home', route: 'Home' }]);
    try {
      assert.deepEqual(gapsOf(p.root), [
        'rwa inventory (mobile): dynamic routes need a seed fixture: the same record must exist in both apps (see `seed` in the config)',
        'not mapped (mobile): /user/{} (Profile): found by rwa inventory, not listed in discovery.json',
      ]);
    } finally {
      p.done();
    }
  });

  it('a screen file the reader cannot read is a gap', { skip: cannotHideFiles }, () => {
    const p = withApp('expo-router-app', 'mobile', 'expo', []);
    const file = path.join(p.root, 'mobile/src/app/settings.tsx');
    try {
      fs.chmodSync(file, 0o000);
      assert.ok(
        gapsOf(p.root).includes(
          'rwa inventory (mobile): Could not read 1 file or folder, so their screens were not read: src/app/settings.tsx.',
        ),
        gapsOf(p.root).join('\n'),
      );
    } finally {
      fs.chmodSync(file, 0o644);
      p.done();
    }
  });
});

describe('plan gaps: Flutter (rwa inventory)', () => {
  it('go_router: reader warnings and screens not in discovery.json; widget names and deep links count as listed', () => {
    const p = withApp('flutter/go-router-app', 'app', 'flutter', [
      { name: 'home', route: '/' },
      { name: 'detail', route: 'flapp://item/{id}' },
      { name: 'settings-page', route: 'SettingsPage' },
    ]);
    try {
      assert.deepEqual(gapsOf(p.root), [
        'rwa inventory (app): 1 platform channel(s): each needs an Expo module or a config plugin.',
        'rwa inventory (app): CustomPaint screens are drawn, not composed: compare them by pixels, not by layout.',
        'not mapped (app): /scan (ScanScreen): found by rwa inventory, not listed in discovery.json',
      ]);
    } finally {
      p.done();
    }
  });

  it('a Dart file the reader cannot read is a gap', { skip: cannotHideFiles }, () => {
    const p = withApp('flutter/navigator-app', 'app', 'flutter', [
      { name: 'login', route: '/' },
      { name: 'feed', route: '/feed' },
      { name: 'profile', route: '/profile/{id}' },
    ]);
    const lib = path.join(p.root, 'app/lib');
    const file = fs.readdirSync(lib).find((f) => f.endsWith('.dart') && f !== 'main.dart') as string;
    try {
      fs.chmodSync(path.join(lib, file), 0o000);
      const lines = gapsOf(p.root);
      assert.ok(
        lines.includes(
          `rwa inventory (app): Could not read 1 file or folder, so their screens were not read: lib/${file}.`,
        ),
        lines.join('\n'),
      );
    } finally {
      fs.chmodSync(path.join(lib, file), 0o644);
      p.done();
    }
  });
});

describe('plan gaps: the CLI loads the app screen readers', () => {
  it('rwa validate on the plan prints the gaps of an Expo app', () => {
    const p = withApp('expo-router-app', 'mobile', 'expo', []);
    try {
      const ctx = loadContext(p.root);
      appendEvent(p.root, 'migration-started', { approvals: 'auto' });
      appendEvent(p.root, 'artifact-accepted', { artifact: 'discovery', digest: ctx.digests.discovery });
      appendEvent(p.root, 'gate-passed', { gate: 'G2' });
      appendEvent(p.root, 'gate-passed', { gate: 'G3', original: ctx.now.original });
      const v = spawnSync(process.execPath, [cli, 'validate', '.rewrite-anything/plan.json'], {
        cwd: p.root,
        encoding: 'utf8',
      });
      assert.equal(v.status, 0, v.stdout + v.stderr);
      assert.match(v.stdout, /NOT MAPPED YET/);
      assert.match(v.stdout, /- not mapped \(mobile\): \/settings: found by rwa inventory, not listed/);
    } finally {
      p.done();
    }
  });
});
