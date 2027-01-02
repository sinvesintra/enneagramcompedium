import { Check, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';

interface SubmissionTermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept?: () => void;
  siteTitle?: string;
}

export function SubmissionTermsModal({
  isOpen,
  onClose,
  onAccept,
  siteTitle = 'The Enneagram Movement Compendium',
}: SubmissionTermsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submission-terms-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-[2px] overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl max-h-[90vh] flex flex-col my-auto">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
              <span>Colophon · Editorial &amp; Legal</span>
            </p>
            <h2
              id="submission-terms-title"
              className="mt-0.5 font-masthead text-lg sm:text-xl font-bold text-[var(--text-primary)] truncate"
            >
              Submission Terms &amp; Contributor Agreement
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close submission terms"
            className="p-1.5 border border-[var(--border-line)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="px-5 sm:px-6 py-5 overflow-y-auto space-y-4 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
          <div className="border-l-2 border-[var(--accent)] pl-3.5 py-1 bg-[var(--accent-soft)]/20">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent-text)] font-semibold">
              Archival Standards &amp; Contributor Agreement
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              By submitting writing, research notes, or profile suggestions to {siteTitle}, you agree
              to the terms outlined below.
            </p>
          </div>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold">
              1. Originality &amp; Authority to Submit
            </h3>
            <p>
              You affirm that all submitted essays, annotations, biographical commentary, and
              research are your own original work or that you possess the explicit legal rights,
              licenses, and permissions to submit the material. Submissions must not infringe upon
              any copyright, trademark, patent, or intellectual property right of any third party.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold">
              2. License to Publish, Archive &amp; Format
            </h3>
            <p>
              You retain copyright ownership in your original text. By submitting, you grant{' '}
              <span className="text-[var(--text-primary)] font-medium">{siteTitle}</span> a perpetual,
              non-exclusive, royalty-free, worldwide license to format, typeset, edit for length or clarity,
              archive, and publish your contribution across the digital archive, Studio feature cards,
              editorial newsletters, social dispatches (including YouTube, Instagram, and Discord), and
              future printed compendium volumes, always with full byline credit.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold">
              3. Editorial Review &amp; House Discretion
            </h3>
            <p>
              Submissions undergo thorough editorial review before publication. The Editorial Desk
              reserves the sole discretion to accept, reject, request modifications, or retire any
              submission to maintain typographical rigor, factual accuracy, and alignment with the
              Compendium&apos;s overarching research framework. Submission does not guarantee inclusion.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold">
              4. Community Standards &amp; Prohibited Content
            </h3>
            <p>
              Submissions must remain constructive and analytical. Content containing hate speech,
              personal harassment, defamatory assertions, malicious code, unlawful material, or
              unauthorized private contact details (doxxing) is strictly prohibited and will be discarded
              immediately.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold">
              5. Privacy &amp; Submitter Contact Details
            </h3>
            <p>
              Your email address is confidential. It is used exclusively by our editorial team to communicate
              regarding your submission status, editorial queries, or publication proofs. We never sell,
              rent, or publicly display contributor email addresses.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-primary)] font-semibold">
              6. Voluntary Participation &amp; Contributor Recognition
            </h3>
            <p>
              Contributions to {siteTitle} are made voluntarily. Accepted contributors receive a permanent
              author byline, an indexed author profile, public social features, and complimentary access to
              Compendium resources.
            </p>
          </section>
        </div>

        {/* Footer actions */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[var(--border-line)] bg-[var(--bg-bar)] flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[11px] text-[var(--text-muted)]">
            Effective as of {new Date().getFullYear()} · {siteTitle}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-mono uppercase tracking-wider border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Close
            </button>
            {onAccept && (
              <button
                type="button"
                onClick={() => {
                  onAccept();
                  onClose();
                }}
                className="px-5 py-2 text-xs font-mono uppercase tracking-wider bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors inline-flex items-center gap-1.5 cursor-pointer font-medium"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>I Agree to Terms</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
