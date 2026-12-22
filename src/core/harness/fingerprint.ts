import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { canonical, sha256 } from './journal.js';
import { HARNESS_DIR } from './layout.js';
import { DEFAULT_CONFIG } from './plan.js';
import { globToRegExp } from './routes.js';

/** Folders never part of a fingerprint: dependencies, build output, caches, rwa's own work folder. */
export const SKIP_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.build',
  'out',
  '.next',
  '.nuxt',
  '.expo',
  '.gradle',
  '.idea',
  '.vscode',
  'Pods',
  'DerivedData',
  'target',
  '__pycache__',
  '.venv',
  'venv',
  '.pytest_cache',
  '.turbo',
  'coverage',
  'vendor',
  HARNESS_DIR,
]);

/** Files under `dir` (posix, relative to `root`): git's tracked and untracked-not-ignored files, else a walk. */
export function listFiles(root: string, dir: string): string[] {
  const abs = path.resolve(root, dir);
  if (!fs.existsSync(abs)) return [];
  if (fs.statSync(abs).isFile()) return [path.relative(root, abs).split(path.sep).join('/')];
  const git = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '.'], {
    cwd: abs,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  let rels: string[];
  if (git.status === 0) {
    rels = git.stdout
      .split('\0')
      .filter(Boolean)
      .filter((f) => !f.split('/').some((seg) => SKIP_DIRS.has(seg)))
      .filter((f) => fs.existsSync(path.join(abs, f)));
  } else {
    rels = [];
    const walk = (d: string, rel: string) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (e.isDirectory()) {
          if (!SKIP_DIRS.has(e.name)) walk(path.join(d, e.name), rel ? `${rel}/${e.name}` : e.name);
        } else if (e.isFile()) rels.push(rel ? `${rel}/${e.name}` : e.name);
      }
    };
    walk(abs, '');
  }
  const prefix = path.relative(root, abs).split(path.sep).join('/');
  return rels.map((f) => (prefix ? `${prefix}/${f}` : f)).sort();
}

/** sha256 over the sorted (path, content hash) pairs. */
export function hashFiles(root: string, files: string[]): string {
  const h = crypto.createHash('sha256');
  for (const f of [...new Set(files)].sort()) {
    h.update(f);
    h.update('\0');
    h.update(
      crypto
        .createHash('sha256')
        .update(fs.readFileSync(path.join(root, f)))
        .digest(),
    );
  }
  return `sha256:${h.digest('hex')}`;
}

/** A root-relative folder in one spelling: posix, no `./`, no trailing slash; the root is ''. */
function normDir(d: string): string {
  const n = path.posix.normalize(d.split('\\').join('/')).replace(/\/+$/, '');
  return n === '.' ? '' : n;
}

const under = (f: string, d: string) => d === '' || f === d || f.startsWith(`${d}/`);

/**
 * The port folder, when it sits strictly inside an original folder (a single-folder original with the port in a
 * subfolder): its files are the port's, not the original's, so the original fingerprint leaves them out. Nothing is
 * left out when the port is the root, outside every original folder, or equal to or above one of them: then
 * leaving it out would hide original files.
 */
export function portInsideOriginal(dirs: string[], portDir: string | undefined): string[] {
  if (portDir === undefined) return [];
  const port = normDir(portDir);
  if (port === '' || port === '..' || port.startsWith('../')) return [];
  const orig = dirs.map(normDir);
  if (orig.some((d) => under(d, port))) return [];
  return orig.some((d) => under(port, d)) ? [port] : [];
}

/**
 * rwa's own files at the project root, by exact root-relative name: the judge config of each mode. They are written
 * after gate G3 (scaffold) and the judge lock covers them (G14), so in a single-folder original they are not part of
 * the original. The same names anywhere else, or similar names, still count. `.rewrite-anything/` is in SKIP_DIRS.
 */
export const OWN_ROOT_FILES: readonly string[] = [...new Set(Object.values(DEFAULT_CONFIG))].sort();

/**
 * True when the root-relative file `f` counts as part of the original, the same files `originalFingerprint` hashes
 * (for a diff, where `listFiles` cannot be used): under one of `dirs`, not in a skipped folder below it
 * (`SKIP_DIRS`), not under an `exclude` folder (see `portInsideOriginal`) and not one of rwa's own root files.
 */
export function inOriginal(f: string, dirs: string[], exclude: string[] = []): boolean {
  const rel = normDir(f);
  if (rel === '' || rel === '..' || rel.startsWith('../') || OWN_ROOT_FILES.includes(rel)) return false;
  if (exclude.map(normDir).some((x) => x !== '' && under(rel, x))) return false;
  return dirs.map(normDir).some((d) => {
    if (rel === d) return true; // an original "folder" that is a single file
    if (!under(rel, d)) return false;
    const below = d === '' ? rel : rel.slice(d.length + 1);
    return !below.split('/').some((seg) => SKIP_DIRS.has(seg));
  });
}

/**
 * Original fingerprint over its folders, without the files under `exclude` (root-relative folders, see
 * `portInsideOriginal`) and without rwa's own root files (`OWN_ROOT_FILES`). A change means `original-changed`:
 * prove refuses.
 */
export function originalFingerprint(root: string, dirs: string[], exclude: string[] = []): string {
  const skip = exclude.map(normDir).filter((x) => x !== '');
  return hashFiles(
    root,
    dirs
      .flatMap((d) => listFiles(root, d))
      .filter((f) => !OWN_ROOT_FILES.includes(f) && !skip.some((x) => under(f, x))),
  );
}

/** Files of the port that match any of the root-relative globs. */
export function filesMatching(root: string, portDir: string, globs: string[], all?: string[]): string[] {
  if (globs.length === 0) return [];
  const res = globs.map(globToRegExp);
  return (all ?? listFiles(root, portDir)).filter((f) => res.some((r) => r.test(f)));
}

/** Keys of a judge config that run or build the two sides; they are not part of what the judge decides. */
export const RIG_KEYS = new Set([
  'title',
  'original',
  'native',
  'old',
  'new',
  'outDir',
  'seed',
  'build',
  'start',
]);

/**
 * The part of a judge config the lock covers: everything but the rig keys, with the content digest of every corpus
 * or fixture file it names (a `file` key pointing at an existing file), so editing an imported corpus counts too.
 */
export function judgeView(config: Record<string, unknown>, configDir: string): Record<string, unknown> {
  const files: Record<string, string> = {};
  const scan = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(scan);
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
        if ((k === 'file' || k === 'spec' || k === 'collection') && typeof x === 'string') {
          const f = path.resolve(configDir, x);
          if (fs.existsSync(f) && fs.statSync(f).isFile()) files[x] = sha256(fs.readFileSync(f));
        } else scan(x);
      }
  };
  const view = Object.fromEntries(Object.entries(config).filter(([k]) => !RIG_KEYS.has(k)));
  scan(view);
  return Object.keys(files).length ? { ...view, $files: files } : view;
}

export function judgeFingerprint(view: Record<string, unknown>): string {
  return sha256(canonical(view));
}
