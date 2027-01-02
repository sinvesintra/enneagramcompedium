import fs from 'node:fs';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { getDatabaseUrlFromEnv, hasDiscreteSqlVars } from '../server/env.js';
import * as schema from './schema.js';

declare global {
  var _postgresPool: pg.Pool | undefined;
}

const EXPECTED_IDLE_DISCONNECT_CODES = new Set([
  'ECONNRESET',
  'ECONNABORTED',
  'EPIPE',
  'ETIMEDOUT',
  'ECONNREFUSED',
  'EAI_AGAIN',
  'ENOTFOUND',
  '53300',
  '57P01',
  '57P02',
  '57P03',
  '57P04',
  '08000',
  '08001',
  '08003',
  '08004',
  '08006',
]);

export function isTransientPgError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: unknown; message?: unknown; cause?: unknown };
  const code = typeof err.code === 'string' ? err.code : '';
  const msg = typeof err.message === 'string' ? err.message : '';
  if (code && EXPECTED_IDLE_DISCONNECT_CODES.has(code)) {
    return true;
  }
  if (
    msg.includes('Connection terminated unexpectedly') ||
    msg.includes('Connection terminated') ||
    msg.includes('Connection ended unexpectedly') ||
    msg.includes('Client has encountered a connection error') ||
    msg.includes('connection timeout') ||
    msg.includes('timeout exceeded when trying to connect') ||
    msg.includes('the database system is starting up') ||
    msg.includes('terminating connection due to administrator command')
  ) {
    return true;
  }
  return err.cause ? isTransientPgError(err.cause) : false;
}

function isExpectedIdleDisconnect(err: Error & { code?: string }): boolean {
  return isTransientPgError(err);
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
    idleTimeoutMillis: isVercel ? 10000 : 20000,
    connectionTimeoutMillis: 15000,
    allowExitOnIdle: isVercel,
    keepAlive: true,
    keepAliveInitialDelayMillis: 5000,
  };

  if (hasDiscreteSqlVars()) {
    const rawHost = (process.env.SQL_HOST ?? '').trim();
    const isUnixSocket = rawHost.startsWith('/');
    const socketExists = !isUnixSocket || fs.existsSync(rawHost);
    const port = Number(process.env.SQL_PORT);
    return {
      ...baseConfig,
      ...(socketExists && rawHost ? { host: rawHost } : {}),
      ...(!isUnixSocket && Number.isFinite(port) && port > 0 ? { port } : {}),
      database: process.env.SQL_DB_NAME,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      ssl: isUnixSocket || !socketExists ? false : resolvePostgresSslConfig(undefined, rawHost),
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
