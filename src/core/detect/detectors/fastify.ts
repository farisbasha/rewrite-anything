import type { Detector } from '../types.js';
import { nodeServer } from './node-server.js';

/**
 * Fastify. A `fastify` dependency at major version 4 adds the feature `fastify4`, which offers the packs that start
 * from Fastify 4 (`fastify4-to-fastify5`, an in-place upgrade) next to the packs from Fastify to another framework.
 */
export const fastify: Detector = {
  id: 'fastify',
  title: 'Fastify',
  language: 'TypeScript',
  frameworkId: 'fastify',
  kind: 'backend',
  manifests: ['package.json'],
  detect(v) {
    const m = nodeServer(
      v,
      ['fastify'],
      /\b(fastify|app|server|instance)\.(get|post|put|patch|delete|route|register)\(/,
    );
    // Only major version 4: "^4.13.0", "~4.28.1", "4.12.0". Fastify 5 and an unknown range get no feature.
    if (m && /^4(\.|$)/.test(m.version ?? '')) m.features = [...(m.features ?? []), 'fastify4'];
    return m;
  },
};
