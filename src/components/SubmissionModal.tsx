import { Check, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { ApiError, createSubmission } from '../lib/firebase';
import {
  CATEGORIES,
  FIELD_LIMITS,
  validateSubmissionInput,
  type EntryValidationErrors,
} from '../lib/validation';
import type { EntryCategory, EntrySubmissionInput } from '../types/enneagram';
import { ImageInputField } from './ImageInputField';
import { PortraitImage } from './PortraitImage';
import { SubmissionTermsModal } from './SubmissionTermsModal';

interface SubmissionModalProps {
  onClose: () => void;
  prefill?: Partial<EntrySubmissionInput> | null;
  submissionsOpen?: boolean;
  requireAuth?: boolean;
  isSignedIn?: boolean;
  allowImageUploads?: boolean;
  onSignIn?: () => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-md bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors';

const INITIAL_REQUEST: EntrySubmissionInput = {
  name: '',
  subtitle: '',
  category: 'Public Figure',
  imageUrl: '',
  core: '',
  wing: '',
  trifix: '',
  trifixWings: '',
  instincts: '',
  expandedInstincts: '',
  typingVideoUrl: '',
  subtypeNotes: '',
  sourceCredit: '',
  notes: '',
  submitterNote: '',
};

export function SubmissionModal({
  onClose,
  prefill,
  submissionsOpen = true,
  requireAuth = false,
  isSignedIn = false,
  allowImageUploads = true,
  onSignIn,
}: SubmissionModalProps) {
  const [form, setForm] = useState<EntrySubmissionInput>(() => ({
    ...INITIAL_REQUEST,
    name: prefill?.name ?? '',
    subtitle: prefill?.subtitle ?? '',
    category: prefill?.category ?? 'Public Figure',
    imageUrl: prefill?.imageUrl ?? '',
    typingVideoUrl: prefill?.typingVideoUrl ?? '',
    notes: prefill?.notes ?? '',
    submitterNote: prefill?.submitterNote ?? '',
  }));
  const [errors, setErrors] = useState<EntryValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting && !imageUploading) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, submitting, imageUploading]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const requestPayload: EntrySubmissionInput = {
      ...form,
      core: '',
      wing: '',
      trifix: '',
      trifixWings: '',
      instincts: '',
      expandedInstincts: '',
      subtypeNotes: '',
      sourceCredit: '',
    };
    const validationErrors = validateSubmissionInput(requestPayload);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    if (!termsAccepted) {
      setServerError('Please read and agree to the Terms & Conditions before submitting.');
      return;
    }

    setSubmitting(true);
    setServerError(null);
    try {
      await createSubmission(requestPayload);
      setSubmitted(true);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 429 || err.status === 403 || err.status === 401)) {
        setServerError(err.message);
      } else {
        setServerError('Could not send your suggestion. Please check the information and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submission-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting && !imageUploading) onClose();
      }}
    >
      <div className="modal-enter rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-line)] w-full max-w-lg max-h-[92dvh] overflow-y-auto surface-elevation">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface-elevated)] border-b border-[var(--border-line)] px-6 py-4 flex items-center justify-between gap-4">
          <h2
            id="submission-modal-title"
            className="font-serif text-xl font-medium text-[var(--text-primary)]"
          >
            Request a Typing
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting || imageUploading}
            aria-label="Close"
            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!submissionsOpen ? (
          <div className="p-8 sm:p-10 text-center">
            <h3 className="font-serif text-xl font-medium text-[var(--text-primary)]">
              Requests currently paused
            </h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
              Community typing requests are temporarily closed while admins work through existing
              queue items.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-5 py-2 text-sm font-medium rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : requireAuth && !isSignedIn ? (
          <div className="p-8 sm:p-10 text-center">
            <h3 className="font-serif text-xl font-medium text-[var(--text-primary)]">
              Sign in to submit a request
            </h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
              Sign in with Google to send a typing request to the editors.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm rounded-md border border-[var(--border-line)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              {onSignIn && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSignIn();
                  }}
                  className="px-5 py-2 text-sm font-medium rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                >
                  Sign in with Google
                </button>
              )}
            </div>
          </div>
        ) : submitted ? (
          <div className="p-8 sm:p-10 text-center">
            <span className="w-11 h-11 mx-auto rounded-none bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-text)]">
              <Check className="w-5 h-5" />
            </span>
            <h3 className="mt-4 font-serif text-xl font-medium text-[var(--text-primary)]">
              Request sent
            </h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-sm mx-auto leading-relaxed">
              The admins will review your request and type {form.name.trim() || 'this person'} for the database.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-5 py-2 text-sm font-medium rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] shadow-sm transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Suggest a person or character for a profile.
            </p>

            {serverError && (
              <div className="p-3 rounded-md bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
                {serverError}
              </div>
            )}

            <div>
              <label htmlFor="sub-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Who should we type? *
              </label>
              <input
                id="sub-name"
                type="text"
                required
                autoFocus
                maxLength={FIELD_LIMITS.nameMax}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Person or character name"
                className={inputCls}
              />
              {errors.name && <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sub-subtitle" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Role / Show / Work
                </label>
                <input
                  id="sub-subtitle"
                  type="text"
                  maxLength={FIELD_LIMITS.subtitleMax}
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="Optional context"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="sub-category" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Category
                </label>
                <select
                  id="sub-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      category: e.target.value as EntryCategory,
                    }))
                  }
                  className={inputCls}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="sub-video" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Interview / clip link (optional)
              </label>
              <input
                id="sub-video"
                type="url"
                maxLength={FIELD_LIMITS.urlMax}
                value={form.typingVideoUrl}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, typingVideoUrl: e.target.value }))
                }
                placeholder="https://www.youtube.com/watch?v=..."
                className={inputCls}
              />
              {errors.typingVideoUrl && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.typingVideoUrl}</p>
              )}
            </div>

            <div className="flex items-start gap-3">
              {form.imageUrl.trim() && (
                <div className="w-16 h-16 rounded-md overflow-hidden border border-[var(--border-line)] bg-[var(--bg-muted)] shrink-0 mt-5">
                  <PortraitImage
                    src={form.imageUrl}
                    name={form.name || '?'}
                    aspectClass="aspect-square"
                    compact
                    eager
                  />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <ImageInputField
                  id="sub-image"
                  label="Reference image (optional)"
                  value={form.imageUrl}
                  error={errors.imageUrl}
                  disabled={submitting}
                  uploadAllowed={allowImageUploads || isSignedIn}
                  uploadDisabledReason="Sign in with Google to upload files, or paste a public image URL above."
                  onChange={(nextUrl) => setForm((prev) => ({ ...prev, imageUrl: nextUrl }))}
                  onUploadingChange={setImageUploading}
                />
              </div>
            </div>

            <div>
              <label htmlFor="sub-notes" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Notes (optional)
              </label>
              <textarea
                id="sub-notes"
                rows={3}
                maxLength={FIELD_LIMITS.notesMax}
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Anything helpful for the admins: links, interviews, or why you'd like them typed"
                className={`${inputCls} resize-y`}
              />
              {errors.notes && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.notes}</p>
              )}
            </div>

            <div>
              <label htmlFor="sub-submitter" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Requested by (optional)
              </label>
              <input
                id="sub-submitter"
                type="text"
                maxLength={FIELD_LIMITS.submitterNoteMax}
                value={form.submitterNote}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, submitterNote: e.target.value }))
                }
                placeholder="Your name or handle"
                className={inputCls}
              />
              {errors.submitterNote && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.submitterNote}</p>
              )}
            </div>

            {/* Terms and Conditions Acceptance */}
            <div className="p-3 rounded-lg border border-[var(--border-line)] bg-[var(--bg-section)] space-y-2">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => {
                    setTermsAccepted(e.target.checked);
                    if (e.target.checked && serverError?.includes('Terms & Conditions')) {
                      setServerError(null);
                    }
                  }}
                  className="mt-0.5 w-4 h-4 rounded border-[var(--border-strong)] text-[var(--accent)] focus:ring-[var(--accent)] cursor-pointer shrink-0"
                />
                <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setTermsModalOpen(true);
                    }}
                    className="text-[var(--accent-text)] underline font-medium hover:text-[var(--accent)] cursor-pointer"
                  >
                    Terms &amp; Conditions
                  </button>{' '}
                  and understand that all proposed entries undergo archival and editorial review before inclusion.
                </span>
              </label>
            </div>

            <div className="pt-4 border-t border-[var(--border-line)] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting || imageUploading}
                className="px-4 py-2 text-sm rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!termsAccepted || submitting || imageUploading}
                className="px-5 py-2 text-sm font-medium rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] shadow-sm disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {submitting
                  ? 'Sending...'
                  : imageUploading
                    ? 'Uploading image...'
                    : 'Send request'}
              </button>
            </div>
          </form>
        )}
      </div>

      <SubmissionTermsModal
        isOpen={termsModalOpen}
        onClose={() => setTermsModalOpen(false)}
        onAccept={() => {
          setTermsAccepted(true);
          if (serverError?.includes('Terms & Conditions')) {
            setServerError(null);
          }
        }}
      />
    </div>
  );
}
