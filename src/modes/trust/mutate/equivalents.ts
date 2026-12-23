/**
 * Known equivalent mutants: sites where a rule's change cannot be seen from outside the port, so planting one would
 * measure nothing (issue #308). Each entry names the rules it applies to and the one-line reason; `findSites` drops a
 * match when an entry says so. Add an entry only with evidence that the two programs behave the same, and a test in
 * test/trust/source-mutants-equivalents.test.ts. Internal: not a public interface.
 */

export interface Equivalent {
  id: string;
  /** Rule ids (rules-api.ts, rules-web.ts) this entry applies to. */
  rules: string[];
  /** One line: why the mutant behaves exactly like the clean port. */
  reason: string;
  /** True when the match `m` (with `m.input` the whole file and `m.index` its offset) is equivalent. */
  matches: (m: RegExpExecArray, file: string) => boolean;
}

// the content types Express's res.send(string) writes by itself: `this.type('html')`, which adds `; charset=utf-8`
const EXPRESS_STRING_DEFAULT = new Set(['html', 'text/html', 'text/html;charset=utf-8']);
// Heuristics, kept narrow on purpose: the receiver is recognised by its name (`res`/`response`, as Express code names
// it; a Fastify reply named `res` would be misread) and an `as string` cast is trusted (a Buffer behind it would not be)
// an Express response chain up to the match: `res` (or `response`) then setters that leave Content-Type alone
const EXPRESS_CHAIN_BEFORE =
  /\b(?:res|response)\s*(?:\.\s*(?:status|set|header|append|vary|location|links|cookie)\s*\((?:[^()]|\([^()]*\))*\)\s*)*$/;
// the call right after it sends a string: a quoted or template literal, or a value cast `as string`
const SEND_STRING_AFTER = /^\s*\.send\(\s*(?:['"`]|[^()]*\bas string\s*\))/;

/** Visibility keys whose different literal values are never true together (a navigation entry for one audience). */
const EXCLUSIVE_KEYS = ['display'];
// values that mean "shown to everyone": such an entry can sit next to any other
const SHOWN_TO_ALL = new Set(['all', 'always', 'any']);

const literalOf = (line: string, key: string): string | undefined =>
  new RegExp(`\\b${key}\\s*:\\s*(['"])([^'"\\n]*)\\1`).exec(line)?.[2];

// a knex sort key that names a timestamp the server sets once per row (created, updated, createdAt, updated_at, ...)
const SERVER_TIMESTAMP_KEY = /^(?:[\w$]+\.)?(?:created|updated)(?:_?at)?$/i;
// one earlier `.orderBy('key'[, 'dir'])` call right before the match, in a chain
const ORDER_BY_BEFORE = /\.orderBy\(\s*(['"])([^'"\n]+)\1\s*(?:,\s*(['"])\w+\3\s*)?\)\s*$/;

/** The sort keys written by `.orderBy(...)` calls chained directly before `index`, nearest first. */
const earlierSortKeys = (input: string, index: number): string[] => {
  const keys: string[] = [];
  let before = input.slice(Math.max(0, index - 600), index);
  for (let m = ORDER_BY_BEFORE.exec(before); m; m = ORDER_BY_BEFORE.exec(before)) {
    keys.push(m[2]);
    before = before.slice(0, m.index);
  }
  return keys;
};

export const EQUIVALENTS: Equivalent[] = [
  {
    id: 'express-html-before-send-string',
    rules: ['content-type-call'],
    reason:
      "Express's res.send(string) sets 'text/html; charset=utf-8' when no type is set (express lib/response.js), so dropping that same .type() changes nothing",
    matches: (m) => {
      const value = m[0]
        .slice('.type('.length + 1, -2)
        .toLowerCase()
        .replace(/\s+/g, '');
      if (!EXPRESS_STRING_DEFAULT.has(value)) return false;
      const end = m.index + m[0].length;
      const chain = EXPRESS_CHAIN_BEFORE.exec(m.input.slice(Math.max(0, m.index - 400), m.index));
      // a Content-Type set earlier in the chain would stay once the .type() is gone
      return (
        SEND_STRING_AFTER.test(m.input.slice(end, end + 400)) &&
        !!chain &&
        !/(?<![\w-])content-type(?![\w-])/i.test(chain[0])
      );
    },
  },
  {
    id: 'knex-secondary-sort-after-server-timestamp',
    rules: ['order-knex', 'order-knex-ascending'],
    reason:
      'a sort key after a server-set timestamp only breaks ties, and a timestamp written per row never ties, so flipping the later key never changes the order',
    matches: (m) => earlierSortKeys(m.input, m.index).some((k) => SERVER_TIMESTAMP_KEY.test(k)),
  },
  {
    id: 'swap-exclusive-audience',
    rules: ['swap-adjacent-objects'],
    reason:
      'two list entries for different audiences (display: anonym / authorized) are never shown together, so their order is never visible',
    matches: (m) =>
      EXCLUSIVE_KEYS.some((key) => {
        const a = literalOf(m[2], key);
        const b = literalOf(m[3], key);
        return a !== undefined && b !== undefined && a !== b && !SHOWN_TO_ALL.has(a) && !SHOWN_TO_ALL.has(b);
      }),
  },
];

/** The first known-equivalent entry that covers this match of `rule`, if any. */
export const equivalentOf = (rule: string, m: RegExpExecArray, file: string): Equivalent | undefined =>
  EQUIVALENTS.find((e) => e.rules.includes(rule) && e.matches(m, file));
