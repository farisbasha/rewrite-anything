import path from 'node:path';

/**
 * Files and folders a screen reader found but could not read (permissions, I/O errors), so their screens were not read.
 * A missing file (ENOENT) is not one: readers also probe optional files such as app.json.
 */
export class Unread {
  private paths = new Set<string>();

  clear(): void {
    this.paths.clear();
  }

  note(p: string, e: unknown): void {
    if ((e as NodeJS.ErrnoException | undefined)?.code !== 'ENOENT') this.paths.add(p);
  }

  /** The warning for `rwa inventory` and the plan gaps, or undefined when every file was read. */
  warning(root: string): string | undefined {
    const rels = [...this.paths].map((p) => path.relative(root, p).split(path.sep).join('/') || '.').sort();
    if (!rels.length) return undefined;
    const n = rels.length === 1 ? '' : 's';
    const list = `${rels.slice(0, 10).join(', ')}${rels.length > 10 ? ', ...' : ''}`;
    return `Could not read ${rels.length} file${n} or folder${n}, so their screens were not read: ${list}.`;
  }
}
