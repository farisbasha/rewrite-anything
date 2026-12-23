// The Drizzle client and the few Sequelize behaviours the answers depend on: WHERE values written into the SQL the
// way Sequelize writes them, Sequelize's type check on save, and its error messages.
const path = require("node:path");
const util = require("node:util");
const { Pool } = require("pg");
const { drizzle } = require("drizzle-orm/node-postgres");
const { migrate } = require("drizzle-orm/node-postgres/migrator");
const { sql, DrizzleQueryError } = require("drizzle-orm");
const schema = require("./schema");

// The original's config/config.js: one block of DEV_, TEST_ or PROD_ variables, chosen by NODE_ENV.
const env = process.env.NODE_ENV || "development";
const prefix = { development: "DEV", test: "TEST", production: "PROD" }[env];
const pool = new Pool({
  user: process.env[`${prefix}_DB_USERNAME`],
  password: process.env[`${prefix}_DB_PASSWORD`],
  database: process.env[`${prefix}_DB_NAME`],
  host: process.env[`${prefix}_DB_HOSTNAME`],
});
const db = drizzle(pool, { schema });

/** sequelize.sync() at start: here the committed migration (the same tables). */
const syncSchema = () =>
  migrate(db, { migrationsFolder: path.join(__dirname, "../drizzle") });

/** A value as Sequelize's escape() writes it for Postgres. */
function literal(v) {
  if (v === undefined || v === null) return "NULL";
  if (typeof v === "boolean") return String(v);
  if (typeof v === "number" || typeof v === "bigint") return v.toString();
  if (Array.isArray(v)) return `ARRAY[${v.map(literal).join(",")}]`;
  if (typeof v.replace !== "function")
    throw new Error(`Invalid value ${util.inspect(v)}`);
  return `'${v.replace(/'/g, "''").replace(/\0/g, "\\0")}'`;
}

/**
 * `where: { <field>: value }` on a column, as Sequelize renders it: undefined is refused, null is IS NULL, an array is
 * IN (...), anything else is `= <literal>`. Inline, never a bound parameter: a number sent where the column is text
 * must fail in Postgres with the same message as in the original.
 */
function whereEq(column, field, value) {
  if (value === undefined)
    throw new Error(`WHERE parameter "${field}" has invalid "undefined" value`);
  if (value === null) return sql`${column} IS NULL`;
  if (Array.isArray(value)) {
    const list = value.length ? value.map(literal).join(", ") : "NULL";
    return sql`${column} IN (${sql.raw(list)})`;
  }
  return sql`${column} = ${sql.raw(literal(value))}`;
}

/** Sequelize's check before an INSERT or UPDATE: a STRING or TEXT attribute may not hold an array or an object. */
function stringViolations(fields) {
  const errors = fields
    .filter(([, v]) => v !== null && typeof v === "object")
    .map(([k]) => `string violation: ${k} cannot be an array or an object`);
  if (errors.length) throw new Error(errors.join(",\n"));
}

/**
 * The error the original's error handler saw. Drizzle wraps the driver's error ("Failed query: ..."); Sequelize
 * passed the Postgres message on, except a unique violation, which it reported as "Validation error".
 */
function fromDatabase(error) {
  const e = error instanceof DrizzleQueryError && error.cause ? error.cause : error;
  if (!e || typeof e.code !== "string" || typeof e.severity !== "string")
    return error;
  if (e.code === "23505" && e.detail && /Key \((.*?)\)=\((.*?)\)/.test(e.detail.replace(/"/g, "")))
    return new Error("Validation error");
  return new Error(e.message);
}

/** Timestamps of raw rows arrive as Postgres text ("2026-12-23 10:00:00.123+00"). */
function toDate(v) {
  if (v instanceof Date || v === null || v === undefined) return v;
  return new Date(String(v).replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
}

module.exports = {
  db,
  pool,
  sql,
  syncSchema,
  literal,
  whereEq,
  stringViolations,
  fromDatabase,
  toDate,
  ...schema,
};
