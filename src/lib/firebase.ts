import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  inMemoryPersistence,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import type {
  AdminGrant,
  AdminInvite,
  AdminOverviewStats,
  ContentVisibility,
  CustomSection,
  CustomSectionInput,
  EditorSummary,
  EnneagramEntry,
  EnneagramEntryInput,
  EntrySubmission,
  EntrySubmissionInput,
  EntryVisibility,
  LineageAuthor,
  LineageAuthorInput,
  SectionPost,
  SectionPostInput,
  SiteSettings,
  SiteSettingsInput,
  SubmissionStatus,
  TypingNextInput,
  TypingNextItem,
  UserProfile,
  VideoNoteFile,
  VideoNoteFileInput,
  VideoTranscriptRecord,
} from '../types/enneagram';
import type { LibraryV2State } from './libraryStore';
import {
  isValidIconOverrides,
  sanitizeIconOverrides,
  type IconOverridesMap,
} from './iconSchema';
import {
  buildApiUrl,
  getClientOwnerEmail,
  resolveClientFirebaseConfig,
} from './clientEnv';
import {
  DEFAULT_PAGE_LABELS,
  FIELD_LIMITS,
  ID_REGEX,
  MAX_UPLOAD_IMAGE_BYTES,
  sanitizeEntryInput,
  sanitizeLineageAuthorInput,
  sanitizePageLabels,
  sanitizeSectionInput,
  sanitizeSectionPostInput,
  sanitizeSiteSettingsInput,
  sanitizeSubmissionInput,
  sanitizeTypingNextInput,
  sanitizeVideoNoteFileInput,
} from './validation';
import {
  invalidateResilientFetch,
  resilientFetch,
  type ResilientFetchOptions,
} from './resilientFetch';

const { config: firebaseConfig, errors: clientConfigErrors } = resolveClientFirebaseConfig();
export const firebaseClientConfigErrors = clientConfigErrors;

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const persistenceReadyPromise = (async () => {
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    try {
      await setPersistence(auth, browserSessionPersistence);
    } catch {
      try {
        await setPersistence(auth, inMemoryPersistence);
      } catch {
        // Ignore if persistence cannot be customized in this environment
      }
    }
  }
})();

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface SessionRoleResult {
  isOwner: boolean;
  isAdmin: boolean;
  emailVerified: boolean;
  uid: string;
  email: string | null;
}

const sessionExpiredListeners = new Set<() => void>();

export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifySessionExpired(): void {
  for (const listener of sessionExpiredListeners) {
    try {
      listener();
    } catch {
      // Ignore listener errors
    }
  }
}

export function isOwnerUser(user: User | null): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return user.email.toLowerCase() === getClientOwnerEmail().toLowerCase();
}

function getFirebaseErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    return String((err as { code?: unknown }).code ?? '');
  }
  return '';
}

export function formatFirebaseAuthError(err: unknown): {
  cancelled: boolean;
  message: string;
} {
  const code = getFirebaseErrorCode(err);
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return { cancelled: true, message: '' };
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return {
      cancelled: false,
      message: `Sign-in is not authorized for "${host}". Add this domain in Firebase Authentication -> Authorized domains, or sign in on the primary domain.`,
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      cancelled: false,
      message: 'Network error during sign-in. Check your connection and try again.',
    };
  }
  if (code === 'auth/user-disabled') {
    return {
      cancelled: false,
      message: 'This Google account has been disabled for this application.',
    };
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return {
      cancelled: false,
      message: 'An account already exists with this email using a different sign-in method.',
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      cancelled: false,
      message: 'Sign-in popup was blocked by the browser. Redirecting to Google sign-in...',
    };
  }
  if (clientConfigErrors.length > 0) {
    return {
      cancelled: false,
      message: 'Authentication is misconfigured for this deployment.',
    };
  }
  return {
    cancelled: false,
    message: 'Sign-in failed. Please try again.',
  };
}

export async function resolveRedirectSignIn(): Promise<{
  user: User | null;
  errorMessage: string | null;
}> {
  await persistenceReadyPromise;
  try {
    const result = await getRedirectResult(auth);
    return { user: result?.user ?? null, errorMessage: null };
  } catch (err) {
    const formatted = formatFirebaseAuthError(err);
    return {
      user: null,
      errorMessage: formatted.cancelled ? null : formatted.message,
    };
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  await persistenceReadyPromise;
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    const code = getFirebaseErrorCode(err);
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  let data: unknown;
  try {
    data = await res.json();
  } catch {
    if (!res.ok) {
      throw new ApiError(res.status, `Request failed (${res.status})`);
    }
    throw new ApiError(res.status, 'Invalid JSON response');
  }
  if (!res.ok) {
    const errorData = data as { error?: unknown; code?: unknown };
    const message =
      typeof errorData.error === 'string'
        ? errorData.error
        : `Request failed (${res.status})`;
    const code =
      typeof errorData.code === 'string' ? errorData.code : undefined;
    throw new ApiError(res.status, message, code);
  }
  if (!data || typeof data !== 'object') {
    throw new ApiError(res.status, 'Invalid JSON response');
  }
  return data as T;
}

async function publicFetch<T>(
  url: string,
  init?: RequestInit,
  resilientOptions?: ResilientFetchOptions,
): Promise<T> {
  const res = await resilientFetch(buildApiUrl(url), {
    ...init,
    cache: 'no-store',
    credentials: 'same-origin',
    mode: 'cors',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  }, {
    cacheTtlMs: 30_000,
    ...resilientOptions,
  });
  return parseJsonResponse<T>(res);
}

export async function optionalAuthFetch<T>(
  url: string,
  init?: RequestInit,
  resilientOptions?: ResilientFetchOptions,
): Promise<T> {
  const headers: Record<string, string> = {
    ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
  };
  if (auth.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    } catch {
      // Fall back to unauthenticated request if token refresh momentarily fails
    }
  }
  const res = await resilientFetch(
    buildApiUrl(url),
    {
      ...init,
      cache: 'no-store',
      credentials: 'same-origin',
      mode: 'cors',
      headers: {
        ...headers,
        ...(init?.headers ?? {}),
      },
    },
    resilientOptions,
  );
  return parseJsonResponse<T>(res);
}

async function getAuthTokenOrExpire(forceRefresh = false): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new ApiError(401, 'Authentication required', 'auth_required');
  }
  try {
    return await currentUser.getIdToken(forceRefresh);
  } catch (err) {
    const code = getFirebaseErrorCode(err);
    if (
      code === 'auth/user-token-expired' ||
      code === 'auth/user-disabled' ||
      code === 'auth/invalid-user-token'
    ) {
      notifySessionExpired();
      throw new ApiError(401, 'Your session expired. Please sign in again.', 'session_expired');
    }
    throw err;
  }
}

export async function authFetch<T>(
  url: string,
  init?: RequestInit,
  resilientOptions?: ResilientFetchOptions,
): Promise<T> {
  const execute = async (token: string) =>
    resilientFetch(
      buildApiUrl(url),
      {
        ...init,
        cache: 'no-store',
        credentials: 'same-origin',
        mode: 'cors',
        headers: {
          ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
          Authorization: `Bearer ${token}`,
          ...(init?.headers ?? {}),
        },
      },
      resilientOptions,
    );

  const token = await getAuthTokenOrExpire(false);
  let res = await execute(token);

  if (res.status === 401 && auth.currentUser) {
    const freshToken = await getAuthTokenOrExpire(true);
    res = await execute(freshToken);
    if (res.status === 401) {
      notifySessionExpired();
    }
  }

  if (res.ok && (init?.method ?? 'GET').toUpperCase() !== 'GET') {
    invalidateApiCacheForWrite(url);
  }

  return parseJsonResponse<T>(res);
}

function invalidateApiCacheForWrite(url: string): void {
  const absolute = buildApiUrl(url);
  invalidateResilientFetch(absolute);
  if (url.startsWith('/api/admin/library-content')) {
    invalidateResilientFetch(buildApiUrl('/api/library-content'));
  } else if (url.startsWith('/api/admin/settings')) {
    invalidateResilientFetch(buildApiUrl('/api/settings'));
  } else if (url.startsWith('/api/admin/icons')) {
    invalidateResilientFetch(buildApiUrl('/api/icons'));
  } else if (url.startsWith('/api/entries')) {
    invalidateResilientFetch(buildApiUrl('/api/entries'));
  } else if (
    url.startsWith('/api/sections') ||
    url.startsWith('/api/posts')
  ) {
    invalidateResilientFetch(buildApiUrl('/api/sections'));
  } else if (url.startsWith('/api/typing-next')) {
    invalidateResilientFetch(buildApiUrl('/api/typing-next'));
  } else if (url.startsWith('/api/lineage')) {
    invalidateResilientFetch(buildApiUrl('/api/lineage'));
  } else if (url.startsWith('/api/submissions')) {
    invalidateResilientFetch(buildApiUrl('/api/submissions'));
  } else if (url.startsWith('/api/writing-submissions')) {
    invalidateResilientFetch(buildApiUrl('/api/writing-submissions'));
    invalidateResilientFetch(buildApiUrl('/api/writing-submissions/featured'));
  }
}

export async function uploadImageFile(file: File): Promise<{ url: string; id: string }> {
  if (!file || file.size === 0) {
    throw new Error('Select a non-empty image file.');
  }
  if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
    throw new Error('Image must be 4 MB or smaller.');
  }

  const execute = async (token?: string) => {
    const headers: Record<string, string> = {
      'Content-Type': file.type || 'application/octet-stream',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return resilientFetch(buildApiUrl('/api/images'), {
      method: 'POST',
      cache: 'no-store',
      headers,
      body: file,
    });
  };

  let token: string | undefined;
  if (auth.currentUser) {
    try {
      token = await auth.currentUser.getIdToken();
    } catch {
      token = undefined;
    }
  }

  let res = await execute(token);
  if (res.status === 401 && auth.currentUser) {
    try {
      const freshToken = await auth.currentUser.getIdToken(true);
      res = await execute(freshToken);
      if (res.status === 401) {
        notifySessionExpired();
      }
    } catch {
      notifySessionExpired();
    }
  }

  if (res.status === 413) {
    throw new ApiError(413, 'Image must be 4 MB or smaller.');
  }
  return parseJsonResponse<{ url: string; id: string }>(res);
}

// ------------------------------------------------------------------
// Session & Roles
// ------------------------------------------------------------------
export async function syncSessionRole(): Promise<SessionRoleResult> {
  const retryDelays = [350, 1000];
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      return await authFetch<SessionRoleResult>('/api/me');
    } catch (err) {
      lastErr = err;
      const isTransient =
        !(err instanceof ApiError) || err.status >= 500 || err.status === 429;
      if (attempt < retryDelays.length && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

// ------------------------------------------------------------------
// Catalog Entries
// ------------------------------------------------------------------
export async function listEntries(): Promise<EnneagramEntry[]> {
  const retryDelays = [350, 1000];
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      const data = await optionalAuthFetch<{ entries: EnneagramEntry[] }>('/api/entries');
      return data.entries;
    } catch (err) {
      lastErr = err;
      const isTransientStatus =
        !(err instanceof ApiError) || err.status >= 500 || err.status === 429;
      if (attempt < retryDelays.length && isTransientStatus) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

export async function getEntryById(entryId: string): Promise<EnneagramEntry | null> {
  if (!entryId || entryId.length > FIELD_LIMITS.idMax || !ID_REGEX.test(entryId)) {
    return null;
  }
  try {
    const data = await optionalAuthFetch<{ entry: EnneagramEntry }>(
      `/api/entries/${encodeURIComponent(entryId)}`,
    );
    return data.entry;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function fetchEntryPortraitBlob(entryId: string): Promise<Blob | null> {
  if (!entryId || entryId.length > FIELD_LIMITS.idMax || !ID_REGEX.test(entryId)) {
    return null;
  }
  const headers: Record<string, string> = {};
  if (auth.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    } catch {
      // Proceed unauthenticated for public entries
    }
  }
  const res = await resilientFetch(buildApiUrl(`/api/entries/${encodeURIComponent(entryId)}/portrait`), {
    cache: 'no-store',
    headers,
  });
  if (!res.ok) return null;
  return res.blob();
}

export async function createEntry(
  input: EnneagramEntryInput,
  assignedAdminUid?: string,
): Promise<EnneagramEntry> {
  const clean = sanitizeEntryInput(input);
  const payload = assignedAdminUid
    ? { ...clean, assignedAdminUid }
    : clean;
  const data = await authFetch<{ entry: EnneagramEntry }>('/api/entries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.entry;
}

export async function updateEntry(
  entryId: string,
  input: EnneagramEntryInput,
): Promise<EnneagramEntry> {
  const clean = sanitizeEntryInput(input);
  const data = await authFetch<{ entry: EnneagramEntry }>(
    `/api/entries/${encodeURIComponent(entryId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(clean),
    },
  );
  return data.entry;
}

export async function setEntryVisibility(
  entryId: string,
  visibility: EntryVisibility,
): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/entries/${encodeURIComponent(entryId)}/visibility`, {
    method: 'PATCH',
    body: JSON.stringify({ visibility }),
  });
}

export async function setEntryVideoVisibility(
  entryId: string,
  videoVisibility: ContentVisibility,
): Promise<void> {
  await authFetch<{ ok: boolean }>(
    `/api/entries/${encodeURIComponent(entryId)}/video-visibility`,
    {
      method: 'PATCH',
      body: JSON.stringify({ videoVisibility }),
    },
  );
}

export async function setEntryVideoNoteVisibility(
  entryId: string,
  noteId: string,
  visibility: ContentVisibility,
): Promise<VideoNoteFile> {
  const data = await authFetch<{ videoNote: VideoNoteFile }>(
    `/api/entries/${encodeURIComponent(entryId)}/video-notes/${encodeURIComponent(noteId)}/visibility`,
    {
      method: 'PATCH',
      body: JSON.stringify({ visibility }),
    },
  );
  return data.videoNote;
}

export async function deleteEntry(entryId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/entries/${encodeURIComponent(entryId)}`, {
    method: 'DELETE',
  });
}

export async function saveEntryVideoNote(
  entryId: string,
  input: VideoNoteFileInput,
): Promise<VideoNoteFile> {
  const clean = sanitizeVideoNoteFileInput(input);
  const data = await authFetch<{ videoNote: VideoNoteFile }>(
    `/api/entries/${encodeURIComponent(entryId)}/video-notes`,
    {
      method: 'POST',
      body: JSON.stringify(clean),
    },
  );
  return data.videoNote;
}

export async function deleteEntryVideoNote(entryId: string, noteId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(
    `/api/entries/${encodeURIComponent(entryId)}/video-notes/${encodeURIComponent(noteId)}`,
    {
      method: 'DELETE',
    },
  );
}

export async function batchSetEntryVisibility(
  entryIds: string[],
  visibility: EntryVisibility,
): Promise<void> {
  if (entryIds.length === 0) return;
  await authFetch<{ updated: number }>('/api/entries/batch-visibility', {
    method: 'POST',
    body: JSON.stringify({ ids: entryIds, visibility }),
  });
}

export async function batchDeleteEntries(entryIds: string[]): Promise<void> {
  if (entryIds.length === 0) return;
  await authFetch<{ deleted: number }>('/api/entries/batch-delete', {
    method: 'POST',
    body: JSON.stringify({ ids: entryIds }),
  });
}

// ------------------------------------------------------------------
// Community Submissions
// ------------------------------------------------------------------
export async function createSubmission(input: EntrySubmissionInput): Promise<string> {
  const clean = sanitizeSubmissionInput(input);
  const data = await optionalAuthFetch<{ id: string }>('/api/submissions', {
    method: 'POST',
    body: JSON.stringify(clean),
  });
  invalidateResilientFetch(buildApiUrl('/api/submissions'));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('compendium:submissions-changed', { detail: { kind: 'typing' } }));
    try {
      const ch = new BroadcastChannel('compendium-submissions');
      ch.postMessage({ kind: 'typing' });
      ch.close();
    } catch {
      // BroadcastChannel unavailable
    }
  }
  return data.id;
}

export async function listSubmissions(): Promise<EntrySubmission[]> {
  const data = await authFetch<{ submissions: EntrySubmission[] }>('/api/submissions');
  return data.submissions;
}

export async function updateSubmissionStatus(
  submissionId: string,
  status: SubmissionStatus,
): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/submissions/${encodeURIComponent(submissionId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function deleteSubmission(submissionId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/submissions/${encodeURIComponent(submissionId)}`, {
    method: 'DELETE',
  });
}

// ------------------------------------------------------------------
// Writing Submissions (Get Featured — Cloud SQL)
// ------------------------------------------------------------------
export interface WritingSubmissionRecord {
  id: string;
  authorName: string;
  email: string;
  category: 'academic' | 'poetic';
  title: string;
  body: string;
  documentUrl: string;
  authorBio: string;
  socialHandle: string;
  status: 'pending' | 'reviewing' | 'accepted' | 'declined';
  editorNotes?: string;
  createdAt: string;
}

export async function listWritingSubmissions(): Promise<WritingSubmissionRecord[]> {
  const data = await authFetch<{ submissions: WritingSubmissionRecord[] }>(
    '/api/writing-submissions',
  );
  return data.submissions;
}

function notifyWritingSubmissionsChanged(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('compendium:submissions-changed', { detail: { kind: 'writing' } }));
  try {
    const ch = new BroadcastChannel('compendium-submissions');
    ch.postMessage({ kind: 'writing' });
    ch.close();
  } catch {
    // BroadcastChannel unavailable
  }
}

export async function updateWritingSubmissionStatus(
  submissionId: string,
  status?: WritingSubmissionRecord['status'],
  editorNotes?: string,
): Promise<void> {
  const body: { status?: WritingSubmissionRecord['status']; editorNotes?: string } = {};
  if (status !== undefined) body.status = status;
  if (editorNotes !== undefined) body.editorNotes = editorNotes;
  await authFetch<{ ok: boolean }>(
    `/api/writing-submissions/${encodeURIComponent(submissionId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    },
  );
  notifyWritingSubmissionsChanged();
}

export async function deleteWritingSubmission(submissionId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(
    `/api/writing-submissions/${encodeURIComponent(submissionId)}`,
    {
      method: 'DELETE',
    },
  );
  notifyWritingSubmissionsChanged();
}

// ------------------------------------------------------------------
// Typing Next Broadcast
// ------------------------------------------------------------------
export async function listTypingNext(): Promise<TypingNextItem[]> {
  const data = await publicFetch<{ items: TypingNextItem[] }>('/api/typing-next');
  return data.items;
}

export async function createTypingNext(input: TypingNextInput): Promise<TypingNextItem> {
  const clean = sanitizeTypingNextInput(input);
  const data = await authFetch<{ item: TypingNextItem }>('/api/typing-next', {
    method: 'POST',
    body: JSON.stringify(clean),
  });
  return data.item;
}

export async function updateTypingNext(
  itemId: string,
  input: TypingNextInput,
): Promise<TypingNextItem> {
  const clean = sanitizeTypingNextInput(input);
  const data = await authFetch<{ item: TypingNextItem }>(
    `/api/typing-next/${encodeURIComponent(itemId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(clean),
    },
  );
  return data.item;
}

export async function deleteTypingNext(itemId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/typing-next/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  });
}

// ------------------------------------------------------------------
// Users, Admins, and Pre-approved Email Invites
// ------------------------------------------------------------------
export async function fetchAdminDirectory(): Promise<{
  users: UserProfile[];
  admins: AdminGrant[];
  invites: AdminInvite[];
}> {
  return authFetch<{
    users: UserProfile[];
    admins: AdminGrant[];
    invites: AdminInvite[];
  }>('/api/admin/directory');
}

export async function grantAdmin(uid: string): Promise<void> {
  await authFetch<{ admin: AdminGrant }>('/api/admin/grants', {
    method: 'POST',
    body: JSON.stringify({ uid }),
  });
}

export async function revokeAdmin(targetUid: string): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/admin/grants/${encodeURIComponent(targetUid)}`, {
    method: 'DELETE',
  });
}

export async function addAdminInvite(rawEmail: string): Promise<AdminInvite> {
  const data = await authFetch<{ invite: AdminInvite }>('/api/admin/invites', {
    method: 'POST',
    body: JSON.stringify({ email: rawEmail.trim().toLowerCase() }),
  });
  return data.invite;
}

export async function removeAdminInvite(emailHash: string): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/admin/invites/${encodeURIComponent(emailHash)}`, {
    method: 'DELETE',
  });
}

// ------------------------------------------------------------------
// Site Settings & Maintenance (Owner-managed)
// ------------------------------------------------------------------
export async function fetchSiteSettings(): Promise<SiteSettings> {
  const data = await publicFetch<{ settings: SiteSettings }>('/api/settings');
  return normalizeSiteSettingsResponse(data.settings);
}

export async function updateSiteSettings(input: SiteSettingsInput): Promise<SiteSettings> {
  const clean = sanitizeSiteSettingsInput(input);
  const data = await authFetch<{ settings: SiteSettings }>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(clean),
  });
  return normalizeSiteSettingsResponse(data.settings);
}

function normalizeSiteSettingsResponse(settings: SiteSettings | null | undefined): SiteSettings {
  if (!settings || typeof settings !== 'object') {
    throw new Error('The site settings response is missing settings.');
  }

  const pageLabels = sanitizePageLabels(settings.pageLabels);

  return {
    ...settings,
    pageLabels: {
      ...pageLabels,
      catalog:
        pageLabels.catalog === 'Browse' ? DEFAULT_PAGE_LABELS.catalog : pageLabels.catalog,
      library: pageLabels.library === 'Learn' ? DEFAULT_PAGE_LABELS.library : pageLabels.library,
    },
  };
}

export async function fetchSiteIconOverrides(): Promise<{
  overrides: IconOverridesMap;
  configured: boolean;
}> {
  const data = await publicFetch<{ overrides: unknown; configured: unknown }>('/api/icons');
  if (!isValidIconOverrides(data.overrides) || typeof data.configured !== 'boolean') {
    throw new Error('The shared site icon configuration is invalid.');
  }
  return {
    overrides: sanitizeIconOverrides(data.overrides),
    configured: data.configured,
  };
}

export async function updateSiteIconOverrides(
  overrides: IconOverridesMap,
): Promise<IconOverridesMap> {
  if (!isValidIconOverrides(overrides)) {
    throw new Error('The site icon configuration is invalid.');
  }
  const data = await authFetch<{ overrides: unknown }>('/api/admin/icons', {
    method: 'PUT',
    body: JSON.stringify({ overrides: sanitizeIconOverrides(overrides) }),
  });
  if (!isValidIconOverrides(data.overrides)) {
    throw new Error('The server returned an invalid site icon configuration.');
  }
  return sanitizeIconOverrides(data.overrides);
}

export async function fetchLibraryContent(): Promise<LibraryV2State | null> {
  const data = await publicFetch<{ content: LibraryV2State | null }>(
    '/api/library-content',
  );
  return data.content;
}

export async function saveLibraryContent(
  content: LibraryV2State,
): Promise<LibraryV2State> {
  const data = await authFetch<{ content: LibraryV2State }>(
    '/api/admin/library-content',
    {
      method: 'PUT',
      body: JSON.stringify(content),
    },
  );
  return data.content;
}

export async function fetchAdminOverview(): Promise<AdminOverviewStats> {
  const data = await authFetch<{ stats: AdminOverviewStats }>('/api/admin/overview');
  return data.stats;
}

export async function pruneUnusedImages(): Promise<{
  deletedCount: number;
  reclaimedBytes: number;
}> {
  return authFetch<{ deletedCount: number; reclaimedBytes: number }>(
    '/api/admin/maintenance/prune-images',
    { method: 'POST' },
  );
}

export async function importEntriesBackup(
  entries: Array<Record<string, unknown>>,
): Promise<{ importedCount: number }> {
  return authFetch<{ importedCount: number }>('/api/admin/entries/import', {
    method: 'POST',
    body: JSON.stringify({ entries }),
  });
}

// ------------------------------------------------------------------
// Owner-managed Custom Sections & Posts / Articles
// ------------------------------------------------------------------
export async function listCustomSections(): Promise<CustomSection[]> {
  const data = await optionalAuthFetch<{ sections: CustomSection[] }>('/api/sections');
  return data.sections;
}

export async function createCustomSection(input: CustomSectionInput): Promise<CustomSection> {
  const clean = sanitizeSectionInput(input);
  const data = await authFetch<{ section: CustomSection }>('/api/sections', {
    method: 'POST',
    body: JSON.stringify(clean),
  });
  return data.section;
}

export async function updateCustomSection(
  sectionId: string,
  input: CustomSectionInput,
): Promise<CustomSection> {
  const clean = sanitizeSectionInput(input);
  const data = await authFetch<{ section: CustomSection }>(
    `/api/sections/${encodeURIComponent(sectionId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(clean),
    },
  );
  return data.section;
}

export async function deleteCustomSection(sectionId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/sections/${encodeURIComponent(sectionId)}`, {
    method: 'DELETE',
  });
}

export async function listSectionPosts(sectionId: string): Promise<SectionPost[]> {
  const data = await optionalAuthFetch<{ posts: SectionPost[] }>(
    `/api/sections/${encodeURIComponent(sectionId)}/posts`,
  );
  return data.posts;
}

export async function createSectionPost(
  sectionId: string,
  input: SectionPostInput,
): Promise<SectionPost> {
  const clean = sanitizeSectionPostInput(input);
  const data = await authFetch<{ post: SectionPost }>(
    `/api/sections/${encodeURIComponent(sectionId)}/posts`,
    {
      method: 'POST',
      body: JSON.stringify(clean),
    },
  );
  return data.post;
}

export async function updateSectionPost(
  postId: string,
  input: SectionPostInput,
): Promise<SectionPost> {
  const clean = sanitizeSectionPostInput(input);
  const data = await authFetch<{ post: SectionPost }>(
    `/api/posts/${encodeURIComponent(postId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(clean),
    },
  );
  return data.post;
}

export async function deleteSectionPost(postId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(`/api/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  });
}

// ------------------------------------------------------------------
// Historical Lineage & Author Contributions (Owner-editable)
// ------------------------------------------------------------------
export async function fetchLineageAuthors(): Promise<LineageAuthor[]> {
  const data = await publicFetch<{ authors: LineageAuthor[] }>('/api/lineage');
  return data.authors;
}

export async function createLineageAuthor(
  input: LineageAuthorInput,
): Promise<LineageAuthor> {
  const clean = sanitizeLineageAuthorInput(input);
  const data = await authFetch<{ author: LineageAuthor }>('/api/admin/lineage', {
    method: 'POST',
    body: JSON.stringify(clean),
  });
  return data.author;
}

export async function updateLineageAuthor(
  authorId: string,
  input: LineageAuthorInput,
): Promise<LineageAuthor> {
  const clean = sanitizeLineageAuthorInput(input);
  const data = await authFetch<{ author: LineageAuthor }>(
    `/api/admin/lineage/${encodeURIComponent(authorId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(clean),
    },
  );
  return data.author;
}

export async function deleteLineageAuthor(authorId: string): Promise<void> {
  await authFetch<{ ok: boolean }>(
    `/api/admin/lineage/${encodeURIComponent(authorId)}`,
    { method: 'DELETE' },
  );
}

export async function reorderLineageAuthors(orderedIds: string[]): Promise<LineageAuthor[]> {
  const data = await authFetch<{ authors: LineageAuthor[] }>('/api/admin/lineage/reorder', {
    method: 'POST',
    body: JSON.stringify({ orderedIds }),
  });
  return data.authors;
}

export async function importLineageAuthors(
  authors: LineageAuthorInput[],
): Promise<LineageAuthor[]> {
  const clean = authors.map(sanitizeLineageAuthorInput);
  const data = await authFetch<{ authors: LineageAuthor[] }>('/api/admin/lineage/import', {
    method: 'POST',
    body: JSON.stringify({ authors: clean }),
  });
  return data.authors;
}

export async function resetLineageAuthors(): Promise<LineageAuthor[]> {
  const data = await authFetch<{ authors: LineageAuthor[] }>('/api/admin/lineage/reset', {
    method: 'POST',
  });
  return data.authors;
}

// ------------------------------------------------------------------
// Editor Directory & Video Transcripts / Subtitles
// ------------------------------------------------------------------
export async function fetchEditors(): Promise<EditorSummary[]> {
  const data = await authFetch<{ editors: EditorSummary[] }>('/api/editors');
  return Array.isArray(data.editors) ? data.editors : [];
}

export type VideoTranscriptLookupResult =
  | {
      status: 'ready';
      transcript: VideoTranscriptRecord;
      canGenerate: boolean;
    }
  | {
      status: 'missing';
      videoKey: string;
      videoUrl: string;
      videoTitle: string;
      canGenerate: boolean;
    };

export async function fetchVideoTranscript(
  videoUrl: string,
  options?: { refresh?: boolean },
): Promise<VideoTranscriptLookupResult> {
  const params = new URLSearchParams({ url: videoUrl.trim() });
  if (options?.refresh) params.set('refresh', '1');
  return optionalAuthFetch<VideoTranscriptLookupResult>(
    `/api/video-transcript?${params.toString()}`,
    undefined,
    { cacheTtlMs: 0, timeoutMs: 15_000, retries: 1 },
  );
}

export async function generateVideoTranscript(
  videoUrl: string,
  options?: { force?: boolean },
): Promise<{
  status: 'ready';
  transcript: VideoTranscriptRecord;
  canGenerate: boolean;
}> {
  return authFetch(
    '/api/video-transcript/generate',
    {
      method: 'POST',
      body: JSON.stringify({ url: videoUrl.trim(), force: Boolean(options?.force) }),
    },
    { timeoutMs: 180_000, retries: 0 },
  );
}

export async function transcribeUploadedAudio(input: {
  url?: string;
  title?: string;
  audioBase64: string;
  mimeType: string;
}): Promise<{
  status: 'ready';
  transcript: VideoTranscriptRecord;
  canGenerate: boolean;
}> {
  return authFetch(
    '/api/video-transcript/transcribe-audio',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
    { timeoutMs: 180_000, retries: 0 },
  );
}

