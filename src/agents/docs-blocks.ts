import fs from 'node:fs';
import path from 'node:path';

// The loop description ("how it works") has one source, docs/how-it-works.md. `rwa agents sync` copies it into a
// marked block of each file below, with its links rebased to that file's folder; `--check` (CI) fails when a copy
// differs. The docs site reads the same source (site/scripts/prepare.mjs). Edit the source, never a copy.

export const HOW_SOURCE = 'docs/how-it-works.md';
export const HOW_COPIES = ['README.md', 'docs/agents.md', 'llms.txt'];

const SRC_START = '<!-- rwa:how-it-works:source:start -->';
const SRC_END = '<!-- rwa:how-it-works:source:end -->';
const START = '<!-- rwa:how-it-works:start -->';
const END = '<!-- rwa:how-it-works:end -->';
const NOTE = `<!-- Generated from ${HOW_SOURCE} by \`rwa agents sync\`. Edit that file, not this block. -->`;

/** The text between the source markers of docs/how-it-works.md. */
export function howItWorks(root: string): string {
  const text = fs.readFileSync(path.join(root, HOW_SOURCE), 'utf8');
  const a = text.indexOf(SRC_START);
  const b = text.indexOf(SRC_END);
  if (a < 0 || b < a) throw new Error(`${HOW_SOURCE} has no "${SRC_START}" ... "${SRC_END}" markers`);
  return text.slice(a + SRC_START.length, b).trim();
}

/**
 * Rewrites relative Markdown links written for a file in `fromDir` so they work from `toDir` (both repo-relative,
 * posix). Web links, mail links and in-page anchors are left alone; fenced code is not touched.
 */
export function rebaseLinks(md: string, fromDir: string, toDir: string, absolute?: string): string {
  const parts = md.split(/(^```[^\n]*\n[\s\S]*?^```$)/m);
  return parts
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part.replace(/(\]\()([^)\s]+)(\))/g, (all, pre: string, target: string, post: string) => {
            if (/^([a-z]+:|#)/i.test(target)) return all;
            const [file, hash] = target.split('#');
            const repoPath = path.posix.normalize(path.posix.join(fromDir, file));
            const rel = absolute ? `${absolute}/${repoPath}` : path.posix.relative(toDir, repoPath) || '.';
            return `${pre}${rel}${hash ? `#${hash}` : ''}${post}`;
          }),
    )
    .join('');
}

/** Replace the how-it-works block of one file; the markers must be in the file. */
export function fillBlock(text: string, file: string, body: string): string {
  const a = text.indexOf(START);
  const b = text.indexOf(END);
  if (a < 0 || b < a)
    throw new Error(
      `${file} has no "${START}" ... "${END}" markers: put them back where the loop description goes`,
    );
  return `${text.slice(0, a + START.length)}\n${NOTE}\n\n${body}\n\n${text.slice(b)}`;
}

const BLOB = 'https://github.com/farisbasha/rewrite-anything/blob/main';

// The steps for a coding agent that was only told "migrate this app with rewrite-anything" have one source too, in
// docs/agents.md, copied to the top of README.md (also the npm page) and llms.txt, the files an agent fetches first.
export const AGENT_SOURCE = 'docs/agents.md';
export const AGENT_COPIES = ['README.md', 'llms.txt'];
const AGENT = {
  srcStart: '<!-- rwa:for-agents:source:start -->',
  srcEnd: '<!-- rwa:for-agents:source:end -->',
  start: '<!-- rwa:for-agents:start -->',
  end: '<!-- rwa:for-agents:end -->',
  note: `<!-- Generated from ${AGENT_SOURCE} by \`rwa agents sync\`. Edit that file, not this block. -->`,
};

/** The text between the for-agents source markers of docs/agents.md. */
export function forAgents(root: string): string {
  const text = fs.readFileSync(path.join(root, AGENT_SOURCE), 'utf8');
  const a = text.indexOf(AGENT.srcStart);
  const b = text.indexOf(AGENT.srcEnd);
  if (a < 0 || b < a)
    throw new Error(`${AGENT_SOURCE} has no "${AGENT.srcStart}" ... "${AGENT.srcEnd}" markers`);
  return text.slice(a + AGENT.srcStart.length, b).trim();
}

function fillAgentBlock(text: string, file: string, body: string): string {
  const a = text.indexOf(AGENT.start);
  const b = text.indexOf(AGENT.end);
  if (a < 0 || b < a)
    throw new Error(`${file} has no "${AGENT.start}" ... "${AGENT.end}" markers: put them back near the top`);
  return `${text.slice(0, a + AGENT.start.length)}\n${AGENT.note}\n\n${body}\n\n${text.slice(b)}`;
}

/** Every copy, as it should be on disk. llms.txt is read outside the repository, so its links are absolute. */
export function docsBlockOutputs(root: string): Map<string, string> {
  const out = new Map<string, string>();
  const current = (rel: string) => out.get(rel) ?? fs.readFileSync(path.join(root, rel), 'utf8');
  const copy = (
    src: string,
    from: string,
    rels: string[],
    fill: (t: string, rel: string, body: string) => string,
  ) => {
    for (const rel of rels) {
      if (!fs.existsSync(path.join(root, rel))) continue;
      const body = rebaseLinks(
        src,
        path.posix.dirname(from),
        path.posix.dirname(rel),
        rel === 'llms.txt' ? BLOB : undefined,
      );
      out.set(rel, fill(current(rel), rel, body));
    }
  };
  if (fs.existsSync(path.join(root, HOW_SOURCE))) copy(howItWorks(root), HOW_SOURCE, HOW_COPIES, fillBlock);
  if (
    fs.existsSync(path.join(root, AGENT_SOURCE)) &&
    fs.readFileSync(path.join(root, AGENT_SOURCE), 'utf8').includes(AGENT.srcStart)
  )
    copy(forAgents(root), AGENT_SOURCE, AGENT_COPIES, fillAgentBlock);
  return out;
}
