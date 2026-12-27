import { X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { FIELD_LIMITS, validateSectionInput } from '../lib/validation';
import type { CustomSection, CustomSectionInput } from '../types/enneagram';

interface SectionFormModalProps {
  initialSection: CustomSection | null;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (input: CustomSectionInput) => Promise<void>;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors';

export function SectionFormModal({
  initialSection,
  saving,
  serverError,
  onClose,
  onSubmit,
}: SectionFormModalProps) {
  const [title, setTitle] = useState(initialSection?.title ?? '');
  const [description, setDescription] = useState(initialSection?.description ?? '');
  const [sortOrder, setSortOrder] = useState(
    initialSection ? String(initialSection.sortOrder) : '',
  );
  const [hidden, setHidden] = useState(Boolean(initialSection?.hidden));
  const [errors, setErrors] = useState<{ title?: string; description?: string }>({});

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsedOrder = sortOrder.trim() === '' ? undefined : Number(sortOrder);
    const payload: CustomSectionInput = {
      title,
      description,
      hidden,
      ...(parsedOrder !== undefined && Number.isFinite(parsedOrder)
        ? { sortOrder: Math.trunc(parsedOrder) }
        : {}),
    };
    const validationErrors = validateSectionInput(payload);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    await onSubmit(payload);
  }

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="section-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="modal-enter bg-[var(--bg-surface-elevated)] border border-[var(--border-line)] w-full max-w-md max-h-[92dvh] overflow-y-auto surface-elevation">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-line)] px-6 py-4 flex items-center justify-between gap-4">
          <h2
            id="section-form-title"
            className="font-serif text-xl font-medium text-[var(--text-primary)]"
          >
            {initialSection ? 'Edit Section' : 'New Section'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {initialSection
              ? "Change this page's name, description, or order. Existing posts will stay in place."
              : 'Create a page for articles, essays, guides, or updates.'}
          </p>

          {serverError && (
            <div className="p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="section-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Page name *
            </label>
            <input
              id="section-title"
              type="text"
              required
              autoFocus
              maxLength={FIELD_LIMITS.sectionTitleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Articles, Essays, Guides, Research"
              className={inputCls}
            />
            {errors.title && <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.title}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="section-desc" className="text-xs font-medium text-[var(--text-secondary)]">
                Short description (optional)
              </label>
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                {description.length}/{FIELD_LIMITS.sectionDescriptionMax}
              </span>
            </div>
            <textarea
              id="section-desc"
              rows={2}
              maxLength={FIELD_LIMITS.sectionDescriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary shown at the top of this section"
              className={`${inputCls} resize-y`}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.description}</p>
            )}
          </div>

          <div>
            <label htmlFor="section-order" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Page order (optional)
            </label>
            <input
              id="section-order"
              type="number"
              min={-999}
              max={9999}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              placeholder="0 (lower appears first)"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>

          <label className="flex items-start gap-2.5 p-3 border border-[var(--border-line)] bg-[var(--bg-bar)]/50 cursor-pointer">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(e) => setHidden(e.target.checked)}
              className="mt-0.5 accent-[var(--accent)] cursor-pointer"
            />
            <span className="text-xs leading-relaxed">
              <span className="block font-medium text-[var(--text-primary)]">
                Hide this page from navigation
              </span>
              <span className="block text-[var(--text-muted)]">
                Hidden pages are removed from navigation for readers and only visible to the Owner.
              </span>
            </span>
          </label>

          <div className="pt-4 border-t border-[var(--border-line)] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              {saving ? 'Saving...' : initialSection ? 'Save changes' : 'Create page'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
