import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirebaseProjectId } from '../server/env.js';

function resolveServiceAccount(): ServiceAccount | null {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '').trim();
  if (rawJson) {
    try {
      const jsonText = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf8');
      const parsed = JSON.parse(jsonText) as ServiceAccount & {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      const projectId = parsed.projectId ?? parsed.project_id ?? getFirebaseProjectId();
      const clientEmail = parsed.clientEmail ?? parsed.client_email;
      const privateKey = (parsed.privateKey ?? parsed.private_key)?.replace(/\\n/g, '\n');
      if (projectId && clientEmail && privateKey) {
        return { projectId, clientEmail, privateKey };
      }
    } catch {
      // Logged by env validation; avoid throwing on module evaluation
    }
  }

  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL ?? '').trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n').trim();
  const projectId = getFirebaseProjectId();
  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  return null;
}

if (!getApps().length) {
  const serviceAccount = resolveServiceAccount();
  const projectId = getFirebaseProjectId();
  if (serviceAccount) {
    initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.projectId || projectId || undefined,
    });
  } else {
    initializeApp({
      ...(projectId ? { projectId } : {}),
    });
  }
}

export const adminAuth = getAuth();
