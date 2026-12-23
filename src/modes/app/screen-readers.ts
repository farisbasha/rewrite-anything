import { SCREEN_READERS, type ScreenReader } from '../../core/harness/gaps.js';
import { scanFlutter } from './profiles/flutter/inventory/scan.js';
import { scanProject } from './profiles/rn-expo/inventory/scan.js';

/**
 * The app-mode screen readers behind `rwa inventory`, registered for the plan gaps (`NOT MAPPED YET` at plan approval).
 * Core cannot import src/modes, so this module registers them and the CLI imports it once (src/cli.ts; the MCP server
 * runs from the same entry). To add a reader for another app stack: one `SCREEN_READERS.register(...)` call here, keyed
 * by the detector's framework id, returning the reader's warnings and the screens it found.
 */
const rnExpo = (id: string): ScreenReader => ({
  id,
  command: 'rwa inventory',
  read: (dir) => {
    const inv = scanProject(dir);
    return {
      warnings: inv.warnings,
      screens: inv.routes.map((r) => ({ route: r.route, name: r.screenName })),
    };
  },
});

SCREEN_READERS.register(rnExpo('expo'));
SCREEN_READERS.register(rnExpo('react-native'));
SCREEN_READERS.register({
  id: 'flutter',
  command: 'rwa inventory',
  read: (dir) => {
    const inv = scanFlutter(dir);
    return { warnings: inv.warnings, screens: inv.routes.map((r) => ({ route: r.route, name: r.widget })) };
  },
});
