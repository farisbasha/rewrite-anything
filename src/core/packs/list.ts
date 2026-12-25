import { ledgerCopyInfo, loadLedgerFor } from '../ledger/ledger.js';
import { c } from '../util/log.js';
import { buildCatalog, type CatalogEntry, ledgerField } from './catalog.js';
import { findPacksRoot, type PackMode, type PackStatus } from './manifest.js';

export const PACK_LIST_SCHEMA = 'rewrite-anything/pack-list@0';

const STATUSES: PackStatus[] = ['experimental', 'verified', 'stable'];
const MODES: PackMode[] = ['app', 'api', 'lib'];

export interface PackListFilters {
  status?: string;
  mode?: string;
  from?: string;
  to?: string;
}

export interface PackListRow {
  id: string;
  mode: PackMode;
  status: PackStatus;
  from: string;
  to: string;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A filter value: undefined = no filter; an empty or blank value is a usage error, never "no filter". */
function value(what: string, v: string | undefined): string | undefined {
  if (v === undefined) return undefined;
  if (!v.trim()) throw new Error(`--${what} needs a value (a framework id such as react-native-expo)`);
  return v;
}

function oneOf<T extends string>(what: string, raw: string | undefined, allowed: T[]): T | undefined {
  if (raw === undefined) return undefined;
  const v = allowed.find((a) => same(a, raw));
  if (!v) throw new Error(`--${what} must be one of ${allowed.join(', ')} (got "${raw}")`);
  return v;
}

/** The rows of `rwa pack list`: one per pack, sorted by id, filtered. Statuses are the catalog's (computed from the ledger). */
export function listRows(entries: CatalogEntry[], filters: PackListFilters = {}): PackListRow[] {
  const status = oneOf('status', filters.status, STATUSES);
  const mode = oneOf('mode', filters.mode, MODES);
  const from = value('from', filters.from);
  const to = value('to', filters.to);
  return (
    entries
      .filter((e) => !status || e.status === status)
      .filter((e) => !mode || e.mode === mode)
      .filter((e) => from === undefined || same(e.from.framework, from))
      .filter((e) => to === undefined || same(e.to.framework, to))
      .map((e) => ({
        id: e.id,
        mode: e.mode,
        status: e.status,
        from: e.from.framework,
        to: e.to.framework,
      }))
      // code-point order on purpose (buildCatalog sorts with localeCompare): the list is stable across locales
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  );
}

/** Aligned columns: `id  mode  status  from -> to`. */
export function renderRows(rows: PackListRow[]): string {
  const w = (pick: (r: PackListRow) => string) => Math.max(...rows.map((r) => pick(r).length));
  const idW = w((r) => r.id);
  const modeW = w((r) => r.mode);
  const statusW = w((r) => r.status);
  return `${rows
    .map(
      (r) =>
        `${r.id.padEnd(idW)}  ${r.mode.padEnd(modeW)}  ${r.status.padEnd(statusW)}  ${r.from} -> ${r.to}`,
    )
    .join('\n')}\n`;
}

/**
 * `rwa pack list [--status s] [--mode m] [--from fw] [--to fw] [--json]`: a short list of the packs. Reads the same
 * catalog as `pack catalog` (one pack.yaml reader) and the same pulled ledger; a missing or old ledger copy is noted on stderr.
 */
export function packList(
  flags: PackListFilters & { json?: boolean; ledger?: string },
  cwd = process.cwd(),
): number {
  const root = findPacksRoot(cwd);
  if (!root) throw new Error('no packs/ folder found: run from the repository root');
  const rows = listRows(buildCatalog(root, { ledger: loadLedgerFor(root, flags.ledger) }), flags);
  const copy = ledgerCopyInfo(root, flags.ledger);
  if (copy.notice) console.error(c.yellow(`note: ${copy.notice}`));
  if (flags.json) {
    console.log(
      JSON.stringify({ schema: PACK_LIST_SCHEMA, ledger: ledgerField(copy), packs: rows }, null, 2),
    );
  } else if (rows.length === 0) {
    console.error('no packs match');
  } else {
    process.stdout.write(renderRows(rows));
  }
  return 0;
}
