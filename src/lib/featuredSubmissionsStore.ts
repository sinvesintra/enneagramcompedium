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

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function sanitizeWritingSubmission(raw: Partial<WritingSubmissionInput>): WritingSubmissionInput {
  return {
    authorName: asString(raw.authorName).trim().slice(0, WRITING_SUBMISSION_LIMITS.authorNameMax),
    email: asString(raw.email).trim().slice(0, WRITING_SUBMISSION_LIMITS.emailMax),
    category: raw.category === 'poetic' ? 'poetic' : 'academic',
    title: asString(raw.title).trim().slice(0, WRITING_SUBMISSION_LIMITS.titleMax),
    body: asString(raw.body).trim().slice(0, WRITING_SUBMISSION_LIMITS.bodyMax),
    documentUrl: asString(raw.documentUrl).trim().slice(0, WRITING_SUBMISSION_LIMITS.documentUrlMax),
    authorBio: asString(raw.authorBio).trim().slice(0, WRITING_SUBMISSION_LIMITS.authorBioMax),
    socialHandle: asString(raw.socialHandle).trim().slice(0, WRITING_SUBMISSION_LIMITS.socialHandleMax),
  };
}

export function validateWritingSubmission(
  raw: Partial<WritingSubmissionInput>,
): WritingSubmissionErrors {
  const input = sanitizeWritingSubmission(raw);
  const errors: WritingSubmissionErrors = {};

  if (input.authorName.length < WRITING_SUBMISSION_LIMITS.authorNameMin) {
    errors.authorName = 'Enter your name or moniker.';
  } else if (input.authorName.length > WRITING_SUBMISSION_LIMITS.authorNameMax) {
    errors.authorName = `Maximum ${WRITING_SUBMISSION_LIMITS.authorNameMax} characters.`;
  }

  if (!input.email) {
    errors.email = 'Enter an email address so we can contact you.';
  } else if (
    input.email.length < WRITING_SUBMISSION_LIMITS.emailMin ||
    input.email.length > WRITING_SUBMISSION_LIMITS.emailMax ||
    !EMAIL_PATTERN.test(input.email)
  ) {
    errors.email = 'Enter a valid email address.';
  }

  if (raw.category !== 'academic' && raw.category !== 'poetic') {
    errors.category = 'Choose either Academic or Poetic.';
  }

  if (input.title.length < WRITING_SUBMISSION_LIMITS.titleMin) {
    errors.title = 'Enter a title for your piece.';
  } else if (input.title.length > WRITING_SUBMISSION_LIMITS.titleMax) {
    errors.title = `Maximum ${WRITING_SUBMISSION_LIMITS.titleMax} characters.`;
  }

  if (input.documentUrl && !isValidHttpsUrl(input.documentUrl)) {
    errors.documentUrl = 'Use a valid https:// document link.';
  }

  if (!input.body && !input.documentUrl) {
    errors.content = 'Paste your writing below or provide an external https:// document link.';
  }

  if (input.authorBio.length > WRITING_SUBMISSION_LIMITS.authorBioMax) {
    errors.authorBio = `Maximum ${WRITING_SUBMISSION_LIMITS.authorBioMax} characters.`;
  }

  if (input.socialHandle.length > WRITING_SUBMISSION_LIMITS.socialHandleMax) {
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

  const response = await fetch('/api/writing-submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clean),
  });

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

export async function listFeaturedWritingSubmissions(): Promise<FeaturedWritingPiece[]> {
  const response = await fetch('/api/writing-submissions/featured');
  if (!response.ok) {
    throw new Error('Could not load featured writing right now.');
  }
  const payload = (await response.json()) as { pieces?: FeaturedWritingPiece[] };
  return Array.isArray(payload.pieces) ? payload.pieces : [];
}
