import { Pool, PoolClient, QueryResult, types } from 'pg';

// Timestamps are kept as the text PostgreSQL sends so that microseconds survive
// (Django stores and reads microsecond precision).
types.setTypeParser(1184, (v: string) => v); // timestamptz
types.setTypeParser(1114, (v: string) => v); // timestamp
types.setTypeParser(20, (v: string) => Number(v)); // int8 (ids and counts stay well inside 2**53)

/** Raised for values psycopg2 refuses to send (NUL characters, lone surrogates). */
export class DbValueError extends Error {}

function checkParam(v: unknown): void {
  if (typeof v !== 'string') return;
  if (v.includes('\u0000')) throw new DbValueError('A string literal cannot contain NUL (0x00) characters.');
  for (let i = 0; i < v.length; i++) {
    const c = v.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const d = v.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) {
        i++;
        continue;
      }
      throw new DbValueError('surrogates not allowed');
    }
    if (c >= 0xdc00 && c <= 0xdfff) throw new DbValueError('surrogates not allowed');
  }
}

export interface Queryable {
  query(sql: string, params?: unknown[]): Promise<QueryResult<any>>;
}

export class Db implements Queryable {
  readonly pool: Pool;

  constructor(url: string) {
    this.pool = new Pool({
      connectionString: url,
      max: 10,
      options: '-c TimeZone=UTC',
    });
    this.pool.on('error', () => {
      /* idle client errors are reported on the next query */
    });
  }

  async query(sql: string, params: unknown[] = []): Promise<QueryResult<any>> {
    params.forEach(checkParam);
    return this.pool.query(sql, params as any[]);
  }

  async rows<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
    return (await this.query(sql, params)).rows as T[];
  }

  async one<T = any>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    return (await this.query(sql, params)).rows[0] as T | undefined;
  }

  /** transaction.atomic(): commit on success, roll back when the callback throws. */
  async atomic<T>(fn: (q: Queryable) => Promise<T>): Promise<T> {
    const client: PoolClient = await this.pool.connect();
    const q: Queryable = {
      query: async (sql: string, params: unknown[] = []) => {
        params.forEach(checkParam);
        return client.query(sql, params as any[]);
      },
    };
    try {
      await client.query('BEGIN');
      const res = await fn(q);
      await client.query('COMMIT');
      return res;
    } catch (e) {
      try {
        await client.query('ROLLBACK');
      } catch {
        /* connection already broken */
      }
      throw e;
    } finally {
      client.release();
    }
  }
}

// ---------------------------------------------------------------------------
// Time helpers. Django's timezone.now() has microsecond precision.

const hrBase = BigInt(Date.now()) * 1000n - process.hrtime.bigint() / 1000n;
let lastMicros = 0n;

/** Current UTC time in microseconds since the epoch (strictly increasing). */
export function nowMicros(): bigint {
  let v = process.hrtime.bigint() / 1000n + hrBase;
  if (v <= lastMicros) v = lastMicros + 1n;
  lastMicros = v;
  return v;
}

function parts(us: bigint) {
  const ms = Number(us / 1000n);
  const micro = Number(us % 1000000n);
  const d = new Date(ms);
  const p2 = (x: number) => String(x).padStart(2, '0');
  return {
    date: `${String(d.getUTCFullYear()).padStart(4, '0')}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`,
    time: `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`,
    micro,
  };
}

/** Literal accepted by PostgreSQL for a timestamptz parameter. */
export function microsToDb(us: bigint): string {
  const p = parts(us);
  return `${p.date} ${p.time}.${String(p.micro).padStart(6, '0')}+00:00`;
}

/** DjangoJSONEncoder output for an aware UTC datetime: milliseconds truncated, "Z" suffix. */
export function microsToJson(us: bigint): string {
  const p = parts(us);
  let r = `${p.date}T${p.time}`;
  if (p.micro) r += '.' + String(p.micro).padStart(6, '0').slice(0, 3);
  return r + 'Z';
}

/** Parse PostgreSQL timestamptz text output (session time zone UTC) into microseconds. */
export function dbToMicros(text: string): bigint {
  const m = /^(\d{4,})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)(?:\.(\d+))?([+-]\d\d(?::?\d\d)?(?::?\d\d)?)?$/.exec(text);
  if (!m) throw new Error('unexpected timestamp ' + text);
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  const frac = (m[7] || '').padEnd(6, '0').slice(0, 6);
  let us = BigInt(ms) * 1000n + BigInt(frac);
  if (m[8]) {
    const sign = m[8][0] === '-' ? -1n : 1n;
    const digits = m[8].slice(1).replace(/:/g, '');
    const h = BigInt(digits.slice(0, 2) || '0');
    const mi = BigInt(digits.slice(2, 4) || '0');
    const se = BigInt(digits.slice(4, 6) || '0');
    us -= sign * ((h * 3600n + mi * 60n + se) * 1000000n);
  }
  return us;
}

export function dbToJson(text: string): string {
  return microsToJson(dbToMicros(text));
}
