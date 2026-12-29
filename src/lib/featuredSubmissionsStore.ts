import { buildApiUrl } from './clientEnv';
import { invalidateResilientFetch, resilientFetch } from './resilientFetch';

export type WritingCategory = 'academic' | 'poetic';
export type WritingSubmissionStatus = 'pending' | 'reviewing' | 'accepted' | 'declined';

export const WRITING_SUBMISSION_STATUSES: readonly WritingSubmissionStatus[] = [
  'pending',
  'reviewing',
  'accepted',
  'declined',
];

export const WRITING_SUBMISSION_LIMITS = {
  authorNameMin: 1,
  authorNameMax: 120,
  emailMin: 3,
  emailMax: 320,
  titleMin: 1,
  titleMax: 160,
  bodyMax: 100000,
  documentUrlMax: 1000,
  authorBioMax: 280,
  socialHandleMax: 100,
  editorNotesMax: 2000,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidHttpsUrl(raw: string): boolean {
  if (!/^https:\/\/[^\s]+$/i.test(raw)) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export interface WritingSubmissionInput {
  authorName: string;
  email: string;
  category: WritingCategory;
  title: string;
  body: string;
  documentUrl: string;
  authorBio: string;
  socialHandle: string;
}

export interface WritingSubmissionErrors {
  authorName?: string;
  email?: string;
  category?: string;
  title?: string;
  content?: string;
  documentUrl?: string;
  authorBio?: string;
  socialHandle?: string;
}

function asCleanString(value: unknown): string {
  if (typeof value !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function normalizeDocumentUrl(raw: string): string {
  const cleaned = asCleanString(raw).trim().slice(0, WRITING_SUBMISSION_LIMITS.documentUrlMax);
  if (!cleaned) return '';
  if (
    !/^[a-z][a-z0-9+.-]*:/i.test(cleaned) &&
    !/\s/.test(cleaned) &&
    /^[^\s/]+\.[^\s/]{2,}(\/.*)?$/i.test(cleaned)
  ) {
    return `https://${cleaned}`.slice(0, WRITING_SUBMISSION_LIMITS.documentUrlMax);
  }
  return cleaned;
}

export function sanitizeWritingSubmission(raw: Partial<WritingSubmissionInput>): WritingSubmissionInput {
  return {
    authorName: asCleanString(raw.authorName).trim().slice(0, WRITING_SUBMISSION_LIMITS.authorNameMax),
    email: asCleanString(raw.email).trim().slice(0, WRITING_SUBMISSION_LIMITS.emailMax),
    category: raw.category === 'poetic' ? 'poetic' : 'academic',
    title: asCleanString(raw.title).trim().slice(0, WRITING_SUBMISSION_LIMITS.titleMax),
    body: asCleanString(raw.body).trim().slice(0, WRITING_SUBMISSION_LIMITS.bodyMax),
    documentUrl: normalizeDocumentUrl(raw.documentUrl ?? ''),
    authorBio: asCleanString(raw.authorBio).trim().slice(0, WRITING_SUBMISSION_LIMITS.authorBioMax),
    socialHandle: asCleanString(raw.socialHandle).trim().slice(0, WRITING_SUBMISSION_LIMITS.socialHandleMax),
  };
}

export function validateWritingSubmission(
  raw: Partial<WritingSubmissionInput>,
): WritingSubmissionErrors {
  const authorName = asCleanString(raw.authorName).trim();
  const email = asCleanString(raw.email).trim();
  const title = asCleanString(raw.title).trim();
  const body = asCleanString(raw.body).trim();
  const documentUrl = asCleanString(raw.documentUrl).trim();
  const authorBio = asCleanString(raw.authorBio).trim();
  const socialHandle = asCleanString(raw.socialHandle).trim();
  const errors: WritingSubmissionErrors = {};

  if (authorName.length < WRITING_SUBMISSION_LIMITS.authorNameMin) {
    errors.authorName = 'Enter your name or moniker.';
  } else if (authorName.length > WRITING_SUBMISSION_LIMITS.authorNameMax) {
    errors.authorName = `Maximum ${WRITING_SUBMISSION_LIMITS.authorNameMax} characters.`;
  }

  if (!email) {
    errors.email = 'Enter an email address so we can contact you.';
  } else if (
    email.length < WRITING_SUBMISSION_LIMITS.emailMin ||
    email.length > WRITING_SUBMISSION_LIMITS.emailMax ||
    !EMAIL_PATTERN.test(email)
  ) {
    errors.email = 'Enter a valid email address.';
  }

  if (raw.category !== 'academic' && raw.category !== 'poetic') {
    errors.category = 'Choose either Academic or Poetic.';
  }

  if (title.length < WRITING_SUBMISSION_LIMITS.titleMin) {
    errors.title = 'Enter a title for your piece.';
  } else if (title.length > WRITING_SUBMISSION_LIMITS.titleMax) {
    errors.title = `Maximum ${WRITING_SUBMISSION_LIMITS.titleMax} characters.`;
  }

  if (body.length > WRITING_SUBMISSION_LIMITS.bodyMax) {
    errors.content = `Writing body cannot exceed ${WRITING_SUBMISSION_LIMITS.bodyMax.toLocaleString()} characters.`;
  }

  if (documentUrl.length > WRITING_SUBMISSION_LIMITS.documentUrlMax) {
    errors.documentUrl = `Maximum ${WRITING_SUBMISSION_LIMITS.documentUrlMax} characters.`;
  } else if (documentUrl && !isValidHttpsUrl(documentUrl)) {
    errors.documentUrl = 'Use a valid https:// document link.';
  }

  if (!body && !documentUrl) {
    errors.content = 'Paste your writing below or provide an external https:// document link.';
  }

  if (authorBio.length > WRITING_SUBMISSION_LIMITS.authorBioMax) {
    errors.authorBio = `Maximum ${WRITING_SUBMISSION_LIMITS.authorBioMax} characters.`;
  }

  if (socialHandle.length > WRITING_SUBMISSION_LIMITS.socialHandleMax) {
    errors.socialHandle = `Maximum ${WRITING_SUBMISSION_LIMITS.socialHandleMax} characters.`;
  }

  return errors;
}

export async function submitWritingSubmission(
  raw: WritingSubmissionInput,
): Promise<{ id: string }> {
  const clean = sanitizeWritingSubmission(raw);
  const errors = validateWritingSubmission(clean);
  const firstError = Object.values(errors)[0];
  if (firstError) {
    throw new Error(firstError);
  }

  const response = await resilientFetch(
    buildApiUrl('/api/writing-submissions'),
    {
      method: 'POST',
      cache: 'no-store',
      credentials: 'same-origin',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(clean),
    },
    {
      retries: 0,
      timeoutMs: 15_000,
    },
  );

  if (!response.ok) {
    let message = 'Could not record your submission. Please try again.';
    try {
      const data = (await response.json()) as { error?: string; details?: Record<string, string> };
      const firstDetail = data.details ? Object.values(data.details)[0] : undefined;
      if (typeof firstDetail === 'string' && firstDetail.trim()) {
        message = firstDetail;
      } else if (typeof data.error === 'string' && data.error.trim()) {
        message = data.error;
      }
    } catch {
      // Fall back to default message
    }
    throw new Error(message);
  }

  const payload = (await response.json()) as { id?: string };
  if (!payload.id) {
    throw new Error('Could not record your submission. Please try again.');
  }
  invalidateResilientFetch(buildApiUrl('/api/writing-submissions'));
  invalidateResilientFetch(buildApiUrl('/api/writing-submissions/featured'));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('compendium:submissions-changed', { detail: { kind: 'writing' } }));
    try {
      const ch = new BroadcastChannel('compendium-submissions');
      ch.postMessage({ kind: 'writing' });
      ch.close();
    } catch {
      // BroadcastChannel unavailable
    }
  }
  return { id: payload.id };
}

export interface FeaturedWritingPiece {
  id: string;
  authorName: string;
  category: WritingCategory;
  title: string;
  body: string;
  documentUrl: string;
  authorBio: string;
  socialHandle: string;
  createdAt: string;
}

export type FeaturedArchiveErrorKind = 'offline' | 'timeout' | 'server' | 'parse';

export class FeaturedArchiveError extends Error {
  readonly kind: FeaturedArchiveErrorKind;

  constructor(message: string, kind: FeaturedArchiveErrorKind) {
    super(message);
    this.name = 'FeaturedArchiveError';
    this.kind = kind;
  }
}

function asSafeString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function normalizeFeaturedPiece(raw: unknown): FeaturedWritingPiece | null {
  try {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }
    const record = raw as Record<string, unknown>;
    const id = asSafeString(record.id);
    if (!id) return null;

    const categoryRaw = asSafeString(record.category).toLowerCase();
    const category: WritingCategory = categoryRaw === 'poetic' ? 'poetic' : 'academic';

    const title = asSafeString(record.title) || 'Untitled Contribution';
    const authorName = asSafeString(record.authorName) || 'Anonymous Contributor';
    const body = typeof record.body === 'string' ? record.body.trim() : '';
    const rawDocUrl = asSafeString(record.documentUrl);
    const documentUrl = /^https?:\/\//i.test(rawDocUrl) ? rawDocUrl : '';
    const authorBio = asSafeString(record.authorBio);
    const socialHandle = asSafeString(record.socialHandle);
    const createdAt = asSafeString(record.createdAt);

    return {
      id,
      authorName,
      category,
      title,
      body,
      documentUrl,
      authorBio,
      socialHandle,
      createdAt,
    };
  } catch {
    return null;
  }
}

export function invalidateFeaturedWritingCache(): void {
  invalidateResilientFetch(buildApiUrl('/api/writing-submissions/featured'));
}

export async function listFeaturedWritingSubmissions(options?: {
  bypassCache?: boolean;
}): Promise<FeaturedWritingPiece[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new FeaturedArchiveError(
      'You appear to be offline. Reconnect to view the featured archive.',
      'offline',
    );
  }

  const url = buildApiUrl('/api/writing-submissions/featured');
  if (options?.bypassCache) {
    invalidateResilientFetch(url);
  }

  let response: Response;
  try {
    response = await resilientFetch(
      url,
      {
        cache: 'no-store',
        credentials: 'same-origin',
        mode: 'cors',
      },
      {
        retries: 3,
        retryDelayMs: 300,
        timeoutMs: 10_000,
        cacheTtlMs: options?.bypassCache ? 0 : 15_000,
      },
    );
  } catch (err) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new FeaturedArchiveError(
        'You appear to be offline. Reconnect to view the featured archive.',
        'offline',
      );
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new FeaturedArchiveError(
        'Loading the archive took too long. Please try again.',
        'timeout',
      );
    }
    throw new FeaturedArchiveError(
      'Could not reach the featured archive right now. Please try again.',
      'server',
    );
  }

  if (!response.ok) {
    let message = 'Could not load featured writing right now.';
    try {
      const data = (await response.json()) as { error?: string };
      if (typeof data.error === 'string' && data.error.trim()) {
        message = data.error.trim();
      }
    } catch {
      // Ignore parse error on non-JSON error body
    }
    throw new FeaturedArchiveError(message, 'server');
  }

  try {
    const payload = (await response.json()) as { pieces?: unknown };
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.pieces)) {
      return [];
    }
    const normalized: FeaturedWritingPiece[] = [];
    for (const item of payload.pieces) {
      const piece = normalizeFeaturedPiece(item);
      if (piece) normalized.push(piece);
    }
    return normalized;
  } catch {
    throw new FeaturedArchiveError(
      'The featured archive returned an unreadable response. Please try again.',
      'parse',
    );
  }
}
