import type { Adb } from './adb.js';
import type { UiNode } from './uidump.js';

/**
 * One view of the "View Hierarchy" that `dumpsys activity top` prints for an activity: its bounds in window pixels (the
 * parent's origin added up; scrolling and translations are not in the dump) and its path of child indices from the root.
 */
export interface ViewNode {
  cls: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Child index at each level, root first. A later index is a later child, which a plain ViewGroup draws on top. */
  path: number[];
}

const VIEW_LINE = /^(\s*)([\w.$]+)\{[0-9a-f]+ [^ ]+ [^ ]+ (-?\d+),(-?\d+)-(-?\d+),(-?\d+)/;

/**
 * The view tree of the front activity of `pkg` from `dumpsys activity top`: the last "View Hierarchy" section printed
 * under an `ACTIVITY <pkg>/...` header (the dump lists every visible task's top activity, the launcher's too). Null when
 * the dump has no such section.
 */
export function parseActivityTop(text: string, pkg: string): ViewNode[] | null {
  const lines = text.split('\n');
  let section: string[] | null = null;
  let activity: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    const a = /^\s*ACTIVITY ([\w.]+)\//.exec(lines[i]);
    if (a) {
      activity = a[1];
      continue;
    }
    if (activity !== pkg || !/^\s*View Hierarchy:\s*$/.test(lines[i])) continue;
    const base = lines[i].search(/\S/);
    const body: string[] = [];
    for (let k = i + 1; k < lines.length; k++) {
      if (lines[k].trim() === '') continue;
      if (lines[k].search(/\S/) <= base) break;
      body.push(lines[k]);
    }
    section = body;
  }
  if (!section) return null;
  const nodes: ViewNode[] = [];
  // stack of [indent, absolute x, absolute y, path, next child index]
  const stack: { indent: number; x: number; y: number; path: number[]; next: number }[] = [];
  for (const line of section) {
    const indent = line.search(/\S/);
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const parent = stack[stack.length - 1];
    const m = VIEW_LINE.exec(line);
    // the DecorView line has no bounds: it is the window's origin
    const [l, t, r, b] = m ? [Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6])] : [0, 0, 0, 0];
    const index = parent ? parent.next++ : 0;
    const path = parent ? [...parent.path, index] : [0];
    const x = (parent?.x ?? 0) + l;
    const y = (parent?.y ?? 0) + t;
    if (m) nodes.push({ cls: m[2], x, y, w: r - l, h: b - t, path });
    stack.push({ indent, x, y, path, next: 0 });
  }
  return nodes;
}

/** -1 when path `a` is drawn before `b` (an earlier child somewhere up the tree), 1 when after, 0 when one holds the other. */
export function comparePaths(a: number[], b: number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
  return 0;
}

/**
 * Which of two sibling subtrees of a uiautomator dump the application draws on top, from the activity's view tree.
 * uiautomator lists a parent's children in accessibility order, which is not the drawing order: react-native-screens
 * lists the front-most screen first, a Xamarin.Forms modal comes after the page it covers. The view tree's child order is
 * the drawing order of a plain ViewGroup (ViewGroup.dispatchDraw draws children in index order). Each labelled node of
 * one subtree is matched to the views with exactly its bounds; the pair of subtrees is ordered by the first index where
 * their views' paths part, by majority over all matched pairs. Returns 1 when `b` is in front, -1 when `a` is, 0 when the
 * view tree cannot tell (no match, a tie, or bounds shared by both).
 */
export function frontByViewTree(uiNodes: UiNode[], a: number, b: number, views: ViewNode[]): number {
  const labelledUnder = (root: number): UiNode[] => {
    const out: UiNode[] = [];
    uiNodes.forEach((n, i) => {
      if (!(n.text || n.desc)) return;
      for (let k = i; k >= 0; k = uiNodes[k].parent)
        if (k === root) {
          out.push(n);
          return;
        }
    });
    return out;
  };
  const key = (n: { x: number; y: number; w: number; h: number }) => `${n.x},${n.y},${n.w},${n.h}`;
  const byBounds = new Map<string, number[][]>();
  for (const v of views) byBounds.set(key(v), [...(byBounds.get(key(v)) ?? []), v.path]);
  const paths = (root: number) => labelledUnder(root).flatMap((n) => byBounds.get(key(n)) ?? []);
  const pa = paths(a);
  const pb = paths(b);
  const shared = new Set(pa.map((p) => p.join('.')));
  const onlyB = pb.filter((p) => !shared.has(p.join('.')));
  const onlyA = pa.filter((p) => !new Set(pb.map((q) => q.join('.'))).has(p.join('.')));
  let vote = 0;
  for (const p of onlyA) for (const q of onlyB) vote += comparePaths(p, q);
  return vote > 0 ? -1 : vote < 0 ? 1 : 0;
}

/** The view tree of the application a uiautomator dump shows (its root's package), or null when it cannot be read. */
export async function frontViewTree(
  adb: Pick<Adb, 'activityTop'>,
  nodes: UiNode[],
): Promise<ViewNode[] | null> {
  const pkg = nodes.find((n) => n.parent === -1)?.pkg;
  if (!pkg) return null;
  try {
    return parseActivityTop(await adb.activityTop(), pkg);
  } catch {
    return null;
  }
}
