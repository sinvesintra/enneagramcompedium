import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: pg.Pool | undefined;
}

const EXPECTED_IDLE_DISCONNECT_CODES = new Set([
  'ECONNRESET',
  'EPIPE',
  'ETIMEDOUT',
  '57P01',
  '57P02',
  '57P03',
  '08000',
  '08003',
  '08006',
]);

function isExpectedIdleDisconnect(err: Error & { code?: string }): boolean {
  if (err.code && EXPECTED_IDLE_DISCONNECT_CODES.has(err.code)) {
    return true;
  }
  const msg = err.message ?? '';
  return (
    msg.includes('Connection terminated unexpectedly') ||
    msg.includes('Connection terminated') ||
    msg.includes('terminating connection due to administrator command')
  );
}

function getPool(): pg.Pool {
  if (!global._postgresPool) {
    const newPool = new pg.Pool({
      host: process.env.SQL_HOST,
      database: process.env.SQL_DB_NAME,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      ssl: false,
      max: 10,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 15000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 5000,
    });
    newPool.on('error', (err) => {
      if (isExpectedIdleDisconnect(err as Error & { code?: string })) {
        return;
      }
      console.error('[DB POOL ERROR] Unexpected pool error:', err.message);
    });
    global._postgresPool = newPool;
  }
  return global._postgresPool;
}

export const pool = getPool();
export const db = drizzle(pool, { schema });
