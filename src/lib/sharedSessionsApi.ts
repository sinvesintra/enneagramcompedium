import { authFetch, optionalAuthFetch } from './firebase';
import type { ContentVisibility } from '../types/enneagram';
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
  visibility?: ContentVisibility;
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
  options?: { title?: string; expiresInDays?: number; visibility?: ContentVisibility },
): Promise<SharedSessionSummary> {
  const data = await authFetch<{ session: SharedSessionSummary }>('/api/shared-sessions', {
    method: 'POST',
    body: JSON.stringify({
      session,
      title: options?.title?.trim() || undefined,
      expiresInDays: options?.expiresInDays,
      visibility: options?.visibility ?? session.visibility ?? 'admin_only',
    }),
  });
  return data.session;
}

export async function listSharedSessions(): Promise<SharedSessionSummary[]> {
  const data = await authFetch<{ sessions?: SharedSessionSummary[] }>('/api/shared-sessions');
  return Array.isArray(data.sessions) ? data.sessions : [];
}

export async function fetchSharedSessionById(shareId: string): Promise<SharedSessionFull> {
  const data = await optionalAuthFetch<{ session?: SharedSessionFull }>(
    `/api/shared-sessions/${encodeURIComponent(shareId)}`,
    undefined,
    { cacheTtlMs: 0, retries: 1 },
  );
  if (!data.session) {
    throw new Error('Could not load the shared typing session.');
  }
  return data.session;
}

export async function updateSharedSessionVisibility(
  shareId: string,
  visibility: ContentVisibility,
): Promise<SharedSessionSummary> {
  const data = await authFetch<{ session: SharedSessionSummary }>(
    `/api/shared-sessions/${encodeURIComponent(shareId)}/visibility`,
    {
      method: 'PATCH',
      body: JSON.stringify({ visibility }),
    },
  );
  return data.session;
}

export async function deleteSharedSession(shareId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/shared-sessions/${encodeURIComponent(shareId)}`, {
    method: 'DELETE',
  });
}
