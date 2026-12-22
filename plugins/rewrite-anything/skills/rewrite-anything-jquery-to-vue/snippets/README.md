# Snippets

The flow file and the capture and compare loop are the same as in [jquery-to-react](../../jquery-to-react/snippets/README.md):
jQuery applications are often several pages linked by forms and `location.href`, and they fade panels in and out, so the flow uses
`"clock": "running"` and waits for each fade. The proof's whole flow is
[examples/job-listing/flow.json](../examples/job-listing/flow.json).

A Vite config for a multi-page port whose templates keep the original's whitespace (`dom.03`, `dom.17`):

```ts
import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

const page = (name: string) => resolve(import.meta.dirname, `${name}.html`);
export default defineConfig({
  base: '',
  plugins: [vue({ template: { compilerOptions: { whitespace: 'preserve' } } })],
  build: { rollupOptions: { input: { index: page('index'), signin: page('signin') } } },
});
```
