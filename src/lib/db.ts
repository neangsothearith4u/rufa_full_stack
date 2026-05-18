import { Pool } from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var _pgPool: Pool | undefined;
}

function createPool(): Pool {
  const url = new URL(process.env.DATABASE_URL!);
  return new Pool({
    host:     url.hostname,
    port:     Number(url.port) || 5432,
    database: url.pathname.slice(1),   // remove leading /
    user:     decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    ssl:      { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30_000,
  });
}

export const pool: Pool =
  process.env.NODE_ENV === 'production'
    ? createPool()
    : (globalThis._pgPool ??= createPool());

export async function query<T = Record<string, unknown>>(
  sql: string,
  params?: unknown[]
): Promise<T[]> {
  const { rows } = await pool.query(sql, params);
  return rows as T[];
}

export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  params?: unknown[]
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}