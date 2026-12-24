import { X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { FIELD_LIMITS, validateTypingNextInput } from '../lib/validation';
import type { TypingNextInput, TypingNextItem } from '../types/enneagram';
import { ImageInputField } from './ImageInputField';
import { PortraitImage } from './PortraitImage';

interface TypingNextModalProps {
  initialItem: TypingNextItem | null;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (input: TypingNextInput) => Promise<void>;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-md bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors';

export function TypingNextModal({
  initialItem,
  saving,
  serverError,
  onClose,
  onSubmit,
}: TypingNextModalProps) {
  const [name, setName] = useState(initialItem?.name ?? '');
  const [imageUrl, setImageUrl] = useState(initialItem?.imageUrl ?? '');
  const [errors, setErrors] = useState<{ name?: string; imageUrl?: string }>({});
  const [imageUploading, setImageUploading] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving && !imageUploading) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, saving, imageUploading]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const nextInput: TypingNextInput = { name, imageUrl };
    const validationErrors = validateTypingNextInput(nextInput);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    await onSubmit(nextInput);
  }

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="typing-next-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !imageUploading) onClose();
      }}
    >
      <div className="modal-enter rounded-xl bg-[var(--bg-surface)] backdrop-blur-xl border border-[var(--border-line)] w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-line)] px-6 py-4 flex items-center justify-between gap-4">
          <h2
            id="typing-next-modal-title"
            className="font-serif text-xl font-medium text-[var(--text-primary)]"
          >
            {initialItem ? 'Edit Typing Next' : 'Broadcast Typing Next'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || imageUploading}
            aria-label="Close"
            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {serverError && (
            <div className="p-3 rounded-md bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
              {serverError}
            </div>
          )}

          <div className="flex items-start gap-4">
            <div className="w-24 h-24 rounded-lg shrink-0 overflow-hidden border border-[var(--border-line)] bg-[var(--bg-muted)]">
              <PortraitImage src={imageUrl} name={name || '?'} aspectClass="aspect-square" eager />
            </div>
            <div className="flex-1 min-w-0 space-y-3.5">
              <div>
                <label
                  htmlFor="tn-name"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Name *
                </label>
                <input
                  id="tn-name"
                  type="text"
                  required
                  autoFocus
                  maxLength={FIELD_LIMITS.nameMax}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Person or character name"
                  className={inputCls}
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.name}</p>
                )}
              </div>

              <ImageInputField
                id="tn-image"
                label="Portrait Image"
                value={imageUrl}
                error={errors.imageUrl}
                disabled={saving}
                onChange={setImageUrl}
                onUploadingChange={setImageUploading}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-line)] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || imageUploading}
              className="px-4 py-2 text-sm rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || imageUploading}
              className="px-5 py-2 text-sm font-medium rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] shadow-sm disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              {saving
                ? 'Saving...'
                : imageUploading
                  ? 'Uploading image...'
                  : initialItem
                    ? 'Save changes'
                    : 'Broadcast'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
