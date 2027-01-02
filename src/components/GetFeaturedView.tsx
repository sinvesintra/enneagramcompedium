import { AlertTriangle, BookOpen, Check, ChevronDown, ChevronUp, ExternalLink, Loader2, RotateCcw, ScrollText, Send, WifiOff, X } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FeaturedArchiveError,
  type FeaturedArchiveErrorKind,
  type FeaturedWritingPiece,
  WRITING_SUBMISSION_LIMITS,
  type WritingCategory,
  type WritingSubmissionErrors,
  type WritingSubmissionInput,
  listFeaturedWritingSubmissions,
  submitWritingSubmission,
  validateWritingSubmission,
} from '../lib/featuredSubmissionsStore';
import { getSafeHref } from '../lib/validation';
import { ErrorBoundary } from './ErrorBoundary';
import { SubmissionTermsModal } from './SubmissionTermsModal';

function formatFeaturedDate(iso: string): string {
  try {
    if (typeof iso !== 'string' || !iso.trim()) return '';
    const ts = Date.parse(iso);
    if (!Number.isFinite(ts)) return '';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

function getExcerpt(body: string): string {
  try {
    if (typeof body !== 'string') return '';
    const clean = body.trim();
    if (!clean) return '';
    if (clean.length <= 220) return clean;
    return `${clean.slice(0, 220).trimEnd()}...`;
  } catch {
    return '';
  }
}

function safeDocumentHref(url: string): string | null {
  try {
    return getSafeHref(url);
  } catch {
    return null;
  }
}

interface SubmittedReceipt {
  id: string;
  authorName: string;
  title: string;
  category: WritingCategory;
  email: string;
}

const EMPTY_FORM: WritingSubmissionInput = {
  authorName: '',
  email: '',
  category: 'academic',
  title: '',
  body: '',
  documentUrl: '',
  authorBio: '',
  socialHandle: '',
};

const FIELD_INPUT_CLASS =
  'w-full px-3.5 py-2.5 text-sm font-serif bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors';

interface GetFeaturedViewProps {
  canEdit?: boolean;
  onOpenSubmissionsDesk?: () => void;
}

export function GetFeaturedView({
  canEdit = false,
  onOpenSubmissionsDesk,
}: GetFeaturedViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<WritingSubmissionInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<WritingSubmissionErrors>({});
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);
  const [featuredPieces, setFeaturedPieces] = useState<FeaturedWritingPiece[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState<string | null>(null);
  const [featuredErrorKind, setFeaturedErrorKind] = useState<FeaturedArchiveErrorKind | null>(null);
  const [trackFilter, setTrackFilter] = useState<'all' | WritingCategory>('all');
  const [activePiece, setActivePiece] = useState<FeaturedWritingPiece | null>(null);
  const formPanelRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadFeaturedPieces = useCallback(async (bypassCache = false) => {
    setFeaturedLoading(true);
    setFeaturedError(null);
    setFeaturedErrorKind(null);
    try {
      const pieces = await listFeaturedWritingSubmissions({ bypassCache });
      if (mountedRef.current) setFeaturedPieces(pieces);
    } catch (err) {
      if (mountedRef.current) {
        const msg = err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Could not load featured writing right now.';
        setFeaturedError(msg);
        setFeaturedErrorKind(err instanceof FeaturedArchiveError ? err.kind : 'server');
      }
    } finally {
      if (mountedRef.current) setFeaturedLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeaturedPieces(false);
  }, [loadFeaturedPieces]);

  useEffect(() => {
    const refreshLive = () => {
      void loadFeaturedPieces(true);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshLive();
      }
    };
    window.addEventListener('focus', refreshLive);
    window.addEventListener('compendium:submissions-changed', refreshLive);
    document.addEventListener('visibilitychange', handleVisibility);

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('compendium-submissions');
      channel.onmessage = refreshLive;
    } catch {
      channel = null;
    }

    return () => {
      window.removeEventListener('focus', refreshLive);
      window.removeEventListener('compendium:submissions-changed', refreshLive);
      document.removeEventListener('visibilitychange', handleVisibility);
      channel?.close();
    };
  }, [loadFeaturedPieces]);

  useEffect(() => {
    if (!featuredError) return;
    function handleOnline() {
      void loadFeaturedPieces(true);
    }
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [featuredError, loadFeaturedPieces]);

  useEffect(() => {
    if (!activePiece) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setActivePiece(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePiece]);

  const trackCounts = useMemo(
    () => ({
      all: featuredPieces.length,
      academic: featuredPieces.filter((p) => p.category === 'academic').length,
      poetic: featuredPieces.filter((p) => p.category === 'poetic').length,
    }),
    [featuredPieces],
  );

  const visiblePieces = useMemo(
    () =>
      trackFilter === 'all'
        ? featuredPieces
        : featuredPieces.filter((p) => p.category === trackFilter),
    [featuredPieces, trackFilter],
  );

  function openAndScrollToForm(preferredCategory?: WritingCategory) {
    if (preferredCategory) {
      setForm((prev) => ({ ...prev, category: preferredCategory }));
      setErrors((prev) => ({ ...prev, category: undefined }));
    }
    setReceipt(null);
    setSubmitError(null);
    setFormOpen(true);
    window.setTimeout(() => {
      formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }

  function updateField<K extends keyof WritingSubmissionInput>(
    key: K,
    value: WritingSubmissionInput[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({
      ...prev,
      [key]: undefined,
      ...(key === 'body' || key === 'documentUrl' ? { content: undefined } : {}),
    }));
    if (submitError) setSubmitError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    const validationErrors = validateWritingSubmission(form);
    setErrors(validationErrors);
    const firstKey = Object.keys(validationErrors)[0] as keyof WritingSubmissionErrors | undefined;
    if (firstKey) {
      const firstMessage = validationErrors[firstKey];
      setSubmitError(firstMessage || 'Please complete the highlighted required fields above.');
      const fieldIdMap: Record<keyof WritingSubmissionErrors, string> = {
        authorName: 'featured-author-name',
        email: 'featured-email',
        category: 'featured-author-name',
        title: 'featured-title',
        content: 'featured-body',
        documentUrl: 'featured-document-url',
        authorBio: 'featured-author-bio',
        socialHandle: 'featured-social-handle',
      };
      const targetId = fieldIdMap[firstKey];
      window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus({ preventScroll: true });
        }
      }, 20);
      return;
    }

    if (!termsAccepted) {
      setSubmitError('Please read and agree to the Terms & Conditions before submitting your writing.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitWritingSubmission(form);
      setReceipt({
        id: result.id,
        authorName: form.authorName.trim(),
        title: form.title.trim(),
        category: form.category,
        email: form.email.trim(),
      });
      setForm(EMPTY_FORM);
      setErrors({});
      window.setTimeout(() => {
        formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    } catch (err) {
      const message = err instanceof Error ? err.message.trim() : '';
      if (/failed to fetch|network|offline/i.test(message)) {
        setSubmitError(
          'Unable to reach the submission desk right now. Check your connection and try again.',
        );
      } else {
        setSubmitError(
          message ||
            'Could not record your submission. Please review your fields and try again in a moment.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="get-featured-heading"
      className="max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-9 min-w-0 overflow-x-clip"
    >
      {/* 1. Header Block */}
      <header className="newspaper-double-rule pb-6 sm:pb-8 text-center">
        <div className="max-w-[66ch] mx-auto space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-text)] leading-snug">
            OPEN SUBMISSIONS · ACADEMIC &amp; POETIC
          </p>

          <h1
            id="get-featured-heading"
            className="font-masthead text-[1.95rem] sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-[var(--text-primary)] leading-[1.12] text-balance"
          >
            Get Featured in the Compendium
          </h1>

          <p className="font-serif text-[16px] sm:text-[18px] text-[var(--text-primary)] leading-[1.5]">
            Submit an analytical piece or a literary work to be featured in our archive and shared
            across our channels.
          </p>

          <p className="text-[14px] sm:text-[15px] text-[var(--text-secondary)] leading-[1.65] max-w-[60ch] mx-auto">
            We are opening our pages to outside voices across both analytical and creative writing.
            Whether your work is scholarly or literary, send a finished piece or a clear working
            draft for review.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (formOpen && !receipt) {
                  formPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                  openAndScrollToForm();
                }
              }}
              aria-expanded={formOpen}
              className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] border border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-[0.15em] font-medium transition-colors cursor-pointer"
            >
              <span>Submit Your Writing</span>
              {formOpen ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 2. Three-Column Broadsheet Box Grid */}
      <div className="mt-7 sm:mt-9 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch min-w-0">
        {/* Column 1: What We Publish */}
        <article className="border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[6px] bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[var(--border-line)]">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)] font-medium">
                01 · Tracks
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Open Call
              </span>
            </div>

            <h2 className="font-masthead text-[1.4rem] font-bold text-[var(--text-primary)] leading-tight mb-4">
              What We Publish
            </h2>

            <div className="space-y-4">
              <div className="pb-4 border-b border-[var(--border-line)]/70">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold mb-1.5">
                  Academic &amp; Analytical
                </h3>
                <p className="text-[14px] text-[var(--text-secondary)] leading-[1.6]">
                  Original essays, comparative author studies, structural critiques, and research
                  notes.
                </p>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold mb-1.5">
                  Poetic &amp; Literary
                </h3>
                <p className="text-[14px] text-[var(--text-secondary)] leading-[1.6]">
                  Poems, lyrical prose, and creative observations exploring instinctual drives,
                  fixations, and lived patterns.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-5 mt-5 border-t border-[var(--border-line)]/70 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openAndScrollToForm('academic')}
              className="px-3 py-1.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/70 hover:border-[var(--accent)] hover:text-[var(--accent-text)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)] transition-colors cursor-pointer"
            >
              Academic Track
            </button>
            <button
              type="button"
              onClick={() => openAndScrollToForm('poetic')}
              className="px-3 py-1.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/70 hover:border-[var(--accent)] hover:text-[var(--accent-text)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)] transition-colors cursor-pointer"
            >
              Poetic Track
            </button>
          </div>
        </article>

        {/* Column 2: Contributor Perks */}
        <article className="border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[6px] bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col min-w-0">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[var(--border-line)]">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)] font-medium">
              02 · Benefits
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Contributors
            </span>
          </div>

          <h2 className="font-masthead text-[1.4rem] font-bold text-[var(--text-primary)] leading-tight mb-4">
            Contributor Perks
          </h2>

          <ul className="space-y-4">
            <li className="pb-4 border-b border-[var(--border-line)]/70">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold mb-1.5">
                Full Credit &amp; Features
              </h3>
              <p className="text-[14px] text-[var(--text-secondary)] leading-[1.6]">
                Full author credit, short bio, and social tags across the site, Instagram, and
                YouTube.
              </p>
            </li>

            <li className="pb-4 border-b border-[var(--border-line)]/70">
              <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold mb-1.5">
                Free Community Access
              </h3>
              <p className="text-[14px] text-[var(--text-secondary)] leading-[1.6]">
                Selected contributors receive complimentary access to The Enneagram Movement Compendium
                community.
              </p>
            </li>

            <li>
              <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold mb-1.5">
                Print Anthology Edition
              </h3>
              <p className="text-[14px] text-[var(--text-secondary)] leading-[1.6]">
                All selected writings are reserved for inclusion in our upcoming collected print
                edition (format to be decided: booklet, magazine, or broadsheet newspaper).
              </p>
            </li>
          </ul>
        </article>

        {/* Column 3: How to Submit */}
        <article className="border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[6px] bg-[var(--bg-surface)] p-6 sm:p-7 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[var(--border-line)]">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-text)] font-medium">
                03 · Steps
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                Submission Desk
              </span>
            </div>

            <h2 className="font-masthead text-[1.4rem] font-bold text-[var(--text-primary)] leading-tight mb-4">
              How to Submit
            </h2>

            <ol className="space-y-4">
              <li className="pb-4 border-b border-[var(--border-line)]/70 flex gap-3 items-start">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-text)] font-semibold tabular-nums pt-0.5 shrink-0">
                  I.
                </span>
                <p className="text-[14px] text-[var(--text-secondary)] leading-[1.6]">
                  Choose either the Academic or Poetic track.
                </p>
              </li>

              <li className="pb-4 border-b border-[var(--border-line)]/70 flex gap-3 items-start">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-text)] font-semibold tabular-nums pt-0.5 shrink-0">
                  II.
                </span>
                <p className="text-[14px] text-[var(--text-secondary)] leading-[1.6]">
                  Paste your draft or share a clean document link.
                </p>
              </li>

              <li className="flex gap-3 items-start">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-text)] font-semibold tabular-nums pt-0.5 shrink-0">
                  III.
                </span>
                <p className="text-[14px] text-[var(--text-secondary)] leading-[1.6]">
                  Include a 2-line bio and your preferred handle for social media credit.
                </p>
              </li>
            </ol>
          </div>

          <div className="pt-5 mt-5 border-t border-[var(--border-line)]/70">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] leading-relaxed">
              No account needed. Selected contributors are contacted by email.
            </p>
          </div>
        </article>
      </div>

      {/* 3. Submission Form Panel */}
      <div ref={formPanelRef} className="mt-8 sm:mt-10 scroll-mt-6 min-w-0">
        {!formOpen ? (
          <div className="border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[6px] bg-[var(--bg-section)] px-6 py-7 sm:py-8 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)] mb-2">
              Submission Form
            </p>
            <h2 className="font-masthead text-[1.45rem] sm:text-[1.65rem] font-bold text-[var(--text-primary)] mb-2">
              Ready to share your piece?
            </h2>
            <p className="text-[14px] text-[var(--text-secondary)] max-w-[54ch] mx-auto mb-5 leading-[1.6]">
              Open the submission form below to send your essay, theoretical breakdown, or poem
              directly to the editorial desk.
            </p>
            <button
              type="button"
              onClick={() => openAndScrollToForm()}
              className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] border border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-[0.15em] font-medium transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Submit Your Writing</span>
            </button>
          </div>
        ) : (
          <div className="border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[6px] bg-[var(--bg-surface)] min-w-0">
            <div className="px-6 sm:px-8 py-5 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent-text)]">
                  Editorial Intake · Open Submissions
                </p>
                <h2 className="mt-1 font-masthead text-[1.5rem] sm:text-[1.75rem] font-bold text-[var(--text-primary)] leading-tight">
                  Submit Your Writing
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="self-start sm:self-auto px-3.5 py-2 border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] font-mono text-[10.5px] uppercase tracking-[0.13em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Close Form
              </button>
            </div>

            {receipt ? (
              <div
                role="status"
                aria-live="polite"
                className="px-6 sm:px-8 py-9 sm:py-11 text-center max-w-[60ch] mx-auto space-y-4"
              >
                <div className="w-11 h-11 mx-auto border border-[var(--accent)] bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent-text)]">
                  <Check className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
                </div>

                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-text)]">
                  Submission Received
                </p>

                <h3 className="font-masthead text-[1.6rem] sm:text-[1.85rem] font-bold text-[var(--text-primary)] leading-tight">
                  Thank you, {receipt.authorName}.
                </h3>

                <p className="text-[14.5px] text-[var(--text-secondary)] leading-[1.65]">
                  Your {receipt.category === 'academic' ? 'Academic' : 'Poetic'} submission,{' '}
                  <span className="font-semibold text-[var(--text-primary)]">
                    &ldquo;{receipt.title}&rdquo;
                  </span>
                  , has been recorded as pending editorial review by The Enneagram Movement Compendium.
                  Selected contributors will be contacted by email at{' '}
                  <span className="text-[var(--text-primary)]">{receipt.email}</span>, and approved
                  pieces appear in the Featured Writing feed below.
                </p>

                <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] tabular-nums">
                  Reference ID: {receipt.id}
                </p>

                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  {canEdit && onOpenSubmissionsDesk && (
                    <button
                      type="button"
                      onClick={onOpenSubmissionsDesk}
                      className="min-h-[44px] px-5 py-2.5 inline-flex items-center gap-2 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] font-mono text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer"
                    >
                      <ScrollText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Open Submissions Archive</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setReceipt(null)}
                    className="min-h-[44px] px-5 py-2.5 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] border border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer"
                  >
                    Submit Another Piece
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReceipt(null);
                      setFormOpen(false);
                    }}
                    className="min-h-[44px] px-5 py-2.5 border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} noValidate className="p-6 sm:p-8 space-y-6">
                {submitError && (
                  <div
                    role="alert"
                    className="px-4 py-3 border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[13px] text-[var(--danger-text)]"
                  >
                    {submitError}
                  </div>
                )}

                {/* Category Toggle */}
                <div>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] mb-2">
                    Category Track <span className="text-[var(--accent-text)]">*</span>
                  </span>
                  <div
                    role="group"
                    aria-label="Submission category"
                    className="inline-flex w-full sm:w-auto border border-[var(--border-strong)] bg-[var(--bg-bar)]/60"
                  >
                    {(
                      [
                        { id: 'academic', label: 'Academic' },
                        { id: 'poetic', label: 'Poetic' },
                      ] as const
                    ).map((option, idx) => {
                      const active = form.category === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => updateField('category', option.id)}
                          className={`flex-1 sm:flex-none min-w-[140px] min-h-[44px] px-5 py-2 font-mono text-[11px] uppercase tracking-[0.15em] transition-colors cursor-pointer ${
                            idx > 0 ? 'border-l border-[var(--border-strong)]' : ''
                          } ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                  {errors.category && (
                    <p className="mt-1.5 text-xs text-[var(--danger-text)]">{errors.category}</p>
                  )}
                </div>

                {/* Author Name & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="featured-author-name"
                      className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1.5"
                    >
                      Author Name or Moniker <span className="text-[var(--accent-text)]">*</span>
                    </label>
                    <input
                      id="featured-author-name"
                      type="text"
                      required
                      maxLength={WRITING_SUBMISSION_LIMITS.authorNameMax}
                      value={form.authorName}
                      onChange={(e) => updateField('authorName', e.target.value)}
                      placeholder="Full name or pen name"
                      className={FIELD_INPUT_CLASS}
                    />
                    {errors.authorName && (
                      <p className="mt-1.5 text-xs text-[var(--danger-text)]">
                        {errors.authorName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="featured-email"
                      className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1.5"
                    >
                      Email Address <span className="text-[var(--accent-text)]">*</span>
                    </label>
                    <input
                      id="featured-email"
                      type="email"
                      required
                      autoComplete="email"
                      maxLength={WRITING_SUBMISSION_LIMITS.emailMax}
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="you@example.com"
                      className={FIELD_INPUT_CLASS}
                    />
                    {errors.email && (
                      <p className="mt-1.5 text-xs text-[var(--danger-text)]">{errors.email}</p>
                    )}
                  </div>
                </div>

                {/* Title of Piece */}
                <div>
                  <label
                    htmlFor="featured-title"
                    className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1.5"
                  >
                    Title of Piece <span className="text-[var(--accent-text)]">*</span>
                  </label>
                  <input
                    id="featured-title"
                    type="text"
                    required
                    maxLength={WRITING_SUBMISSION_LIMITS.titleMax}
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder={
                      form.category === 'academic'
                        ? 'Example: Fixation as Attention in Early Typology'
                        : 'Example: Field Notes From the Blind Spot'
                    }
                    className={FIELD_INPUT_CLASS}
                  />
                  {errors.title && (
                    <p className="mt-1.5 text-xs text-[var(--danger-text)]">{errors.title}</p>
                  )}
                </div>

                {/* Writing Body or External Document Link */}
                <div className="pt-2 border-t border-[var(--border-line)]/70 space-y-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="featured-body"
                        className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]"
                      >
                        Writing Body
                      </label>
                      <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                        {form.body.length.toLocaleString()}/
                        {WRITING_SUBMISSION_LIMITS.bodyMax.toLocaleString()}
                      </span>
                    </div>
                    <textarea
                      id="featured-body"
                      rows={9}
                      maxLength={WRITING_SUBMISSION_LIMITS.bodyMax}
                      value={form.body}
                      onChange={(e) => updateField('body', e.target.value)}
                      placeholder={
                        form.category === 'academic'
                          ? 'Paste your essay, comparative study, or research notes here, or share a document link below.'
                          : 'Paste your poem or lyrical piece here, preserving line breaks, or share a document link below.'
                      }
                      className={`${FIELD_INPUT_CLASS} leading-[1.65] resize-y`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="featured-document-url"
                      className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1.5"
                    >
                      External Document Link (Optional)
                    </label>
                    <input
                      id="featured-document-url"
                      type="url"
                      maxLength={WRITING_SUBMISSION_LIMITS.documentUrlMax}
                      value={form.documentUrl}
                      onChange={(e) => updateField('documentUrl', e.target.value)}
                      placeholder="https://docs.google.com/document/..."
                      className={FIELD_INPUT_CLASS}
                    />
                    <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                      Paste a clean public https:// link if your draft is hosted externally.
                    </p>
                    {errors.documentUrl && (
                      <p className="mt-1.5 text-xs text-[var(--danger-text)]">
                        {errors.documentUrl}
                      </p>
                    )}
                    {errors.content && (
                      <p className="mt-1.5 text-xs text-[var(--danger-text)]">{errors.content}</p>
                    )}
                  </div>
                </div>

                {/* Bio & Social Handle */}
                <div className="pt-2 border-t border-[var(--border-line)]/70 grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="featured-author-bio"
                        className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]"
                      >
                        Short Author Bio (2 lines max)
                      </label>
                      <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                        {form.authorBio.length}/{WRITING_SUBMISSION_LIMITS.authorBioMax}
                      </span>
                    </div>
                    <textarea
                      id="featured-author-bio"
                      rows={2}
                      maxLength={WRITING_SUBMISSION_LIMITS.authorBioMax}
                      value={form.authorBio}
                      onChange={(e) => updateField('authorBio', e.target.value)}
                      placeholder="Writer and researcher focused on typology and comparative literature."
                      className={`${FIELD_INPUT_CLASS} leading-[1.5] resize-none`}
                    />
                    {errors.authorBio && (
                      <p className="mt-1.5 text-xs text-[var(--danger-text)]">{errors.authorBio}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="featured-social-handle"
                      className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] mb-1.5"
                    >
                      Social Media Handle
                    </label>
                    <input
                      id="featured-social-handle"
                      type="text"
                      maxLength={WRITING_SUBMISSION_LIMITS.socialHandleMax}
                      value={form.socialHandle}
                      onChange={(e) => updateField('socialHandle', e.target.value)}
                      placeholder="@yourhandle (Instagram or YouTube)"
                      className={FIELD_INPUT_CLASS}
                    />
                    <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                      Used to credit and tag you when your piece is shared.
                    </p>
                    {errors.socialHandle && (
                      <p className="mt-1.5 text-xs text-[var(--danger-text)]">
                        {errors.socialHandle}
                      </p>
                    )}
                  </div>
                </div>

                {/* Terms and Conditions Acceptance */}
                <div className="p-3.5 rounded-lg border border-[var(--border-line)] bg-[var(--bg-section)] space-y-2">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => {
                        setTermsAccepted(e.target.checked);
                        if (e.target.checked && submitError?.includes('Terms & Conditions')) {
                          setSubmitError(null);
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
                      and verify that this writing is my original work and eligible for archival publication.
                    </span>
                  </label>
                </div>

                {/* Submit Row */}
                {submitError && (
                  <div
                    role="alert"
                    className="px-4 py-3 border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[13px] text-[var(--danger-text)]"
                  >
                    {submitError}
                  </div>
                )}

                <div className="pt-4 border-t border-[var(--border-line)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[52ch]">
                    Selected writings are published with full credit on the site, shared on
                    Instagram and YouTube, and reserved for our collected print edition. Your email
                    is kept private and used only for editorial correspondence.
                  </p>

                  <button
                    type="submit"
                    disabled={!termsAccepted || submitting}
                    className="w-full sm:w-auto min-h-[44px] px-7 py-2.5 inline-flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 border border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-[0.15em] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Submit Writing</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* 4. Public Featured Writing Archive */}
      <section
        id="featured-archive"
        aria-labelledby="featured-archive-heading"
        className="mt-10 sm:mt-12 pt-8 border-t-2 border-[var(--border-strong)]"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--border-line)]">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[var(--accent-text)]">
              Published Contributions · Reader Archive
            </p>
            <h2
              id="featured-archive-heading"
              className="mt-1 font-masthead text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-tight"
            >
              Featured Writing
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-[60ch] leading-relaxed">
              Approved analytical essays and literary works selected by the editorial desk.
            </p>
            {canEdit && onOpenSubmissionsDesk && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                <span className="text-xs text-[var(--text-muted)]">
                  New submissions wait as Pending until approved in Desk.
                </span>
                <button
                  type="button"
                  onClick={onOpenSubmissionsDesk}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer"
                >
                  <ScrollText className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Review Submissions</span>
                </button>
              </div>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter featured writing by track"
            className="inline-flex max-w-full overflow-x-auto border border-[var(--border-line)] bg-[var(--bg-bar)] divide-x divide-[var(--border-line)] self-start sm:self-auto shrink-0"
          >
            {(
              [
                { id: 'all', label: 'All', count: trackCounts.all },
                { id: 'academic', label: 'Academic', count: trackCounts.academic },
                { id: 'poetic', label: 'Poetic', count: trackCounts.poetic },
              ] as const
            ).map((item) => {
              const active = trackFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTrackFilter(item.id)}
                  className={`h-9 px-3.5 inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/50'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="tabular-nums opacity-80">{item.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <ErrorBoundary
            variant="section"
            title="Could not render the featured archive"
            description="Something unexpected interrupted displaying the archive feed. Reload this section below without losing any work in your submission draft."
            actionLabel="Reload Archive"
            resetKey={`${trackFilter}:${featuredPieces.length}:${featuredError ?? ''}`}
            onReset={() => {
              setTrackFilter('all');
              setActivePiece(null);
              void loadFeaturedPieces(true);
            }}
          >
            {featuredLoading ? (
              <div
                aria-busy="true"
                aria-live="polite"
                aria-label="Loading featured writing archive"
                className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
              >
                {[0, 1].map((slot) => (
                  <div
                    key={slot}
                    className="bg-[var(--bg-surface)] border border-[var(--border-line)] p-5 sm:p-6 space-y-4 animate-pulse"
                  >
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-20 bg-[var(--bg-bar)] border border-[var(--border-line)]" />
                      <div className="h-3 w-24 bg-[var(--bg-bar)]" />
                    </div>
                    <div className="h-6 w-4/5 bg-[var(--bg-bar)]" />
                    <div className="space-y-2">
                      <div className="h-3.5 w-full bg-[var(--bg-bar)]" />
                      <div className="h-3.5 w-11/12 bg-[var(--bg-bar)]" />
                      <div className="h-3.5 w-2/3 bg-[var(--bg-bar)]" />
                    </div>
                    <div className="pt-3.5 border-t border-[var(--border-line)] flex items-center justify-between">
                      <div className="h-4 w-32 bg-[var(--bg-bar)]" />
                      <div className="h-8 w-24 bg-[var(--bg-bar)]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : featuredError ? (
              <div
                role="alert"
                className="bg-[var(--danger-bg)] border border-[var(--danger-border)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {featuredErrorKind === 'offline' ? (
                    <WifiOff className="w-4 h-4 text-[var(--danger-text)] shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[var(--danger-text)] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="space-y-1 min-w-0">
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--danger-text)] font-semibold">
                      {featuredErrorKind === 'offline'
                        ? 'Connection Offline'
                        : featuredErrorKind === 'timeout'
                          ? 'Request Timed Out'
                          : 'Archive Unavailable'}
                    </p>
                    <p className="text-sm text-[var(--danger-text)] leading-relaxed">
                      {featuredError}
                    </p>
                    {featuredErrorKind === 'offline' && (
                      <p className="text-xs text-[var(--danger-text)]/80">
                        This section will refresh automatically when your connection returns.
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void loadFeaturedPieces(true)}
                  className="h-9 px-3.5 self-start sm:self-center inline-flex items-center gap-1.5 border border-[var(--danger-border)] bg-[var(--bg-surface)] text-[var(--danger-text)] hover:bg-[var(--bg-hover)]/60 font-mono text-[10.5px] uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Try Again</span>
                </button>
              </div>
            ) : visiblePieces.length === 0 ? (
              <div className="bg-[var(--bg-surface)] border border-dashed border-[var(--border-line)] p-8 sm:p-10 text-center space-y-3">
                <p className="font-serif text-base sm:text-lg text-[var(--text-primary)]">
                  {featuredPieces.length === 0
                    ? 'No featured pieces published yet.'
                    : `No ${trackFilter} pieces published yet.`}
                </p>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-[46ch] mx-auto leading-relaxed">
                  {featuredPieces.length === 0
                    ? 'Approved academic essays and literary works appear here with full contributor credit.'
                    : 'There are approved contributions in the other editorial track, or you can send the first work for this category.'}
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
                  {featuredPieces.length > 0 && trackFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setTrackFilter('all')}
                      className="h-9 px-4 inline-flex items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/60 font-mono text-[10.5px] uppercase tracking-[0.12em] transition-colors cursor-pointer"
                    >
                      Show All ({featuredPieces.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openAndScrollToForm(trackFilter === 'all' ? undefined : trackFilter)}
                    className="h-9 px-4 inline-flex items-center justify-center border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-mono text-[10.5px] uppercase tracking-[0.12em] transition-colors cursor-pointer"
                  >
                    Submit Your Writing
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {visiblePieces.map((piece) => {
                  const excerpt = getExcerpt(piece.body);
                  const docHref = safeDocumentHref(piece.documentUrl);
                  const dateLabel = formatFeaturedDate(piece.createdAt);

                  return (
                    <ErrorBoundary
                      key={piece.id}
                      variant="section"
                      title="Could not display this piece"
                      description="This individual entry had trouble rendering, while the rest of the archive remains available."
                      actionLabel="Reload Entry"
                      onReset={() => void loadFeaturedPieces(true)}
                    >
                      <article
                        className="bg-[var(--bg-surface)] border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[5px] p-5 sm:p-6 flex flex-col gap-3.5 transition-colors hover:border-[var(--accent-border)] h-full"
                      >
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums">
                          <span className="px-1.5 py-0.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                            {piece.category === 'academic' ? 'Academic' : 'Poetic'}
                          </span>
                          {dateLabel && (
                            <span className="text-[var(--text-muted)]">{dateLabel}</span>
                          )}
                        </div>

                        <h3 className="font-masthead text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-[1.2] break-words">
                          <button
                            type="button"
                            onClick={() => setActivePiece(piece)}
                            className="text-left hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                          >
                            {piece.title}
                          </button>
                        </h3>

                        {excerpt ? (
                          <p className="font-serif text-[14.5px] leading-[1.65] text-[var(--text-secondary)] whitespace-pre-wrap break-words flex-1">
                            {excerpt}
                          </p>
                        ) : docHref ? (
                          <p className="text-sm italic text-[var(--text-muted)] flex-1">
                            Published via external document link. Open to view details.
                          </p>
                        ) : (
                          <p className="text-sm italic text-[var(--text-muted)] flex-1">
                            Contribution archived. Open piece to inspect contributor details.
                          </p>
                        )}

                        <div className="pt-3.5 mt-auto border-t border-[var(--border-line)] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-serif font-semibold text-[var(--text-primary)]">
                              {piece.authorName}
                              {piece.socialHandle && (
                                <span className="ml-2 font-mono text-[11px] font-normal text-[var(--text-muted)]">
                                  {piece.socialHandle}
                                </span>
                              )}
                            </p>
                            {piece.authorBio && (
                              <p className="text-xs text-[var(--text-secondary)] leading-snug line-clamp-2">
                                {piece.authorBio}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setActivePiece(piece)}
                            className="h-8 px-3.5 self-start sm:self-end inline-flex items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-section)] text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] hover:border-[var(--accent)] font-mono text-[10.5px] uppercase tracking-[0.12em] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Read Piece</span>
                          </button>
                        </div>
                      </article>
                    </ErrorBoundary>
                  );
                })}
              </div>
            )}
          </ErrorBoundary>
        </div>
      </section>

      {/* Public Full Reading Modal */}
      {activePiece && (
        <ErrorBoundary
          variant="modal"
          title="Could not open this piece"
          description="Something unexpected happened while displaying the full text. You can close the reader and continue browsing the archive."
          actionLabel="Close Reader"
          resetKey={activePiece.id}
          onReset={() => setActivePiece(null)}
        >
          {(() => {
            const modalDateLabel = formatFeaturedDate(activePiece.createdAt);
            const modalDocHref = safeDocumentHref(activePiece.documentUrl);
            return (
              <div
                className="backdrop-enter fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/55"
                role="dialog"
                aria-modal="true"
                aria-labelledby="featured-reader-title"
                onClick={() => setActivePiece(null)}
              >
                <div
                  className="modal-enter w-full max-w-3xl max-h-[88dvh] bg-[var(--bg-surface)] border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[6px] flex flex-col overflow-hidden surface-elevation"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-5 sm:px-7 py-4 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-start justify-between gap-4 shrink-0">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] tabular-nums">
                        <span className="px-1.5 py-0.5 border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
                          {activePiece.category === 'academic' ? 'Academic Track' : 'Poetic Track'}
                        </span>
                        {modalDateLabel && (
                          <span className="text-[var(--text-muted)]">
                            {modalDateLabel}
                          </span>
                        )}
                      </div>
                      <h2
                        id="featured-reader-title"
                        className="mt-1.5 font-masthead text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-tight break-words"
                      >
                        {activePiece.title}
                      </h2>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        By{' '}
                        <span className="font-semibold text-[var(--text-primary)]">
                          {activePiece.authorName}
                        </span>
                        {activePiece.socialHandle && (
                          <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">
                            {activePiece.socialHandle}
                          </span>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActivePiece(null)}
                      aria-label="Close reader"
                      className="w-8 h-8 shrink-0 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-5 sm:p-7 overflow-y-auto flex-1 space-y-5">
                    {modalDocHref && (
                      <div className="p-3.5 border border-[var(--border-line)] bg-[var(--bg-bar)]/60 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--text-secondary)]">
                          External document attached
                        </span>
                        <a
                          href={modalDocHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)] hover:bg-[var(--accent-soft)] transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Open Document
                        </a>
                      </div>
                    )}

                    {activePiece.body ? (
                      <div className="font-serif text-[15.5px] sm:text-[16.5px] leading-[1.8] text-[var(--text-primary)] whitespace-pre-wrap break-words max-w-[68ch]">
                        {activePiece.body}
                      </div>
                    ) : modalDocHref ? (
                      <p className="text-sm italic text-[var(--text-muted)]">
                        Use the external document link above to read the full work.
                      </p>
                    ) : (
                      <p className="text-sm italic text-[var(--text-muted)]">
                        Full manuscript text is not included for this archived entry.
                      </p>
                    )}

                    {(activePiece.authorBio || activePiece.socialHandle) && (
                      <div className="pt-4 border-t border-[var(--border-line)] space-y-1">
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                          About the Author
                        </p>
                        <p className="text-sm font-serif font-semibold text-[var(--text-primary)]">
                          {activePiece.authorName}
                          {activePiece.socialHandle && (
                            <span className="ml-2 font-mono text-xs font-normal text-[var(--accent-text)]">
                              {activePiece.socialHandle}
                            </span>
                          )}
                        </p>
                        {activePiece.authorBio && (
                          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                            {activePiece.authorBio}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </ErrorBoundary>
      )}
    </section>
  );
}
