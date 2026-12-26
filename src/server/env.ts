import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bundledAppletConfig from '../../firebase-applet-config.json' with { type: 'json' };

export interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
  oAuthClientId?: string;
  recaptchaSiteKey?: string;
}

export interface ServerEnvValidationResult {
  ok: boolean;
  isProduction: boolean;
  isVercel: boolean;
  databaseConfigured: boolean;
  databaseSource: 'DATABASE_URL' | 'SQL_VARS' | 'none';
  firebaseProjectId: string;
  ownerEmail: string;
  errors: string[];
  warnings: string[];
}

const DEFAULT_OWNER_EMAIL = 'charolettegastrell@gmail.com';
const EMAIL_CHECK_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let cachedAppletConfig: FirebaseAppletConfig | null | undefined;

export function readFirebaseAppletConfig(): FirebaseAppletConfig | null {
  if (cachedAppletConfig !== undefined) {
    return cachedAppletConfig;
  }
  if (bundledAppletConfig && typeof bundledAppletConfig === 'object' && 'projectId' in bundledAppletConfig) {
    cachedAppletConfig = bundledAppletConfig as FirebaseAppletConfig;
    return cachedAppletConfig;
  }
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  try {
    if (typeof import.meta?.url === 'string' && import.meta.url) {
      const currentDir = path.dirname(fileURLToPath(import.meta.url));
      candidates.push(path.resolve(currentDir, '../../firebase-applet-config.json'));
    }
  } catch {
    // Ignore when bundled into CommonJS where import.meta.url is unavailable
  }
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf8');
        cachedAppletConfig = JSON.parse(raw) as FirebaseAppletConfig;
        return cachedAppletConfig;
      }
    } catch {
      // Try next candidate
    }
  }
  cachedAppletConfig = null;
  return null;
}

export function getServerOwnerEmail(): string {
  const fromEnv = (
    process.env.OWNER_EMAIL ??
    process.env.VITE_OWNER_EMAIL ??
    ''
  ).trim();
  return fromEnv || DEFAULT_OWNER_EMAIL;
}

export function getFirebaseProjectId(): string {
  const fromEnv = (
    process.env.FIREBASE_PROJECT_ID ??
    process.env.VITE_FIREBASE_PROJECT_ID ??
    ''
  ).trim();
  if (fromEnv) return fromEnv;
  return readFirebaseAppletConfig()?.projectId?.trim() ?? '';
}

function parseBooleanEnv(raw: string | undefined): boolean | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return undefined;
}

export function getDatabaseUrlFromEnv(): { url: string; key: string } {
  const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  const candidates: Array<[string, string | undefined]> = isVercel
    ? [
        ['DATABASE_URL', process.env.DATABASE_URL],
        ['POSTGRES_PRISMA_URL', process.env.POSTGRES_PRISMA_URL],
        ['POSTGRES_URL', process.env.POSTGRES_URL],
        ['POSTGRES_URL_NON_POOLING', process.env.POSTGRES_URL_NON_POOLING],
      ]
    : [
        ['DATABASE_URL', process.env.DATABASE_URL],
        ['POSTGRES_URL', process.env.POSTGRES_URL],
        ['POSTGRES_PRISMA_URL', process.env.POSTGRES_PRISMA_URL],
        ['POSTGRES_URL_NON_POOLING', process.env.POSTGRES_URL_NON_POOLING],
      ];

  for (const [key, raw] of candidates) {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) continue;
    if (
      trimmed.includes('USER:PASSWORD@HOST') ||
      trimmed.includes('CHANGE_ME') ||
      /YOUR[-_]DATABASE[-_]PASSWORD/i.test(trimmed)
    ) {
      continue;
    }
    return { url: trimmed, key };
  }
  return { url: '', key: '' };
}

export function hasDiscreteSqlVars(): boolean {
  return Boolean(
    (process.env.SQL_HOST ?? '').trim() &&
      (process.env.SQL_DB_NAME ?? '').trim() &&
      (process.env.SQL_USER ?? '').trim() &&
      (process.env.SQL_PASSWORD ?? '').trim(),
  );
}

export function isDatabaseConfigured(): boolean {
  if (hasDiscreteSqlVars()) return true;
  return Boolean(getDatabaseUrlFromEnv().url);
}

export function getDatabaseConnectionSummary(): {
  configured: boolean;
  source: 'DATABASE_URL' | 'SQL_VARS' | 'none';
  envKey: string;
  missingVars: string[];
} {
  const required = ['SQL_HOST', 'SQL_DB_NAME', 'SQL_USER', 'SQL_PASSWORD'] as const;
  const missingVars = required.filter((k) => !(process.env[k] ?? '').trim());
  if (missingVars.length === 0) {
    return { configured: true, source: 'SQL_VARS', envKey: 'SQL_HOST', missingVars: [] };
  }
  const { url, key } = getDatabaseUrlFromEnv();
  if (url) {
    return { configured: true, source: 'DATABASE_URL', envKey: key, missingVars: [] };
  }
  return { configured: false, source: 'none', envKey: '', missingVars };
}

function normalizeOrigin(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function getAllowedCorsOrigins(): Set<string> {
  const allowed = new Set<string>();
  const singleSources = [
    process.env.APP_URL,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ];
  for (const candidate of singleSources) {
    if (!candidate) continue;
    const origin = normalizeOrigin(candidate);
    if (origin) allowed.add(origin);
  }
  const extraList = (process.env.ALLOWED_ORIGINS ?? '').split(',');
  for (const item of extraList) {
    const origin = normalizeOrigin(item);
    if (origin) allowed.add(origin);
  }
  return allowed;
}

export function isOriginAllowed(origin: string | undefined, requestHost?: string): boolean {
  if (!origin) return true;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }
  // Always allow exact same-origin requests matching the incoming Host header
  if (requestHost && parsed.host.toLowerCase() === requestHost.toLowerCase()) {
    return true;
  }
  const isProd = process.env.NODE_ENV === 'production';
  const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  if (
    !isProd &&
    (parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname.endsWith('.localhost'))
  ) {
    return true;
  }
  const explicit = getAllowedCorsOrigins();
  if (explicit.has(parsed.origin)) {
    return true;
  }
  // Allow Vercel preview deployments when running on Vercel unless explicitly disabled
  const allowVercelPreviews =
    parseBooleanEnv(process.env.ALLOW_VERCEL_PREVIEW_ORIGINS) ?? isVercel;
  if (
    allowVercelPreviews &&
    parsed.protocol === 'https:' &&
    parsed.hostname.endsWith('.vercel.app')
  ) {
    return true;
  }
  return false;
}

export function validateServerEnv(): ServerEnvValidationResult {
  const isProduction = process.env.NODE_ENV === 'production';
  const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  const errors: string[] = [];
  const warnings: string[] = [];

  const dbInfo = getDatabaseConnectionSummary();
  if (!dbInfo.configured) {
    errors.push(
      `Database not configured. Set DATABASE_URL (recommended for Vercel/Neon/Supabase) or all of: ${dbInfo.missingVars.join(', ')}.`,
    );
  }

  const firebaseProjectId = getFirebaseProjectId();
  if (!firebaseProjectId) {
    errors.push(
      'Firebase project ID missing. Set FIREBASE_PROJECT_ID (or provide firebase-applet-config.json).',
    );
  }

  const ownerEmail = getServerOwnerEmail();
  if (!EMAIL_CHECK_REGEX.test(ownerEmail)) {
    errors.push(`OWNER_EMAIL ("${ownerEmail}") is not a valid email address.`);
  }

  const serviceAccountRaw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '').trim();
  if (serviceAccountRaw) {
    try {
      const jsonText = serviceAccountRaw.startsWith('{')
        ? serviceAccountRaw
        : Buffer.from(serviceAccountRaw, 'base64').toString('utf8');
      const parsed = JSON.parse(jsonText) as Record<string, unknown>;
      if (!parsed.client_email || !parsed.private_key) {
        errors.push(
          'FIREBASE_SERVICE_ACCOUNT_JSON is missing client_email or private_key.',
        );
      }
    } catch {
      errors.push(
        'FIREBASE_SERVICE_ACCOUNT_JSON is neither valid JSON nor base64-encoded service account JSON.',
      );
    }
  } else if (
    Boolean((process.env.FIREBASE_CLIENT_EMAIL ?? '').trim()) !==
    Boolean((process.env.FIREBASE_PRIVATE_KEY ?? '').trim())
  ) {
    errors.push(
      'Both FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY must be set together when using discrete service account credentials.',
    );
  }

  const appUrl = (process.env.APP_URL ?? '').trim();
  if (appUrl && !appUrl.startsWith('MY_') && !normalizeOrigin(appUrl)) {
    warnings.push(`APP_URL ("${appUrl}") is not a valid http(s) URL and will be ignored.`);
  }

  if (isVercel && !process.env.DATABASE_URL && process.env.SQL_SSL === undefined) {
    warnings.push(
      'Running on Vercel with discrete SQL_* variables and unset SQL_SSL; TLS is enabled by default for non-local hosts.',
    );
  }

  return {
    ok: errors.length === 0,
    isProduction,
    isVercel,
    databaseConfigured: dbInfo.configured,
    databaseSource: dbInfo.source,
    firebaseProjectId,
    ownerEmail,
    errors,
    warnings,
  };
}

let envLoggedOnce = false;
export function assertOrLogServerEnv(options?: { throwOnDevError?: boolean }): ServerEnvValidationResult {
  const result = validateServerEnv();
  if (!envLoggedOnce) {
    envLoggedOnce = true;
    for (const warn of result.warnings) {
      console.warn(`[CONFIG WARNING] ${warn}`);
    }
    if (!result.ok) {
      const details = result.errors.map((e) => `  - ${e}`).join('\n');
      console.error(`[CONFIG ERROR] Server environment check failed:\n${details}`);
    }
  }
  if (!result.ok && options?.throwOnDevError && !result.isProduction && !result.isVercel) {
    throw new Error(
      `Invalid development environment configuration:\n${result.errors.map((e) => ` - ${e}`).join('\n')}\nCopy .env.example to .env and fill in your credentials.`,
    );
  }
  return result;
}
