/**
 * Where the comments of a source file are, so a mutation rule never plants its mistake in one (a changed comment cannot
 * change behaviour: it is an equivalent mutant, issue #308). Internal: not a public interface.
 *
 * A small scanner per comment syntax, aware of string literals so that `"/api/*"`, `'http://x'` or `` `a // b` `` are not
 * read as comments. It errs on the side of finding fewer comments: when a construct is ambiguous (a regular expression
 * literal, a quote that never closes) the text is treated as code, and a site there is kept.
 */

/** Half-open offset ranges `[start, end)` of every comment in a file, in order. */
export type Ranges = [number, number][];

interface Syntax {
  /** Line-comment markers. */
  line: string[];
  /** `/* *\/` block comments. */
  block: boolean;
  /** Quote characters that open a string ending at the same quote, or at the end of the line. */
  quotes: string[];
  /** Backtick strings that may span lines (JavaScript template literals, with `${...}` code inside). */
  templates: boolean;
  /** JavaScript regular-expression literals (`/.../g`), skipped so their `//` or quotes are not misread. */
  regex: boolean;
  /** A line marker counts only at the start of a line or after whitespace (`url(http://x)` in SCSS, `$#` in shell). */
  lineAfterSpace: boolean;
}

const JS: Syntax = {
  line: ['//'],
  block: true,
  quotes: ["'", '"'],
  templates: true,
  regex: true,
  lineAfterSpace: false,
};
const CSS: Syntax = {
  line: [],
  block: true,
  quotes: ["'", '"'],
  templates: false,
  regex: false,
  lineAfterSpace: false,
};
const SCSS: Syntax = { ...CSS, line: ['//'], lineAfterSpace: true };
const C_LIKE: Syntax = {
  line: ['//'],
  block: true,
  quotes: ['"'],
  templates: false,
  regex: false,
  lineAfterSpace: false,
};
const HASH: Syntax = {
  line: ['#'],
  block: false,
  quotes: ["'", '"'],
  templates: false,
  regex: false,
  lineAfterSpace: false,
};
const SHELL: Syntax = { ...HASH, lineAfterSpace: true };

/** The comment syntax of a file by extension; unknown kinds have none (nothing is skipped). */
const BY_EXT: Record<string, Syntax> = {
  js: JS,
  jsx: JS,
  mjs: JS,
  cjs: JS,
  ts: JS,
  tsx: JS,
  mts: JS,
  cts: JS,
  css: CSS,
  scss: SCSS,
  less: SCSS,
  go: C_LIKE,
  rs: C_LIKE,
  java: C_LIKE,
  kt: C_LIKE,
  swift: C_LIKE,
  cs: C_LIKE,
  dart: C_LIKE,
  php: { ...C_LIKE, line: ['//', '#'], quotes: ["'", '"'] },
  // Python: `#` only; triple-quoted strings are not tracked, so a `#` inside a multi-line one reads as a comment
  py: HASH,
  rb: HASH,
  yml: HASH,
  yaml: HASH,
  sh: SHELL,
};

const syntaxOf = (file: string): Syntax | undefined => {
  const dot = file.lastIndexOf('.');
  return dot < 0 ? undefined : BY_EXT[file.slice(dot + 1).toLowerCase()];
};

// after one of these (or at the start), a `/` in JavaScript opens a regular expression, not a division
const REGEX_AFTER = new Set('(,=:[!&|?{};+-*%~^'.split(''));
const REGEX_KEYWORDS = /(?:^|[^\w$])(?:return|typeof|case|do|else|in|of|void|yield|await|delete|throw|new)$/;

/** Every comment of `text`, by the syntax of `file`'s extension. */
export function commentRanges(text: string, file: string): Ranges {
  const sx = syntaxOf(file);
  if (!sx) return [];
  const out: Ranges = [];
  const n = text.length;
  // brace depth of each `${` the scanner is inside (JavaScript templates); empty = plain code
  const tpl: number[] = [];
  let lastSig = ''; // last non-space code character, for the regex-or-division decision
  let i = 0;

  const scanQuoted = (q: string): void => {
    // i is on the opening quote; ends after the closing one, or at the end of the line
    i++;
    while (i < n && text[i] !== q && text[i] !== '\n') i += text[i] === '\\' ? 2 : 1;
    if (i < n && text[i] === q) i++;
  };

  // scans a template literal from just after its backtick (or after the `}` of a `${...}`)
  const scanTemplate = (): void => {
    while (i < n) {
      const c = text[i];
      if (c === '\\') i += 2;
      else if (c === '`') {
        i++;
        return;
      } else if (c === '$' && text[i + 1] === '{') {
        i += 2;
        tpl.push(0);
        return;
      } else i++;
    }
  };

  const regexHere = (): boolean => {
    if (!sx.regex) return false;
    if (lastSig === '' || REGEX_AFTER.has(lastSig)) return true;
    let k = i - 1;
    while (k >= 0 && /\s/.test(text[k])) k--;
    return REGEX_KEYWORDS.test(text.slice(Math.max(0, k - 9), k + 1));
  };

  const scanRegex = (): void => {
    // i is on the opening slash; ends after the flags, or at the end of the line (then it was not a regex: harmless)
    i++;
    let cls = false;
    while (i < n && text[i] !== '\n') {
      const c = text[i];
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (c === '[') cls = true;
      else if (c === ']') cls = false;
      else if (c === '/' && !cls) {
        i++;
        while (i < n && /[a-z]/.test(text[i])) i++;
        return;
      }
      i++;
    }
  };

  while (i < n) {
    const c = text[i];
    if (sx.block && c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end < 0 ? n : end + 2;
      out.push([i, stop]);
      i = stop;
      continue;
    }
    const lineMark = sx.line.find((m) => text.startsWith(m, i));
    if (lineMark && (!sx.lineAfterSpace || i === 0 || /\s/.test(text[i - 1]))) {
      const end = text.indexOf('\n', i);
      const stop = end < 0 ? n : end;
      out.push([i, stop]);
      i = stop;
      continue;
    }
    if (sx.quotes.includes(c)) {
      scanQuoted(c);
      lastSig = c;
      continue;
    }
    if (sx.templates && c === '`') {
      i++;
      scanTemplate();
      lastSig = '`';
      continue;
    }
    if (tpl.length && (c === '{' || c === '}')) {
      if (c === '{') tpl[tpl.length - 1]++;
      else if (tpl[tpl.length - 1] > 0) tpl[tpl.length - 1]--;
      else {
        // the `}` that closes a `${`: back into the template text
        tpl.pop();
        i++;
        scanTemplate();
        lastSig = '`';
        continue;
      }
    }
    if (c === '/' && regexHere()) {
      scanRegex();
      lastSig = '/';
      continue;
    }
    if (!/\s/.test(c)) lastSig = c;
    i++;
  }
  return out;
}

/** Whether `offset` lies inside one of `ranges` (sorted, as `commentRanges` returns them). */
export function inRanges(ranges: Ranges, offset: number): boolean {
  let lo = 0;
  let hi = ranges.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const [s, e] = ranges[mid];
    if (offset < s) hi = mid - 1;
    else if (offset >= e) lo = mid + 1;
    else return true;
  }
  return false;
}

/**
 * Whether a match planted at `start..end` would only change comment text: its first non-space character is inside a
 * comment (a pattern anchored at the line start begins with the indentation, so the first character that is not
 * indentation is the one that counts).
 */
export function inComment(text: string, ranges: Ranges, start: number, end: number): boolean {
  if (!ranges.length) return false;
  let p = start;
  while (p < end && /\s/.test(text[p])) p++;
  return inRanges(ranges, p < end ? p : start);
}
