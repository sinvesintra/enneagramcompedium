import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { getDatabaseUrlFromEnv, hasDiscreteSqlVars } from '../server/env.js';
import * as schema from './schema.js';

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

function isLocalDbHost(host: string | undefined): boolean {
  const normalized = (host ?? '').trim().toLowerCase();
  return (
    !normalized ||
    normalized.startsWith('/') ||
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '::1'
  );
}

function readOptionalCaCert(): string | undefined {
  const raw = (process.env.SQL_CA_CERT ?? '').trim();
  if (!raw) return undefined;
  if (raw.includes('BEGIN CERTIFICATE')) {
    return raw.replace(/\\n/g, '\n');
  }
  try {
    const decoded = Buffer.from(raw, 'base64').toString('utf8');
    if (decoded.includes('BEGIN CERTIFICATE')) {
      return decoded;
    }
  } catch {
    // Ignore invalid base64
  }
  return undefined;
}

export function resolvePostgresSslConfig(
  connectionString?: string,
  host?: string,
): boolean | { rejectUnauthorized: boolean; ca?: string } {
  const ca = readOptionalCaCert();
  const override = (process.env.SQL_SSL ?? '').trim().toLowerCase();
  if (override === 'false' || override === '0' || override === 'disable') {
    return false;
  }
  if (override === 'no-verify') {
    return { rejectUnauthorized: false };
  }
  if (override === 'verify' || override === 'verify-full' || override === 'strict') {
    return { rejectUnauthorized: true, ...(ca ? { ca } : {}) };
  }
  if (override === 'true' || override === '1' || override === 'require') {
    return ca
      ? { rejectUnauthorized: true, ca }
      : { rejectUnauthorized: false };
  }

  if (connectionString) {
    try {
      const parsed = new URL(connectionString);
      const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();
      if (sslMode === 'disable') return false;
      if (sslMode === 'verify-full' || sslMode === 'verify-ca') {
        return { rejectUnauthorized: true, ...(ca ? { ca } : {}) };
      }
      if (sslMode) {
        return ca
          ? { rejectUnauthorized: true, ca }
          : { rejectUnauthorized: false };
      }
      if (!isLocalDbHost(parsed.hostname)) {
        return ca
          ? { rejectUnauthorized: true, ca }
          : { rejectUnauthorized: false };
      }
      return false;
    } catch {
      // Fall through to environment heuristic
    }
  }

  const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  if ((isVercel || process.env.NODE_ENV === 'production') && !isLocalDbHost(host)) {
    return ca
      ? { rejectUnauthorized: true, ca }
      : { rejectUnauthorized: false };
  }
  return false;
}

function stripSslModeParam(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.searchParams.has('sslmode')) {
      parsed.searchParams.delete('sslmode');
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

function buildPoolConfig(): pg.PoolConfig {
  const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  const baseConfig: pg.PoolConfig = {
    max: isVercel ? 5 : 10,
    idleTimeoutMillis: 20000,
    connectionTimeoutMillis: 15000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 5000,
  };

  if (hasDiscreteSqlVars()) {
    const port = Number(process.env.SQL_PORT);
    return {
      ...baseConfig,
      host: process.env.SQL_HOST,
      ...(Number.isFinite(port) && port > 0 ? { port } : {}),
      database: process.env.SQL_DB_NAME,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      ssl: resolvePostgresSslConfig(undefined, process.env.SQL_HOST),
    };
  }

  const rawConnectionString = getDatabaseUrlFromEnv().url;
  if (rawConnectionString) {
    const ssl = resolvePostgresSslConfig(rawConnectionString);
    return {
      ...baseConfig,
      connectionString: stripSslModeParam(rawConnectionString),
      ssl,
    };
  }

  const port = Number(process.env.SQL_PORT);
  return {
    ...baseConfig,
    host: process.env.SQL_HOST,
    ...(Number.isFinite(port) && port > 0 ? { port } : {}),
    database: process.env.SQL_DB_NAME,
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    ssl: resolvePostgresSslConfig(undefined, process.env.SQL_HOST),
  };
}

function getPool(): pg.Pool {
  if (!global._postgresPool) {
    const newPool = new pg.Pool(buildPoolConfig());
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
