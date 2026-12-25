import fs from 'node:fs';
import path from 'node:path';

/**
 * Which states a comparison must judge, and which of them cannot be judged because a capture is not there. A capture that stopped
 * half way leaves files out; comparing only what both folders happen to hold would report "all states pass" for the rest.
 * So a state that one side lacks is a FAILED state, never a skipped one.
 */
export interface StateSet {
  /** Every state to report, sorted. */
  names: string[];
  /** State name -> what is missing, in words. States not listed here are complete. */
  missing: Map<string, string[]>;
  /**
   * Missing states whose only reason is that the port's page did not render (blank, or its own error page) while every capture
   * is there and the original's page loaded. The harness worked; the port drew nothing. A planted-defect run counts such a state
   * as caught when its clean control rendered it (scripts/web-proof/defects-md.py); a proof fails it either way.
   */
  portNotLoaded: Set<string>;
  /**
   * Missing names that are a change inside a step (`changes/<state>.<n>` of a flow action with `changes`) which the original showed
   * in every capture of it and the port never did, while the port followed the changes of that state and its state itself was
   * captured and loaded. The harness worked: the port showed fewer changes (it skipped a toast, a message). Reported as a failing
   * difference, not as "not captured", so a planted-defect run counts it as caught (#1201). Still in `missing`: there is nothing to
   * compare it with.
   */
  portLacksChange: Set<string>;
}

/** The folder a web capture writes the changes inside a step to (drivers/web/capture.ts CHANGES_DIR). */
const CHANGES_FOLDER = 'changes';
/** The marker of a state whose changes were not all followed (drivers/web/flow.ts UNFOLLOWED_SUFFIX). */
const UNFOLLOWED_SUFFIX = '.unfollowed.json';

export function captureNames(dir: string, ext: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(ext) && !f.endsWith('.uia.tree.json') && !/\.failed\.\w+(\.\w+)?$/.test(f))
    .map((f) => f.slice(0, -ext.length))
    .sort();
}

/**
 * `expected` (the states of a flow file, or `--state`) is what must be there. Without it the states are those that EITHER side has.
 * Every noise folder must hold every judged state too: a state captured once has no measured noise.
 */
export function stateSet(o: {
  refDir: string;
  candDir: string;
  ext: '.tree.json' | '.png';
  expected?: string[];
  noise?: [string, string][];
}): StateSet {
  const have = (dir: string, n: string) => fs.existsSync(path.join(dir, `${n}${o.ext}`));
  const names = [
    ...new Set(o.expected ?? [...captureNames(o.refDir, o.ext), ...captureNames(o.candDir, o.ext)]),
  ].sort();
  const missing = new Map<string, string[]>();
  const portNotLoaded = new Set<string>();
  const portLacksChange = new Set<string>();
  const noiseDirs = [...new Set((o.noise ?? []).flat())].filter(
    (d) => path.resolve(d) !== path.resolve(o.refDir) && path.resolve(d) !== path.resolve(o.candDir),
  );
  for (const n of names) {
    const gone = [
      ...(have(o.refDir, n) ? [] : [`the original (${o.refDir})`]),
      ...(have(o.candDir, n) ? [] : [`the port (${o.candDir})`]),
      ...noiseDirs.filter((d) => !have(d, n)).map((d) => `the noise capture ${d}`),
    ];
    // only the port lacks it, and the original showed it in a second capture too: once is not enough to call it a state it shows
    if (gone.length === 1 && !have(o.candDir, n) && noiseDirs.length && lackedChange(o.refDir, o.candDir, n))
      portLacksChange.add(n);
    // a capture with nothing on it is a page that never loaded (an error page, a crash before the first render): not judged
    const captured = !gone.length;
    const origBlank = captured && notLoaded(o.refDir, n);
    if (origBlank)
      gone.push(`the original (${o.refDir}): the page did not load, its capture has no visible element`);
    let portBlank = captured && notLoaded(o.candDir, n);
    if (portBlank)
      gone.push(`the port (${o.candDir}): the page did not load, its capture has no visible element`);
    // the application drew its own error page instead ("Application error"): it threw, and the original's page shell is gone
    const lost = gone.length ? undefined : shellLost(o.refDir, o.candDir, n);
    if (lost) {
      portBlank = true;
      gone.push(
        `the port (${o.candDir}): the page did not load, it threw an exception and shows none of the ${lost} landmarks and headings of the original's state`,
      );
    }
    if (gone.length) missing.set(n, gone);
    if (portBlank && !origBlank) portNotLoaded.add(n);
  }
  return { names, missing, portNotLoaded, portLacksChange };
}

/**
 * Whether `name`, missing only on the port, is a change inside a step that the port never showed: both folders are the `changes/`
 * folders of two web captures, the name is `<state>.<n>`, the original's change is a web tree that shows something, the port
 * followed the changes of `<state>` (its `changes/` has no `<state>.unfollowed.json`: the option was on, no wait was capped, the
 * page settled and no change was dropped by a page load), and the port's own capture of `<state>` (next to its `changes/`) is there,
 * did not fail and loaded. Anything else stays "not captured".
 */
function lackedChange(refDir: string, candDir: string, name: string): boolean {
  if (path.basename(path.resolve(refDir)) !== CHANGES_FOLDER) return false;
  if (path.basename(path.resolve(candDir)) !== CHANGES_FOLDER) return false;
  if (!fs.existsSync(candDir)) return false;
  const m = /^(.+)\.(\d+)$/.exec(name);
  if (!m) return false;
  const state = m[1];
  if (!showsSomething(refDir, name)) return false;
  if (fs.existsSync(path.join(candDir, `${state}${UNFOLLOWED_SUFFIX}`))) return false;
  const portState = path.dirname(path.resolve(candDir));
  if (fs.existsSync(path.join(portState, `${state}.failed.json`))) return false;
  return showsSomething(portState, state);
}

/** Whether `<name>.tree.json` is a web element tree with at least one element that has text, a name or a size. Unreadable: no. */
function showsSomething(dir: string, name: string): boolean {
  const items = webItems(dir, name) ?? [];
  return items.some(
    (i) => (i.text ?? '').trim() || (i.name ?? '').trim() || (i.rect && i.rect.w > 0 && i.rect.h > 0),
  );
}

/** The finding for a change inside a step that the original showed and the port did not (StateSet.portLacksChange). */
export const lackedChangeMessage = (name: string): string => {
  const m = /^(.+)\.(\d+)$/.exec(name);
  return `change "${name}": the port has no change numbered ${m?.[2] ?? '?'} of state "${m?.[1] ?? name}" (it showed fewer changes than the original during its actions), while its state was captured and loaded`;
};

export const LACKED_CHANGE_HINT =
  'The port shows fewer intermediate states than the original (a toast, a message, a loading state it skips). Compare changes/<state>.<n>.png of the original with the port and add what is missing. If the port shows the same states but merges two into one, the numbers shift: the last ones are reported missing.';

/**
 * Whether the element tree of a captured state is empty: no element with text, a name or a size. Only element trees of a web capture
 * (`source: "web"`) are read; a state without a tree is left to the caller.
 */
export function notLoaded(dir: string, name: string): boolean {
  const f = path.join(dir, `${name}.tree.json`);
  if (!fs.existsSync(f)) return false;
  try {
    const t = JSON.parse(fs.readFileSync(f, 'utf8')) as {
      source?: string;
      items?: { text?: string; name?: string; rect?: { w: number; h: number } }[];
    };
    if (t.source !== 'web' || !Array.isArray(t.items)) return false;
    return !t.items.some(
      (i) => (i.text ?? '').trim() || (i.name ?? '').trim() || (i.rect && i.rect.w > 0 && i.rect.h > 0),
    );
  } catch {
    return false;
  }
}

type TreeItem = {
  role?: string;
  kind?: string;
  text?: string;
  name?: string;
  hidden?: boolean;
  visuallyHidden?: boolean;
  rect?: { w: number; h: number };
};

function webItems(dir: string, name: string): TreeItem[] | undefined {
  const f = path.join(dir, `${name}.tree.json`);
  if (!fs.existsSync(f)) return undefined;
  try {
    const t = JSON.parse(fs.readFileSync(f, 'utf8')) as { source?: string; items?: TreeItem[] };
    return t.source === 'web' && Array.isArray(t.items) ? t.items : undefined;
  } catch {
    return undefined;
  }
}

/** Uncaught exceptions in the port's `<state>.page.json` (written with the console check) that the original's does not have. */
function newExceptions(refDir: string, candDir: string, name: string): number {
  const read = (dir: string): string[] | undefined => {
    const f = path.join(dir, `${name}.page.json`);
    if (!fs.existsSync(f)) return undefined;
    try {
      const p = JSON.parse(fs.readFileSync(f, 'utf8')) as { messages?: { kind?: string; text?: string }[] };
      return (p.messages ?? []).filter((m) => m.kind === 'exception').map((m) => m.text ?? '');
    } catch {
      return undefined;
    }
  };
  const cand = read(candDir);
  if (!cand) return 0;
  const ref = new Set(read(refDir) ?? []);
  return cand.filter((t) => !ref.has(t)).length;
}

/** The page shell of a web state: its shown landmarks and headings, each as role, element and words. */
function shellOf(items: TreeItem[]): Set<string> {
  const words = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
  return new Set(
    items
      .filter((i) => (i.role === 'landmark' || i.role === 'heading') && !i.hidden && !i.visuallyHidden)
      .map((i) => `${i.role}|${i.kind ?? ''}|${words(i.text) || words(i.name)}`),
  );
}

/**
 * Whether the port's web state is a page the application replaced with its own error: the port's page threw an uncaught exception
 * the original's did not (recorded in `<state>.page.json` by the console check), AND it lost the whole page shell of the
 * original's state: the original shows at least two landmarks and headings, and the port shows none of them (same role, element
 * and words). Either alone is not enough: a page can throw and still draw (a failing analytics call), and a guard or redirect defect
 * shows another page with no exception, which is a real difference. Returns the size of the original's shell, else undefined.
 */
export function shellLost(refDir: string, candDir: string, name: string): number | undefined {
  const ref = webItems(refDir, name);
  const cand = webItems(candDir, name);
  if (!ref || !cand) return undefined;
  // the positive signal: the port's page threw an exception the original's did not. Without it a lost shell is a wrong page
  // (a guard that let a visitor through, a redirect that did not happen): a real difference, judged as usual
  const thrown = newExceptions(refDir, candDir, name);
  if (!thrown) return undefined;
  const want = shellOf(ref);
  if (want.size < 2) return undefined;
  const have = shellOf(cand);
  for (const k of want) if (have.has(k)) return undefined;
  return want.size;
}

export const missingMessage = (name: string, gone: string[]): string =>
  `state "${name}" was not captured in ${gone.join(' and ')}: it was not judged, so it fails`;

export const MISSING_HINT =
  'Read the log of that capture: the state could not be reached or the capture stopped before it. Capture it again; do not drop it from the flow.';
