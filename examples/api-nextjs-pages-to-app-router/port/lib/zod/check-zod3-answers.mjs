// Pins the original's validation answers on zod 4. zod3-answers.json holds what the ORIGINAL's lib/zod (zod 3.25.76)
// answers for 2,047 inputs to its 26 schemas: the `Validation Error: ...` message or the parsed value, and the form field
// errors (`error.formErrors.fieldErrors` in the original). This script loads this port's lib/zod with the zod it has
// installed and fails on any answer that differs.
//
//   npm ci && node lib/zod/check-zod3-answers.mjs
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspect } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const requireFromPort = createRequire(join(root, 'package.json'));
const ts = requireFromPort('typescript');

// The Role enum of prisma/schema.prisma, without generating the Prisma client.
const prismaClient = {
  Role: { ADMIN: 'ADMIN', OWNER: 'OWNER', MEMBER: 'MEMBER' },
};

// A small CommonJS loader for the port's TypeScript files (lib/zod and the lib files it imports).
const modules = new Map();
const load = (file) => {
  if (modules.has(file)) return modules.get(file).exports;
  const module = { exports: {} };
  modules.set(file, module);
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: file,
  });
  const localRequire = (spec) => {
    if (spec === '@prisma/client') return prismaClient;
    if (spec.startsWith('.') || spec.startsWith('@/lib/')) {
      const base = spec.startsWith('@/lib/')
        ? join(root, 'lib', spec.slice(6))
        : resolve(dirname(file), spec);
      for (const candidate of [`${base}.ts`, join(base, 'index.ts')]) {
        if (existsSync(candidate)) return load(candidate);
      }
    }
    return requireFromPort(spec);
  };
  new Function('require', 'module', 'exports', outputText)(
    localRequire,
    module,
    module.exports
  );
  return module.exports;
};

const lib = load(join(here, 'index.ts'));
const zodVersion = requireFromPort('zod/package.json').version;

const decode = (v) => {
  if (Array.isArray(v)) return v.map(decode);
  if (v && typeof v === 'object') {
    if ('$u' in v) return undefined;
    if ('$x' in v) return 'x'.repeat(v.$x);
    if ('$img' in v) return `data:image/png;base64,${'A'.repeat(v.$img)}`;
    if ('$email' in v) return `${'x'.repeat(v.$email)}@b.com`;
    if ('$list' in v)
      return Array.from({ length: v.$list }, () => 'member.created');
    if ('$top' in v) return v.$top === 'undefined' ? undefined : v.$top;
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, decode(x)])
    );
  }
  return v;
};
const show = (v) =>
  inspect(v, { depth: 10, breakLength: Infinity, maxStringLength: 60 });
const short = (s) =>
  typeof s === 'string' && s.length > 300
    ? { length: s.length, sha256: createHash('sha256').update(s).digest('hex') }
    : s;

const answer = (schema, input) => {
  let api;
  try {
    api = { ok: short(show(lib.validateWithSchema(schema, input))) };
  } catch (e) {
    api = { error: short(e.message) };
  }
  let form = null;
  try {
    schema.parse(input);
  } catch (e) {
    form = Object.fromEntries(
      Object.entries(lib.fieldErrors(e)).map(([k, v]) => [k, v.map(short)])
    );
  }
  return { api, form };
};

const { cases } = JSON.parse(
  readFileSync(join(here, 'zod3-answers.json'), 'utf8')
);
let failed = 0;
for (const c of cases) {
  const got = answer(lib[c.schema], decode(c.input));
  if (JSON.stringify(got) !== JSON.stringify({ api: c.api, form: c.form })) {
    failed++;
    if (failed <= 10) {
      console.log(`DIFF ${c.schema} ${JSON.stringify(c.input)}`);
      console.log(
        `  original: ${JSON.stringify({ api: c.api, form: c.form })}`
      );
      console.log(`  port:     ${JSON.stringify(got)}`);
    }
  }
}
console.log(
  `zod ${zodVersion}: ${cases.length - failed}/${cases.length} answers match the original`
);
process.exit(failed ? 1 : 0);
