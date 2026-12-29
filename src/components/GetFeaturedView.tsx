import { Check, ChevronDown, ChevronUp, Loader2, Send } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';
import {
  WRITING_SUBMISSION_LIMITS,
  type WritingCategory,
  type WritingSubmissionErrors,
  type WritingSubmissionInput,
  submitWritingSubmission,
  validateWritingSubmission,
} from '../lib/featuredSubmissionsStore';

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

export function GetFeaturedView() {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<WritingSubmissionInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<WritingSubmissionErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);
  const formPanelRef = useRef<HTMLDivElement>(null);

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
    if (Object.keys(validationErrors).length > 0) {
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
            Submit an essay, theoretical breakdown, or poem to be published in our archive and
            shared across our channels.
          </p>

          <p className="text-[14px] sm:text-[15px] text-[var(--text-secondary)] leading-[1.65] max-w-[60ch] mx-auto">
            The Enneagram Compendium welcomes both rigorous analytical writing on typology and
            symbolic systems as well as poetic reflections on human nature. Send polished work or a
            clear working draft for editorial review.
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
                Selected contributors receive complimentary access to The Enneagram Compendium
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
                  , has been recorded for review by The Enneagram Compendium. Selected contributors
                  will be contacted by email at{' '}
                  <span className="text-[var(--text-primary)]">{receipt.email}</span>.
                </p>

                <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] tabular-nums">
                  Reference ID: {receipt.id}
                </p>

                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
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

                {/* Submit Row */}
                <div className="pt-4 border-t border-[var(--border-line)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[52ch]">
                    Selected writings are published with full credit on the site, shared on
                    Instagram and YouTube, and reserved for our collected print edition. Your email
                    is kept private and used only for editorial correspondence.
                  </p>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto min-h-[44px] px-7 py-2.5 inline-flex items-center justify-center gap-2 bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 border border-[var(--border-strong)] font-mono text-[11px] uppercase tracking-[0.15em] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
    </section>
  );
}
