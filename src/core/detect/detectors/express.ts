import type { Detector } from '../types.js';
import { nodeServer } from './node-server.js';

/**
 * Express. An `express` dependency at major version 4 adds the feature `express4`, which offers the packs that start from
 * Express 4 (`express4-to-express5`, an in-place upgrade) next to the packs from Express to another framework.
 */
export const express: Detector = {
  id: 'express',
  title: 'Express',
  language: 'TypeScript',
  frameworkId: 'express',
  kind: 'backend',
  manifests: ['package.json'],
  detect(v) {
    const m = nodeServer(v, ['express'], /\b(app|router)\.(get|post|put|patch|delete|use)\(\s*['"`]/);
    // Only major version 4: "^4.17.1", "~4.18.2", "4.21.0". Express 5 and an unknown range get no feature.
    if (m && /^4(\.|$)/.test(m.version ?? '')) m.features = [...(m.features ?? []), 'express4'];
    return m;
  },
};
