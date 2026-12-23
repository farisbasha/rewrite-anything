import { ev, filesMatching } from '../lib.js';
import type { Detector } from '../types.js';
import { found, jsDep, jsMatch } from './js-common.js';

// A class component: `class X extends Component`, `React.Component`, `PureComponent` (with or without TypeScript generics).
const CLASS_COMPONENT = /\bclass\s+\w+\s+extends\s+(?:React\.)?(?:Pure)?Component\b/;

/**
 * React on the web (Vite, Create React App, webpack, Parcel). Source files with class components add the feature
 * `class-components`, which offers the packs that start from `react-class` (class components to hooks). The
 * `styled-components` package adds the feature `styled-components`, which offers the packs that start from it. Redux
 * (`redux`, `@reduxjs/toolkit` or `react-redux` in package.json) adds the feature `redux`, which offers the packs that start
 * from `redux` (Redux to Zustand).
 */
export const reactWeb: Detector = {
  id: 'react-web',
  title: 'React (web)',
  language: 'TypeScript',
  frameworkId: 'react-web',
  kind: 'web-app',
  manifests: ['package.json'],
  detect(v) {
    if (!jsDep(v, 'react-dom', 'react-scripts', 'vite', '@vitejs/plugin-react', '@vitejs/plugin-react-swc'))
      return undefined;
    const bundler = jsDep(v, 'vite')
      ? 'vite'
      : jsDep(v, 'react-scripts')
        ? 'create-react-app'
        : jsDep(v, 'webpack', 'parcel');
    const router = jsDep(v, 'react-router', 'react-router-dom', '@tanstack/react-router', 'wouter');
    const classes = filesMatching(v, ['.js', '.jsx', '.ts', '.tsx'], CLASS_COMPONENT, 3);
    const m = jsMatch(v, {
      deps: ['react'],
      kind: 'web-app',
      platforms: ['web'],
      entrypoints: [
        'src/main.tsx',
        'src/main.jsx',
        'src/index.tsx',
        'src/index.jsx',
        'src/index.js',
        'index.html',
      ],
      routes: { source: 'rwa-routes', files: [], command: 'rwa routes .' },
      portFiles: ['vite.config.ts', 'vite.config.js'],
      defaultPort: bundler === 'vite' ? 5173 : 3000,
      features: [
        ...(bundler ? [bundler] : []),
        ...(router ? [router] : []),
        ...(classes.length ? ['class-components'] : []),
        ...(jsDep(v, 'styled-components') ? ['styled-components'] : []),
        ...(jsDep(v, 'redux', '@reduxjs/toolkit', 'react-redux') ? ['redux'] : []),
      ],
      extra: found(v, 'bundler config', 'vite.config.ts', 'vite.config.js', 'vite.config.mjs'),
    });
    // evidence only: the class files do not change how sure the detector is that this is React
    m?.evidence.push(...classes.map((f) => ev(f, 'class component (extends Component)')));
    return m;
  },
};
