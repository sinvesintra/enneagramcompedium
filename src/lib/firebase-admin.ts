import crypto from 'node:crypto';
import { getFirebaseProjectId } from '../server/env.js';

export interface DecodedFirebaseToken {
  uid: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  [key: string]: unknown;
}

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && cachedCerts.expiresAt > now) {
    return cachedCerts.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public certificates (${res.status})`);
  }
  const certs = (await res.json()) as Record<string, string>;

  const cacheControl = res.headers.get('cache-control') ?? '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]), 86400) : 3600;
  cachedCerts = {
    certs,
    expiresAt: now + Math.max(60, maxAgeSec) * 1000,
  };
  return certs;
}

function base64UrlDecode(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

function makeAuthError(code: string, message: string): Error & { code: string } {
  const err = new Error(message) as Error & { code: string };
  err.code = code;
  return err;
}

/**
 * Verifies a Firebase ID token (RS256) against Google's official x509 certificates
 * using Node's built-in crypto module (zero ESM/CJS dependency issues across Node 18-25).
 * Specification: https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_a_third-party_jwt_library
 */
async function verifyFirebaseIdTokenWithCrypto(token: string): Promise<DecodedFirebaseToken> {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw makeAuthError('auth/invalid-project', 'Firebase project ID is not configured.');
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    throw makeAuthError('auth/argument-error', 'Malformed Firebase ID token.');
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: unknown; kid?: unknown };
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(base64UrlDecode(headerB64).toString('utf8')) as {
      alg?: unknown;
      kid?: unknown;
    };
    payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as Record<string, unknown>;
  } catch {
    throw makeAuthError('auth/argument-error', 'Invalid JWT encoding.');
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw makeAuthError('auth/argument-error', 'Unsupported JWT header.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  const iat = typeof payload.iat === 'number' ? payload.iat : 0;
  const authTime = typeof payload.auth_time === 'number' ? payload.auth_time : 0;
  const aud = typeof payload.aud === 'string' ? payload.aud : '';
  const iss = typeof payload.iss === 'string' ? payload.iss : '';
  const sub = typeof payload.sub === 'string' ? payload.sub : '';

  if (exp <= nowSec) {
    throw makeAuthError('auth/id-token-expired', 'Firebase ID token has expired.');
  }
  if (iat > nowSec + 300) {
    throw makeAuthError('auth/argument-error', 'Firebase ID token issued in the future.');
  }
  if (authTime > nowSec + 300) {
    throw makeAuthError('auth/argument-error', 'Firebase ID token auth_time is in the future.');
  }
  if (aud !== projectId) {
    throw makeAuthError('auth/argument-error', 'Firebase ID token audience mismatch.');
  }
  if (iss !== `https://securetoken.google.com/${projectId}`) {
    throw makeAuthError('auth/argument-error', 'Firebase ID token issuer mismatch.');
  }
  if (!sub || sub.length > 128) {
    throw makeAuthError('auth/argument-error', 'Firebase ID token subject is invalid.');
  }

  const certs = await fetchGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw makeAuthError('auth/argument-error', 'Unknown Firebase signing key ID.');
  }

  const signingInput = `${headerB64}.${payloadB64}`;
  const signature = base64UrlDecode(signatureB64);
  const verified = crypto.verify(
    'RSA-SHA256',
    Buffer.from(signingInput, 'utf8'),
    certPem,
    signature,
  );
  if (!verified) {
    throw makeAuthError('auth/argument-error', 'Invalid Firebase ID token signature.');
  }

  return {
    ...payload,
    uid: sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    email_verified: payload.email_verified === true,
    name: typeof payload.name === 'string' ? payload.name : undefined,
    picture: typeof payload.picture === 'string' ? payload.picture : undefined,
  };
}

export const adminAuth = {
  verifyIdToken: verifyFirebaseIdTokenWithCrypto,
};
