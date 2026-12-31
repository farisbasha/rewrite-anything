import fs from 'node:fs';
import path from 'node:path';

import type { ElementTree } from '../../structural/types.js';
import {
  CHANGE_QUIET_MS,
  CHANGES_DIR,
  DEFAULT_DETERMINISM,
  type Determinism,
  type DeviceProfile,
  MAX_HELD_EXTENSION_MS,
  PROFILES,
  type StepOptions,
  type StepReading,
  serveStatic,
  WebSession,
} from './capture.js';
import { UNFOLLOWED_SUFFIX } from './changes-marker.js';

/**
 * One action in a state's script. Every state starts from a fresh page load, so states never depend on each other.
 *
 * `changes: true` on any action also captures each state the page settles in while that action runs (a toast shown, a spinner gone, a
 * list updated), not only where it ends: `<out>/changes/<state>.<n>.png` and `.tree.json`, numbered in order across the state. A
 * change counts when the DOM changed, then stayed still for two frames and 50 ms, and the page looks different from the last one
 * captured; the page's short timeouts are held while it is captured. The state the action ends in is not repeated there.
 *
 * `steps` on any action but `goto` records when the page changes after it, on a clock the capture moves: after the action the page's
 * timers fire step by step (`count` steps of `ms`), the text of the elements in `read` is read after each step, and
 * `<out>/<state>.steps.json` says at which step each one first changed.
 */
export type FlowAction = FlowStep & { changes?: boolean; steps?: StepOptions };

type FlowStep =
  | { tap: string; nth?: number }
  /** Clicks the first visible element the CSS selector finds: for a control with no text (an icon button) or a `div` with a handler. */
  | { click: string }
  | { type: { selector: string; text: string } }
  | { goto: string }
  /** Scrolls the page (or its main scrolling element) to this offset from the top, in dp. Fails when it cannot go that far. */
  | { scroll: number }
  /** Takes the focus off the field that was typed into, so that no focus style is captured. */
  | { blur: true }
  | { wait: number }
  /**
   * Real keystrokes into the element (focused first): every character is a key down and up, so `keydown`, `keypress`,
   * `input` and `keyup` handlers run, as they do for a person typing. Use it for code that listens to keys (jQuery
   * `.on('keyup')`, AngularJS `ng-keyup`, validation plugins); `type` sets the value and fires one `input` event only.
   */
  | { keys: { selector: string; text: string } }
  /** One key press (`Enter`, `Tab`, `Escape`, `Backspace`, `ArrowDown`, `ArrowUp`, `Space` or one character), on the focused element or on `selector` after focusing it. */
  | { press: string; selector?: string }
  /** Chooses the option with this value in a `<select>` and fires `input` and `change`. */
  | { select: { selector: string; value: string } };

const ACTION_KEYS = ['tap', 'click', 'type', 'goto', 'wait', 'keys', 'press', 'select', 'scroll', 'blur'];
/** Keys an action may carry next to its one action key. */
const ACTION_OPTIONS = ['nth', 'selector', 'changes', 'steps'];
const MAX_STEP_MS = 1000;
const MAX_STEPS = 400;

export const PAGE_SCHEMA = 'rwa.web-page.v0';
export const STEPS_SCHEMA = 'rwa.web-steps.v0';

/** `<state>.steps.json`: one run for each action of the state with `steps`. `action` is its index in `actions`. */
export interface StepsFile {
  schema: typeof STEPS_SCHEMA;
  state: string;
  runs: { action: number; ms: number; count: number; reads: StepReading[] }[];
}

/** Why this `steps` value cannot be used, or undefined. */
function badSteps(v: unknown): string | undefined {
  const o = v as StepOptions;
  const whole = (n: unknown, max: number) =>
    Number.isInteger(n) && (n as number) >= 1 && (n as number) <= max;
  if (
    typeof v === 'object' &&
    v !== null &&
    Object.keys(v).every((k) => ['ms', 'count', 'read'].includes(k)) &&
    whole(o.ms, MAX_STEP_MS) &&
    whole(o.count, MAX_STEPS) &&
    Array.isArray(o.read) &&
    o.read.length > 0 &&
    o.read.every((s) => typeof s === 'string' && s.trim() !== '')
  )
    return undefined;
  return `"steps" takes { "ms": 1 to ${MAX_STEP_MS}, "count": 1 to ${MAX_STEPS}, "read": [CSS selectors] }, got ${JSON.stringify(v)}`;
}

export interface FlowState {
  name: string;
  /** Path to open first, overriding the flow's `start` (e.g. `/#/login` for a hash-routed app). */
  start?: string;
  actions?: FlowAction[];
  note?: string;
}

export interface Flow {
  /** Path to open first (default `/`). */
  start?: string;
  /**
   * The frozen clock of both sides, ISO date (default 2026-03-02). The browser's cookie jar keeps real time: a page that sets a
   * cookie expiring one hour after a clock frozen in the past sets a cookie that is already expired, and the sign-in is lost
   * without an error. Set a date in the future for an app that does.
   */
  now?: string;
  /**
   * `running`: the clock starts at `now` on each page load and runs at real speed, so script animations timed by `Date.now()`
   * (jQuery's `fadeIn`, `slideUp`, `animate`) finish. Default `frozen`. A page that shows seconds or a live timer differs between
   * two captures with a running clock: the noise floor shows it.
   */
  clock?: 'frozen' | 'running';
  /**
   * `no-wait`: a capture does not wait for the page's own short timeouts (a toast that removes itself after 4 s is captured while
   * it shows). Default `wait`. Only for a flow whose two sides are both web pages captured by this driver: a native capture cannot
   * be taken inside such a timer.
   */
  timeouts?: 'wait' | 'no-wait';
  states: FlowState[];
}

export function loadFlow(file: string): Flow {
  const flow = JSON.parse(fs.readFileSync(file, 'utf8')) as Flow;
  if (!Array.isArray(flow.states) || flow.states.length === 0)
    throw new Error(`${file}: "states" must be a non-empty array`);
  for (const s of flow.states) {
    if (!s.name || /[^\w.-]/.test(s.name))
      throw new Error(`${file}: bad state name "${s.name}" (use letters, digits, - _ .)`);
    // An action the driver does not know would be skipped and the state captured without it: refuse the file instead.
    for (const a of s.actions ?? []) {
      const known = Object.keys(a ?? {}).filter((k) => ACTION_KEYS.includes(k));
      if (known.length !== 1)
        throw new Error(
          `${file}: state "${s.name}": every action needs exactly one of ${ACTION_KEYS.join(', ')}, got ${JSON.stringify(a)}`,
        );
      // a misspelt option ("change") would be ignored the same way
      const unknown = Object.keys(a).filter((k) => !ACTION_KEYS.includes(k) && !ACTION_OPTIONS.includes(k));
      if (unknown.length)
        throw new Error(
          `${file}: state "${s.name}": unknown key ${unknown.map((k) => JSON.stringify(k)).join(', ')} in action ${JSON.stringify(a)} (an action takes one of ${ACTION_KEYS.join(', ')}, and ${ACTION_OPTIONS.join(', ')})`,
        );
      if (a.changes !== undefined && typeof a.changes !== 'boolean')
        throw new Error(
          `${file}: state "${s.name}": "changes" must be true or false, got ${JSON.stringify(a.changes)}`,
        );
      // the changes are captured while the page's short timeouts are held; with no-wait they are not tracked at all
      if (a.changes && flow.timeouts === 'no-wait')
        throw new Error(
          `${file}: state "${s.name}": "changes" needs "timeouts": "wait" (the default); with "no-wait" the capture is taken inside the timeouts already`,
        );
      if (a.steps === undefined) continue;
      const bad = badSteps(a.steps);
      if (bad) throw new Error(`${file}: state "${s.name}": ${bad}`);
      if (a.changes)
        throw new Error(
          `${file}: state "${s.name}": an action takes "changes" or "steps", not both: each moves the page's timers its own way`,
        );
      if ('goto' in a)
        throw new Error(
          `${file}: state "${s.name}": "steps" does not go on a "goto": only the timers of the page the action runs on can be stepped`,
        );
      if (flow.clock === 'running')
        throw new Error(
          `${file}: state "${s.name}": "steps" cannot be used with "clock": "running": the clock moves only with the steps`,
        );
      if (flow.timeouts === 'no-wait')
        throw new Error(`${file}: state "${s.name}": "steps" needs "timeouts": "wait" (the default)`);
    }
  }
  if (flow.now !== undefined && Number.isNaN(Date.parse(flow.now)))
    throw new Error(`${file}: "now" must be an ISO date, got "${flow.now}"`);
  if (flow.clock !== undefined && flow.clock !== 'frozen' && flow.clock !== 'running')
    throw new Error(`${file}: "clock" must be "frozen" or "running", got ${JSON.stringify(flow.clock)}`);
  if (flow.timeouts !== undefined && flow.timeouts !== 'wait' && flow.timeouts !== 'no-wait')
    throw new Error(`${file}: "timeouts" must be "wait" or "no-wait", got ${JSON.stringify(flow.timeouts)}`);
  return flow;
}

export interface CaptureFlowOptions {
  /** URL (`http://...`) or a built app folder that is served locally. */
  target: string;
  flow: Flow;
  outDir: string;
  device?: string;
  profile?: DeviceProfile;
  determinism?: Determinism | false;
  /** Folder for the private Chrome profiles (one fresh profile per state, removed afterwards). Default: system temp. */
  userDataRoot?: string;
  /**
   * A state that cannot be reached: called with the error, and the other states are still captured. `<state>.failed.json` is written. Without it the
   * first failure ends the capture. Either way the state has no tree, so a comparison fails it.
   */
  onFailed?: (state: string, error: Error) => void;
  /** Write `<state>.page.json`: the address, and the console errors and uncaught exceptions of every page the state loaded. */
  console?: boolean;
  /** After each state, load its address once more with JavaScript off and write that into `<outDir>/no-js/`: what the server sent. */
  noJs?: boolean;
  /** Where a warning about the capture goes (default: stderr). Called at most once per kind per capture. */
  warn?: (message: string) => void;
}

/**
 * A Vue 3 application on the page: Vue 3 sets `__vue_app__` on the element it mounts to. With a frozen clock its click handling can
 * skip a nested listener (docs/web-proofs.md, "Vue 3 and the frozen clock").
 */
const HAS_VUE3 = `(() => { try { return [...document.querySelectorAll('*')].some((e) => e.__vue_app__ !== undefined); } catch { return false; } })()`;

export const VUE3_FROZEN_CLOCK_WARNING =
  'this page is a Vue 3 application and the clock is frozen: Vue 3 skips a click handler when a listener of a child handled the same event before it (it compares Date.now() stamps), so a state after a click can differ from what a person sees. If a click on a link inside a menu or dropdown does not close it, put "clock": "running" in the flow file. See docs/web-proofs.md, "Vue 3 and the frozen clock".';

export async function captureFlow(o: CaptureFlowOptions): Promise<Record<string, ElementTree>> {
  const profile = o.profile ?? PROFILES[o.device ?? 'galaxy-a22-5g'];
  if (!profile) throw new Error(`unknown device "${o.device}". Known: ${Object.keys(PROFILES).join(', ')}`);
  const trees: Record<string, ElementTree> = {};
  const fromFlow =
    o.determinism === undefined && (o.flow.now || o.flow.clock || o.flow.timeouts)
      ? {
          ...DEFAULT_DETERMINISM,
          ...(o.flow.now ? { now: new Date(o.flow.now).toISOString() } : {}),
          ...(o.flow.clock ? { clock: o.flow.clock } : {}),
          ...(o.flow.timeouts ? { timeouts: o.flow.timeouts } : {}),
        }
      : o.determinism;
  // `changes` pauses the page's timers while it captures: that needs the shim, with the page's timeouts waited for
  const usesChanges = o.flow.states.some((s) => (s.actions ?? []).some((a) => a.changes));
  if (usesChanges && (fromFlow === false || fromFlow?.timeouts === 'no-wait'))
    throw new Error(
      fromFlow === false
        ? 'a flow with "changes" on an action needs the deterministic page (no --no-deterministic): the page\'s timers are paused while a change is captured'
        : 'a flow with "changes" on an action needs "timeouts": "wait" (the default)',
    );
  // `steps` fires those timers itself, on a clock that only it moves
  const usesSteps = o.flow.states.some((s) => (s.actions ?? []).some((a) => a.steps));
  if (usesSteps && fromFlow === false)
    throw new Error(
      'a flow with "steps" on an action needs the deterministic page (no --no-deterministic): the capture moves the page\'s clock',
    );
  if (usesSteps && fromFlow && (fromFlow.clock === 'running' || fromFlow.timeouts === 'no-wait'))
    throw new Error(
      'a flow with "steps" on an action cannot be used with "clock": "running" or "timeouts": "no-wait"',
    );
  const determinism: Determinism | false | undefined =
    usesChanges || usesSteps
      ? {
          ...(fromFlow || DEFAULT_DETERMINISM),
          pauseTimers: true,
          ...(usesSteps ? { stepTimers: true } : {}),
        }
      : fromFlow;
  const served = /^https?:\/\//.test(o.target) ? null : await serveStatic(o.target);
  const base = (served?.url ?? o.target).replace(/\/$/, '');
  const frozen = determinism !== false && determinism?.clock !== 'running';
  const changesDir = path.join(o.outDir, CHANGES_DIR);
  let warnedVue3 = false;
  try {
    for (const state of o.flow.states) {
      // an earlier capture of this state must not stand in for one that fails now
      for (const ext of ['png', 'tree.json', 'failed.json', 'steps.json'])
        fs.rmSync(path.join(o.outDir, `${state.name}.${ext}`), { force: true });
      removeChanges(changesDir, state.name);
      let changes = 0;
      // why the changes of this state were not all followed: the judge then never reads a change missing here as a skipped state
      const unfollowed = new Set<Unfollowed>();
      if (!(state.actions ?? []).some((a) => a.changes)) unfollowed.add('no-changes-option');
      const userDataDir = o.userDataRoot ? fs.mkdtempSync(path.join(o.userDataRoot, 'chrome-')) : undefined;
      const s = await WebSession.open({ profile, determinism, userDataDir });
      try {
        await s.goto(base + (state.start ?? o.flow.start ?? '/'));
        const runs: StepsFile['runs'] = [];
        for (const [index, a] of (state.actions ?? []).entries()) {
          if (frozen && !warnedVue3 && ('tap' in a || 'click' in a) && (await s.eval<boolean>(HAS_VUE3))) {
            warnedVue3 = true;
            (o.warn ?? ((m) => console.error(`warning: ${m}`)))(VUE3_FROZEN_CLOCK_WARNING);
          }
          if (a.changes) await s.watchChanges(changesDir, state.name, changes);
          const before = a.steps && (await s.startSteps(a.steps.read));
          if ('tap' in a) await s.tapText(a.tap, a.nth ?? 0);
          else if ('click' in a) await s.clickSelector(a.click);
          else if ('type' in a) await s.type(a.type.selector, a.type.text);
          else if ('goto' in a) await s.goto(base + a.goto);
          else if ('scroll' in a) await s.scrollTo(a.scroll);
          else if ('blur' in a) await s.blur();
          else if ('wait' in a) await new Promise((r) => setTimeout(r, a.wait));
          else if ('keys' in a) await s.keys(a.keys.selector, a.keys.text);
          else if ('press' in a) await s.press(a.press, a.selector);
          else if ('select' in a) await s.select(a.select.selector, a.select.value);
          else throw new Error(`unknown action ${JSON.stringify(a)}`);
          if (a.steps && before) {
            const reads = await s.runSteps(a.steps, before);
            runs.push({ action: index, ms: a.steps.ms, count: a.steps.count, reads });
            for (const r of reads)
              if (r.first === null && r.before.length === 0)
                (o.warn ?? ((m) => console.error(`warning: ${m}`)))(
                  `state "${state.name}": ${JSON.stringify(r.selector)} in "read" showed no text before the action or at any step`,
                );
          }
          if (a.changes) {
            const r = await s.stopChanges();
            changes = r.last;
            if (r.capped) unfollowed.add('capped');
            if (r.neverSettled) unfollowed.add('never-settled');
            if (r.dropped) unfollowed.add('navigated');
            if (r.capped)
              (o.warn ?? ((m) => console.error(`warning: ${m}`)))(
                `state "${state.name}": the wait after an action with "changes" used its whole ${MAX_HELD_EXTENSION_MS / 1000} s extension for paused timers, so the page may have changed further after the last change captured`,
              );
            if (r.neverSettled)
              (o.warn ?? ((m) => console.error(`warning: ${m}`)))(
                `state "${state.name}": the page changed during an action with "changes" but never stayed still for two frames and ${CHANGE_QUIET_MS} ms (something redraws on every frame), so no change was captured`,
              );
          }
        }
        trees[state.name] = await s.capture(path.join(o.outDir, state.name));
        if (runs.length)
          fs.writeFileSync(
            path.join(o.outDir, `${state.name}.steps.json`),
            `${JSON.stringify({ schema: STEPS_SCHEMA, state: state.name, runs } satisfies StepsFile, null, 2)}\n`,
          );
        if (unfollowed.size && (usesChanges || fs.existsSync(changesDir))) {
          fs.mkdirSync(changesDir, { recursive: true });
          fs.writeFileSync(
            path.join(changesDir, `${state.name}${UNFOLLOWED_SUFFIX}`),
            `${JSON.stringify({ state: state.name, reasons: [...unfollowed] }, null, 2)}\n`,
          );
        }
        if (o.console)
          fs.writeFileSync(
            path.join(o.outDir, `${state.name}.page.json`),
            `${JSON.stringify({ schema: PAGE_SCHEMA, ...(await s.pageLog(base)) }, null, 2)}\n`,
          );
        if (o.noJs) await s.captureWithoutJs(path.join(o.outDir, 'no-js', state.name));
      } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e));
        // a state that was not reached has no changes either: half a sequence would be compared as if it were all of it
        removeChanges(changesDir, state.name);
        if (!o.onFailed) throw error;
        fs.mkdirSync(o.outDir, { recursive: true });
        fs.writeFileSync(
          path.join(o.outDir, `${state.name}.failed.json`),
          `${JSON.stringify({ state: state.name, error: error.message }, null, 2)}\n`,
        );
        o.onFailed(state.name, error);
      } finally {
        await s.close();
        if (userDataDir)
          fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
      }
    }
  } finally {
    await served?.close();
  }
  return trees;
}

/**
 * Why the changes of a state were not all followed, written to `changes/<state>.unfollowed.json`: no action of the state has
 * `changes`, the wait after an action used its whole extension (`capped`), the page never stayed still (`never-settled`), or a
 * change was dropped because the page navigated while it was captured (`navigated`). Only in a flow that uses `changes`, or when
 * the folder is already there. The judge (state-set.ts) never reads a change this state lacks as one the port skipped.
 */
type Unfollowed = 'no-changes-option' | 'capped' | 'never-settled' | 'navigated';

/** Removes `<dir>/<state>.<n>.png` and `.tree.json` and the state's marker: what an earlier capture of this state wrote. */
function removeChanges(dir: string, state: string): void {
  if (!fs.existsSync(dir)) return;
  const prefix = `${state}.`;
  for (const f of fs.readdirSync(dir)) {
    const rest = f.startsWith(prefix) ? f.slice(prefix.length) : '';
    if (/^\d+\.(png|png\.part|tree\.json)$/.test(rest) || `.${rest}` === UNFOLLOWED_SUFFIX)
      fs.rmSync(path.join(dir, f), { force: true });
  }
}
