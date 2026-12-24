import firebaseConfigJson from '../../firebase-applet-config.json';

export interface ClientFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

const DEFAULT_OWNER_EMAIL = 'charolettegastrell@gmail.com';

function pickEnvString(envVal: string | undefined, fallback = ''): string {
  const trimmed = typeof envVal === 'string' ? envVal.trim() : '';
  if (!trimmed || trimmed.startsWith('MY_')) return fallback;
  return trimmed;
}

function isTruthyFlag(raw: string | undefined): boolean {
  if (!raw) return false;
  const normalized = raw.trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

function isLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '[::1]' ||
    lower.endsWith('.localhost')
  );
}

export function getClientOwnerEmail(): string {
  return pickEnvString(import.meta.env.VITE_OWNER_EMAIL, DEFAULT_OWNER_EMAIL);
}

export function getApiBaseUrl(): string {
  const raw = pickEnvString(import.meta.env.VITE_API_BASE_URL, '');
  return raw.replace(/\/+$/, '');
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function resolveClientFirebaseConfig(): {
  config: ClientFirebaseConfig;
  warnings: string[];
  errors: string[];
} {
  const jsonCfg = firebaseConfigJson as Partial<ClientFirebaseConfig>;

  const apiKey = pickEnvString(import.meta.env.VITE_FIREBASE_API_KEY, jsonCfg.apiKey ?? '');
  const projectId = pickEnvString(
    import.meta.env.VITE_FIREBASE_PROJECT_ID,
    jsonCfg.projectId ?? '',
  );
  const appId = pickEnvString(import.meta.env.VITE_FIREBASE_APP_ID, jsonCfg.appId ?? '');
  const storageBucket = pickEnvString(
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    jsonCfg.storageBucket ?? '',
  );
  const messagingSenderId = pickEnvString(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    jsonCfg.messagingSenderId ?? '',
  );
  const measurementId = pickEnvString(
    import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
    jsonCfg.measurementId ?? '',
  );

  let authDomain = pickEnvString(
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    jsonCfg.authDomain ?? '',
  );

  // Optional first-party auth proxy mode for production custom domains:
  // requires /__/auth/:path* rewrite in vercel.json AND Google OAuth redirect URI configured for the custom domain.
  const useSameOriginAuth = isTruthyFlag(import.meta.env.VITE_FIREBASE_USE_SAME_ORIGIN_AUTH);
  if (
    useSameOriginAuth &&
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    !isLocalHostname(window.location.hostname) &&
    !window.location.hostname.endsWith('.vercel.app')
  ) {
    authDomain = window.location.host;
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  if (!apiKey) errors.push('Missing VITE_FIREBASE_API_KEY (or firebase-applet-config.json apiKey).');
  if (!authDomain) {
    errors.push('Missing VITE_FIREBASE_AUTH_DOMAIN (or firebase-applet-config.json authDomain).');
  }
  if (!projectId) {
    errors.push('Missing VITE_FIREBASE_PROJECT_ID (or firebase-applet-config.json projectId).');
  }
  if (!appId) errors.push('Missing VITE_FIREBASE_APP_ID (or firebase-applet-config.json appId).');

  if (import.meta.env.DEV && errors.length > 0) {
    console.error(
      `[CLIENT CONFIG ERROR] Invalid Firebase client configuration:\n${errors.map((e) => ` - ${e}`).join('\n')}`,
    );
  }

  const config: ClientFirebaseConfig = {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    ...(measurementId ? { measurementId } : {}),
  };

  return { config, warnings, errors };
}
