import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AdminGrant,
  AdminInvite,
  AdminOverviewStats,
  CustomSection,
  CustomSectionInput,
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
} from '../types/enneagram';
import {
  FIELD_LIMITS,
  ID_REGEX,
  MAX_UPLOAD_IMAGE_BYTES,
  OWNER_EMAIL,
  sanitizeEntryInput,
  sanitizeLineageAuthorInput,
  sanitizeSectionInput,
  sanitizeSectionPostInput,
  sanitizeSiteSettingsInput,
  sanitizeSubmissionInput,
  sanitizeTypingNextInput,
  sanitizeVideoNoteFileInput,
} from './validation';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function isOwnerUser(user: User | null): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return user.email.toLowerCase() === OWNER_EMAIL.toLowerCase();
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new ApiError(res.status, data?.error || `Request failed (${res.status})`);
  }
  return data;
}

async function publicFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    cache: 'no-store',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  return parseJsonResponse<T>(res);
}

async function optionalAuthFetch<T>(url: string, init?: RequestInit): Promise<T> {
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
  const res = await fetch(url, {
    ...init,
    cache: 'no-store',
    headers: {
      ...headers,
      ...(init?.headers ?? {}),
    },
  });
  return parseJsonResponse<T>(res);
}

async function authFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new ApiError(401, 'Authentication required');
  }
  const token = await currentUser.getIdToken();
  const res = await fetch(url, {
    ...init,
    cache: 'no-store',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  return parseJsonResponse<T>(res);
}

export async function uploadImageFile(file: File): Promise<{ url: string; id: string }> {
  if (!file || file.size === 0) {
    throw new Error('Select a non-empty image file.');
  }
  if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
    throw new Error('Image must be 4 MB or smaller.');
  }
  const headers: Record<string, string> = {
    'Content-Type': file.type || 'application/octet-stream',
  };
  if (auth.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch('/api/images', {
    method: 'POST',
    cache: 'no-store',
    headers,
    body: file,
  });
  if (res.status === 413) {
    throw new ApiError(413, 'Image must be 4 MB or smaller.');
  }
  return parseJsonResponse<{ url: string; id: string }>(res);
}

// ------------------------------------------------------------------
// Session & Roles
// ------------------------------------------------------------------
export async function syncSessionRole(): Promise<{ isOwner: boolean; isAdmin: boolean }> {
  return authFetch<{ isOwner: boolean; isAdmin: boolean }>('/api/me');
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
    const token = await auth.currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`/api/entries/${encodeURIComponent(entryId)}/portrait`, {
    cache: 'no-store',
    headers,
  });
  if (!res.ok) return null;
  return res.blob();
}

export async function createEntry(input: EnneagramEntryInput): Promise<EnneagramEntry> {
  const clean = sanitizeEntryInput(input);
  const data = await authFetch<{ entry: EnneagramEntry }>('/api/entries', {
    method: 'POST',
    body: JSON.stringify(clean),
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
  return data.settings;
}

export async function updateSiteSettings(input: SiteSettingsInput): Promise<SiteSettings> {
  const clean = sanitizeSiteSettingsInput(input);
  const data = await authFetch<{ settings: SiteSettings }>('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(clean),
  });
  return data.settings;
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
