import type { CorpusRequest } from '../types.js';
import { slug } from './shared.js';

export const PROBE_KINDS = [
  'auth-missing',
  'auth-garbage',
  'auth-wrong-scheme',
  'body-empty-object',
  'body-null',
  'body-bad-json',
  'body-wrong-content-type',
  'body-no-content-type',
  'field-missing',
  'field-null',
  'field-wrong-type',
  'field-empty-string',
  'field-too-long',
  'field-whitespace-only',
  'field-unicode',
  'unknown-id',
  'pagination',
  'method-unsupported',
  'media-type-unsupported',
  'unknown-route',
] as const;
export type ProbeKind = (typeof PROBE_KINDS)[number];

/**
 * Kinds generated only when `probes.kinds` names them. Adding a kind to the default set would change the probe
 * corpus, and so the counts and verdicts, of every committed proof; new kinds start here.
 */
export const OPT_IN_PROBE_KINDS: readonly ProbeKind[] = ['field-whitespace-only', 'field-unicode'];

/** The kinds generated when `probes.kinds` is not set: every kind except the opt-in ones. */
export const DEFAULT_PROBE_KINDS: readonly ProbeKind[] = PROBE_KINDS.filter(
  (k) => !OPT_IN_PROBE_KINDS.includes(k),
);

/** Accents, a CJK word, an emoji outside the BMP and right-to-left text: tests encoding, length and collation. */
export const UNICODE_SAMPLE = 'Zoë Ångström 名前 🚀 مرحبا';

/**
 * Probes that reach a protocol answer (405 with `Allow`, 415 with `Accept`) instead of the endpoint's own validation.
 * They are emitted for every endpoint they apply to, outside `maxPerRequest`: the cap is filled by the body and field
 * probes first, which would otherwise crowd them out of every authenticated JSON endpoint.
 */
const UNCAPPED = new Set<ProbeKind>(['method-unsupported', 'media-type-unsupported']);

export interface ProbeOptions {
  kinds?: string[];
  maxPerRequest: number;
  authHeaders?: string[];
}

type J = Record<string, unknown>;
const isObj = (v: unknown): v is J => !!v && typeof v === 'object' && !Array.isArray(v);

/** Paths of leaf fields in a JSON value, e.g. `user.email`, `article.tagList`. */
export function leafPaths(v: unknown, prefix: string[] = [], depth = 0): string[][] {
  if (depth > 4) return [];
  if (isObj(v))
    return Object.entries(v).flatMap(([k, x]) =>
      isObj(x) ? leafPaths(x, [...prefix, k], depth + 1) : [[...prefix, k]],
    );
  return [];
}

const getAt = (o: unknown, p: string[]): unknown =>
  p.reduce<unknown>((c, k) => (isObj(c) ? c[k] : undefined), o);

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function setAt(o: J, p: string[], value: unknown | undefined): J {
  const c = clone(o);
  let cur: J = c;
  for (const k of p.slice(0, -1)) cur = cur[k] as J;
  const last = p[p.length - 1];
  if (value === undefined) delete cur[last];
  else cur[last] = value;
  return c;
}

function wrongType(v: unknown): unknown {
  if (typeof v === 'string') return 12345;
  if (typeof v === 'number') return 'not-a-number';
  if (typeof v === 'boolean') return 'yes';
  if (Array.isArray(v)) return 'not-a-list';
  if (isObj(v)) return 'not-an-object';
  return { unexpected: true };
}

/** A body is probe-able when it is a JSON object once variables are treated as strings. */
function parseBody(r: CorpusRequest): J | undefined {
  if (!r.body || (r.contentType && !r.contentType.includes('json'))) return undefined;
  try {
    const j = JSON.parse(r.body.replace(/(:\s*)(\{\{[^}]+\}\})/g, '$1"$2"'));
    return isObj(j) ? j : undefined;
  } catch {
    return undefined;
  }
}

/** An auth scheme (RFC 9110 `token`, so `AWS4-HMAC-SHA256` too) followed by a space. */
const SCHEME = /^([!#$%&'*+.^_`|~0-9A-Za-z-]+) /;

/**
 * Every cookie chunk is garbled in place: a `name=value` pair keeps its trimmed name and gets a malformed
 * value; a chunk with no name (no `=`) is replaced by the malformed value. The probe keeps the shape of the
 * browser's cookie and only the credentials are wrong. Splitting on a space took the first pair for a scheme
 * (#1206). Limit: a cookie that is one `{{var}}` is sent as one nameless value, because its names are only
 * known after substitution.
 */
function garbledCookie(value: string): string {
  const chunks = value
    .split(';')
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => {
      const i = c.indexOf('=');
      return i > 0 && c.slice(0, i).trim() ? `${c.slice(0, i).trim()}=abc.def.ghi` : 'abc.def.ghi';
    });
  return chunks.length ? chunks.join('; ') : 'abc.def.ghi';
}

const PAGINATION = /^(limit|offset|page|per_?page|page_?size|size|skip|take|count)$/i;

function hasAuth(r: CorpusRequest, authHeaders: string[]): [string, string] | undefined {
  const h = Object.entries(r.headers).find(([k]) => authHeaders.includes(k.toLowerCase()));
  return h ? [h[0], h[1]] : undefined;
}

type Draft = Pick<CorpusRequest, 'method' | 'path' | 'headers' | 'body' | 'contentType'> & {
  kind: ProbeKind;
  detail: string;
};

/** All probes for one request, in priority order. */
function draftsFor(r: CorpusRequest, authHeaders: string[], wanted: Set<string>): Draft[] {
  const out: Draft[] = [];
  const base = {
    method: r.method,
    path: r.path,
    headers: { ...r.headers },
    body: r.body,
    contentType: r.contentType,
  };
  const add = (d: Partial<Draft> & { kind: ProbeKind; detail: string }) => {
    if (wanted.has(d.kind)) out.push({ ...base, ...d, headers: d.headers ?? { ...r.headers } });
  };
  const auth = hasAuth(r, authHeaders);
  if (auth) {
    const [name, value] = auth;
    const isCookie = name.toLowerCase() === 'cookie';
    const scheme = isCookie ? undefined : SCHEME.exec(value)?.[1];
    const other = scheme?.toLowerCase() === 'bearer' ? 'Token' : 'Bearer';
    const without = { ...r.headers };
    delete without[name];
    add({ kind: 'auth-missing', detail: `no ${name} header`, headers: without });
    add({
      kind: 'auth-garbage',
      detail: `${name} is a malformed token`,
      headers: {
        ...r.headers,
        [name]: isCookie ? garbledCookie(value) : `${scheme ? `${scheme} ` : ''}abc.def.ghi`,
      },
    });
    // only a value that starts with a scheme has one to swap: a cookie or a bare token would come back
    // unchanged, a repeat of the request that takes a capped slot and says something was sent that was not
    if (scheme)
      add({
        kind: 'auth-wrong-scheme',
        detail: `${name} uses the scheme ${other}`,
        headers: { ...r.headers, [name]: value.replace(SCHEME, `${other} `) },
      });
  }
  const j = parseBody(r);
  if (r.body !== undefined && (!r.contentType || r.contentType.includes('json'))) {
    add({ kind: 'body-empty-object', detail: 'body is {}', body: '{}' });
    add({ kind: 'body-bad-json', detail: 'body is not valid JSON', body: '{not json' });
    add({ kind: 'body-null', detail: 'body is null', body: 'null' });
    add({
      kind: 'body-wrong-content-type',
      detail: 'sent as application/x-www-form-urlencoded',
      contentType: 'application/x-www-form-urlencoded',
    });
    add({ kind: 'body-no-content-type', detail: 'sent without Content-Type', contentType: null });
    // the same JSON as text/plain: a media type no JSON endpoint accepts (frameworks parse forms, rarely text)
    const plain = { ...r.headers };
    for (const k of Object.keys(plain)) if (k.toLowerCase() === 'content-type') delete plain[k];
    add({
      kind: 'media-type-unsupported',
      detail: 'JSON body sent as text/plain',
      headers: plain,
      contentType: 'text/plain',
    });
  }
  if (j) {
    const leaves = leafPaths(j);
    // field by field: every per-field kind for the first leaf before any kind for the next, so a cap reaches
    // each per-field kind before it spends slots on a second field
    const per: [ProbeKind, (p: string[]) => Draft | undefined][] = [
      [
        'field-missing',
        (p) => ({
          ...base,
          headers: { ...r.headers },
          kind: 'field-missing',
          detail: `${p.join('.')} omitted`,
          body: JSON.stringify(setAt(j, p, undefined)),
        }),
      ],
      [
        'field-null',
        (p) => ({
          ...base,
          headers: { ...r.headers },
          kind: 'field-null',
          detail: `${p.join('.')} is null`,
          body: JSON.stringify(setAt(j, p, null)),
        }),
      ],
      [
        'field-wrong-type',
        (p) => ({
          ...base,
          headers: { ...r.headers },
          kind: 'field-wrong-type',
          detail: `${p.join('.')} has the wrong type`,
          body: JSON.stringify(setAt(j, p, wrongType(getAt(j, p)))),
        }),
      ],
      [
        'field-empty-string',
        (p) =>
          typeof getAt(j, p) === 'string'
            ? {
                ...base,
                headers: { ...r.headers },
                kind: 'field-empty-string',
                detail: `${p.join('.')} is ""`,
                body: JSON.stringify(setAt(j, p, '')),
              }
            : undefined,
      ],
      [
        'field-too-long',
        (p) =>
          typeof getAt(j, p) === 'string'
            ? {
                ...base,
                headers: { ...r.headers },
                kind: 'field-too-long',
                detail: `${p.join('.')} is 300 characters`,
                body: JSON.stringify(setAt(j, p, 'x'.repeat(300))),
              }
            : undefined,
      ],
      [
        'field-whitespace-only',
        (p) =>
          typeof getAt(j, p) === 'string'
            ? {
                ...base,
                headers: { ...r.headers },
                kind: 'field-whitespace-only',
                detail: `${p.join('.')} is only spaces`,
                body: JSON.stringify(setAt(j, p, '   ')),
              }
            : undefined,
      ],
      [
        'field-unicode',
        (p) =>
          typeof getAt(j, p) === 'string'
            ? {
                ...base,
                headers: { ...r.headers },
                kind: 'field-unicode',
                detail: `${p.join('.')} is non-ASCII text`,
                body: JSON.stringify(setAt(j, p, UNICODE_SAMPLE)),
              }
            : undefined,
      ],
    ];
    for (const leaf of leaves)
      for (const [k, f] of per) {
        const d = wanted.has(k) ? f(leaf) : undefined;
        if (d) out.push(d);
      }
  }
  // path variables: ids that do not exist
  const [pathOnly, query = ''] = r.path.split('?');
  if (/\{\{[^}]+\}\}/.test(pathOnly) && !/^\/?\{\{[^}]+\}\}$/.test(pathOnly)) {
    add({
      kind: 'unknown-id',
      detail: 'resource id that does not exist',
      path: `${pathOnly.replace(/\{\{[^}]+\}\}/g, 'rwa-does-not-exist-0')}${query ? `?${query}` : ''}`,
    });
    add({
      kind: 'unknown-id',
      detail: 'resource id is a negative number',
      path: `${pathOnly.replace(/\{\{[^}]+\}\}/g, '-1')}${query ? `?${query}` : ''}`,
    });
  }
  if (r.method === 'GET' && !/\{\{[^}]+\}\}\s*$/.test(pathOnly)) {
    const q = new URLSearchParams(query);
    const own = [...q.keys()].filter((k) => PAGINATION.test(k));
    const names = own.length ? own : ['limit'];
    for (const n of names) {
      for (const v of ['0', '-1', 'abc', '1000000']) {
        const q2 = new URLSearchParams(query);
        q2.set(n, v);
        add({ kind: 'pagination', detail: `${n}=${v}`, path: `${pathOnly}?${q2.toString()}` });
      }
    }
    if (!own.length)
      add({
        kind: 'pagination',
        detail: 'offset=-1',
        path: `${pathOnly}?${new URLSearchParams({ ...Object.fromEntries(q), offset: '-1' }).toString()}`,
      });
  }
  if (!/\{\{[^}]+\}\}/.test(pathOnly)) {
    const other = r.method === 'DELETE' ? 'PUT' : 'DELETE';
    add({
      kind: 'method-unsupported',
      detail: `${other} on a ${r.method} route`,
      method: other,
      body: undefined,
      headers: {},
      contentType: null,
    });
  }
  return out;
}

/**
 * Warnings about a `probes.kinds` list: names that are not a probe kind, and opt-in kinds that produced no probe
 * (they come last in each endpoint's order, so a full `maxPerRequest` cap leaves no room for them).
 */
export function probeKindWarnings(
  kinds: string[] | undefined,
  probes: CorpusRequest[],
  maxPerRequest: number,
): string[] {
  if (!kinds) return [];
  const known = new Set<string>(PROBE_KINDS);
  const made = new Set(probes.map((p) => p.probe?.kind));
  const out: string[] = [];
  for (const k of kinds)
    if (!known.has(k))
      out.push(`probes.kinds: "${k}" is not a probe kind (known: ${PROBE_KINDS.join(', ')})`);
  for (const k of OPT_IN_PROBE_KINDS)
    if (kinds.includes(k) && !made.has(k))
      out.push(
        `probes.kinds: "${k}" produced no probe: no string field in a JSON body, or the cap (maxPerRequest ${maxPerRequest}) was filled by the kinds before it; raise probes.maxPerRequest or list fewer kinds`,
      );
  return out;
}

/**
 * Edge-case requests derived from the corpus: missing/invalid fields, missing or wrong credentials,
 * pagination bounds, unknown ids, wrong methods. Each probe carries what it changed, so a finding can
 * say "PUT /x returned 500 when password was omitted".
 */
export function generateProbes(requests: CorpusRequest[], opts: ProbeOptions): CorpusRequest[] {
  const authHeaders = (opts.authHeaders ?? ['authorization', 'cookie', 'x-api-key']).map((h) =>
    h.toLowerCase(),
  );
  const wanted = new Set<string>(opts.kinds ?? DEFAULT_PROBE_KINDS);
  const seen = new Set<string>();
  const out: CorpusRequest[] = [];
  const seenTemplates = new Set<string>();
  for (const r of requests) {
    if (r.source === 'probe') continue;
    // a request that differs per side or sends a multipart form cannot be mutated field by field: no probes for it
    if (r.sides || r.form) continue;
    const tmpl = `${r.method} ${r.path.split('?')[0]}`;
    const first = !seenTemplates.has(tmpl);
    seenTemplates.add(tmpl);
    if (!first) continue; // probe each endpoint once (its first, most representative request)
    let n = 0;
    for (const d of draftsFor(r, authHeaders, wanted)) {
      const capped = !UNCAPPED.has(d.kind);
      if (capped && n >= opts.maxPerRequest) continue;
      const key = JSON.stringify([d.method, d.path, d.headers, d.body, d.contentType]);
      if (seen.has(key)) continue;
      seen.add(key);
      if (capped) n++;
      const id = `probe/${slug(r.id)}/${d.kind}-${slug(d.detail)}`.slice(0, 120);
      out.push({
        id,
        area: 'probe',
        name: `${r.method} ${r.path.split('?')[0]}: ${d.detail}`,
        source: 'probe',
        method: d.method,
        path: d.path,
        headers: d.headers,
        body: d.body,
        contentType: d.contentType,
        captures: [],
        probe: { kind: d.kind, of: r.id, detail: d.detail },
      });
    }
  }
  if (wanted.has('unknown-route'))
    out.push({
      id: 'probe/unknown-route',
      area: 'probe',
      name: 'GET unknown route',
      source: 'probe',
      method: 'GET',
      path: '/rwa-unknown-route',
      headers: {},
      captures: [],
      probe: { kind: 'unknown-route', of: '-', detail: 'route that does not exist' },
    });
  return out;
}
