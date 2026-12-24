// TypeORM took the connection settings one by one (DATABASE_HOST, DATABASE_PORT, ...); Prisma ORM takes one URL.
// DATABASE_URL wins when it is set, as it did in the original's TypeOrmConfigService.
export function databaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  const user = encodeURIComponent(env.DATABASE_USERNAME ?? '');
  const password = encodeURIComponent(env.DATABASE_PASSWORD ?? '');
  const host = env.DATABASE_HOST ?? 'localhost';
  const port = env.DATABASE_PORT ?? '5432';
  const name = encodeURIComponent(env.DATABASE_NAME ?? '');
  return `postgresql://${user}:${password}@${host}:${port}/${name}`;
}
