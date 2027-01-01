import { authFetch } from './firebase';
import type { TypingSessionExportFile } from './typingSessionFile';

export interface SharedSessionSummary {
  id: string;
  title: string;
  subject: string;
  coreLabel: string;
  trifix: string;
  instincts: string;
  wingsOfMovement: string;
  fixationSteps: string;
  clipCount: number;
  createdBy: string;
  createdByName: string;
  expiresAt: string | null;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SharedSessionFull extends SharedSessionSummary {
  sessionJson: string;
}

export function buildToolShareUrl(shareId: string): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('view', 'tool');
  url.searchParams.set('toolShare', shareId);
  return url.toString();
}

export async function createSharedSession(
  session: TypingSessionExportFile,
  options?: { title?: string; expiresInDays?: number },
): Promise<SharedSessionSummary> {
  const data = await authFetch<{ session: SharedSessionSummary }>('/api/shared-sessions', {
    method: 'POST',
    body: JSON.stringify({
      session,
      title: options?.title?.trim() || undefined,
      expiresInDays: options?.expiresInDays,
    }),
  });
  return data.session;
}

export async function listSharedSessions(): Promise<SharedSessionSummary[]> {
  const data = await authFetch<{ sessions?: SharedSessionSummary[] }>('/api/shared-sessions');
  return Array.isArray(data.sessions) ? data.sessions : [];
}

export async function fetchSharedSessionById(shareId: string): Promise<SharedSessionFull> {
  const resp = await fetch(`/api/shared-sessions/${encodeURIComponent(shareId)}`);
  const body = (await resp.json().catch(() => ({}))) as {
    session?: SharedSessionFull;
    error?: string;
  };
  if (!resp.ok || !body.session) {
    throw new Error(body.error || 'Could not load the shared typing session.');
  }
  return body.session;
}

export async function deleteSharedSession(shareId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/shared-sessions/${encodeURIComponent(shareId)}`, {
    method: 'DELETE',
  });
}
