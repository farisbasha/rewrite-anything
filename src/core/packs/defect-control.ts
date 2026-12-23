/**
 * Planted defects are scored against the control run (#841). The control is the unchanged port, run and judged exactly like
 * every planted defect. A defect counts as **caught** only through what it adds to the control: a failing key (an API finding
 * id, or a web (check, viewport, state) that fails) that the control run does not have. A defect whose failing keys are all
 * failing in the control already is **already failing in control**: it is not evidence and is never counted as caught. It stays
 * in the number of judged defects, so a dirty control can only lower the caught count, never raise the rate by leaving rows out.
 * A defect with no failing key is **missed**.
 *
 * With a clean control (no failing key) the result is the one of the old rule "at least one failing key": every key is beyond.
 *
 * Keys are plain strings. Callers build them so that a key names the same thing in both runs:
 * - API: the finding id (`area:step:category[:key]`, stable across runs, the step names the request) of every finding that counts
 *   (not waived, not noise, not a cascade), see {@link apiFindingKeys}.
 * - web: `<check source>|<state>` for every state the check fails (a state that was not captured has its own key, so a defect
 *   that blanks a page the control renders is beyond), see {@link webReportKeys}. Finding messages are never keys: they carry
 *   measured values, so run-to-run jitter on a state the control already fails would read as "added" and bring the bug back.
 */

export type ControlResult = 'caught' | 'missed' | 'already-failing-in-control';

export interface ControlScore {
  result: ControlResult;
  /** Failing keys of the defect run the control run does not have: the only evidence that counts. */
  beyond: string[];
  /** Failing keys of the defect run the control run has too: not evidence. */
  shared: string[];
}

/** Scores one defect run against the control run of the same proof (same requests or states, same arguments). */
export function scoreAgainstControl(control: Iterable<string>, defect: Iterable<string>): ControlScore {
  const base = new Set(control);
  const beyond: string[] = [];
  const shared: string[] = [];
  for (const k of new Set(defect)) (base.has(k) ? shared : beyond).push(k);
  return {
    result: beyond.length ? 'caught' : shared.length ? 'already-failing-in-control' : 'missed',
    beyond,
    shared,
  };
}

/** The words a DEFECTS.md uses for a result. */
export const RESULT_LABEL: Record<ControlResult, string> = {
  caught: 'caught',
  missed: 'missed',
  'already-failing-in-control': 'already failing in control',
};

interface ApiFindingLike {
  id?: string;
  summary?: string;
  waiver?: unknown;
  noise?: unknown;
  cascade?: unknown;
}

/**
 * The keys of an API run: the ids of the findings that count (not waived, not noise, not a cascade). A finding without an id
 * (none of `rwa prove api`'s; a hand-made or old findings.json) is keyed by its summary, so it is never dropped.
 */
export function apiFindingKeys(
  findings: readonly ApiFindingLike[],
  opts: { unstableSteps?: string[] } = {},
): string[] {
  const unstable = opts.unstableSteps ?? [];
  return findings
    .filter((f) => !f.waiver && !f.noise && !f.cascade)
    .map((f) => (typeof f.id === 'string' ? f.id : `(no id) ${f.summary ?? ''}`))
    .filter((id) => !unstable.some((u) => id.startsWith(`response:${u}:`)));
}

interface WebStateLike {
  verdict?: string;
  notCaptured?: boolean;
  notLoaded?: string;
}

/**
 * The keys of one web comparison report (`rwa web compare --json`, structural or pixel, or `rwa web console`): one key per state
 * the report fails, `<source>|<state>`, and `<source>|<state>|not-captured` for a state one side has no capture of. `source`
 * names the check and viewport (for example the report's file name, `cmp-q.json` or `judge/phone/pixel.json`), so a state that
 * fails one check is not matched with the same state failing another.
 */
export function webReportKeys(source: string, report: { states?: Record<string, WebStateLike> }): string[] {
  const out: string[] = [];
  for (const [state, s] of Object.entries(report.states ?? {})) {
    if (s.notCaptured) out.push(`${source}|${state}|not-captured`);
    else if (s.verdict === 'fail') out.push(`${source}|${state}`);
  }
  return out;
}

/**
 * The keys of a results.tsv row that lists its failing states in a last column (`state@viewport (check), ...`, as the
 * gatsby-to-astro mutants.sh writes it). Empty cells give no key, and neither does `-`, the placeholder a runner writes for a row
 * with no failing state (a `-` read as a key made a missed defect look "already failing in control", because the control's `-`
 * matched it).
 */
export function failingColumnKeys(cell: string): string[] {
  return cell
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== '' && s !== '-');
}

/**
 * The keys of a results.tsv row that only has one verdict per check (`pass`, `fail`, `blank`): the check is the scope, so a
 * check the control already fails can no longer catch anything, the rule the empadmin hosted re-run applied by hand. `blank`
 * (the port's page did not render) is its own key: a defect that blanks a page is beyond a control that rendered it.
 */
export function checkVerdictKeys(checks: readonly string[], cells: readonly string[]): string[] {
  const out: string[] = [];
  checks.forEach((c, i) => {
    const v = cells[i];
    if (v === 'fail') out.push(`${c}|fail`);
    else if (v === 'blank') out.push(`${c}|blank`);
  });
  return out;
}
