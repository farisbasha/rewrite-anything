import type { Detector } from '../types.js';
import { nodeServer } from './node-server.js';

/**
 * Koa. A `koa` dependency at major version 2 adds the feature `koa2`, which offers the packs that start from Koa 2
 * (`koa2-to-koa3`, an in-place upgrade) next to the packs from Koa to another framework.
 */
export const koa: Detector = {
  id: 'koa',
  title: 'Koa',
  language: 'TypeScript',
  frameworkId: 'koa',
  kind: 'backend',
  manifests: ['package.json'],
  detect(v) {
    const m = nodeServer(v, ['koa'], /\brouter\.(get|post|put|patch|delete|all)\(\s*['"`]/);
    // Only major version 2: "^2.13.4", "~2.15.3", "2.16.1". Koa 3 and an unknown range get no feature.
    if (m && /^2(\.|$)/.test(m.version ?? '')) m.features = [...(m.features ?? []), 'koa2'];
    return m;
  },
};
