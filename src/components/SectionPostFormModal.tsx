import { X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import {
  FIELD_LIMITS,
  validateSectionPostInput,
  type SectionPostValidationErrors,
} from '../lib/validation';
import type { EntryVisibility, SectionPost, SectionPostInput } from '../types/enneagram';
import { ImageInputField } from './ImageInputField';
import { PortraitImage } from './PortraitImage';
import { SafeArticleContent } from './SafeArticleContent';

interface SectionPostFormModalProps {
  sectionTitle: string;
  defaultAuthorName: string;
  initialPost: SectionPost | null;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (input: SectionPostInput) => Promise<void>;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-[var(--bg-input)] text-[var(--text-primary)] border border-[var(--border-line)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent-text)] focus:outline-none transition-colors';

export function SectionPostFormModal({
  sectionTitle,
  defaultAuthorName,
  initialPost,
  saving,
  serverError,
  onClose,
  onSubmit,
}: SectionPostFormModalProps) {
  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle ?? '');
  const [coverImageUrl, setCoverImageUrl] = useState(initialPost?.coverImageUrl ?? '');
  const [authorName, setAuthorName] = useState(initialPost?.authorName ?? defaultAuthorName);
  const [tags, setTags] = useState(initialPost?.tags ?? '');
  const [content, setContent] = useState(initialPost?.content ?? '');
  const [visibility, setVisibility] = useState<EntryVisibility>(
    initialPost?.visibility ?? 'published',
  );
  const [editorTab, setEditorTab] = useState<'write' | 'preview'>('write');
  const [imageUploading, setImageUploading] = useState(false);
  const [errors, setErrors] = useState<SectionPostValidationErrors>({});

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
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving, imageUploading]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: SectionPostInput = {
      title,
      subtitle,
      coverImageUrl,
      content,
      authorName,
      tags,
      visibility,
    };
    const validationErrors = validateSectionPostInput(payload);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    await onSubmit(payload);
  }

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !imageUploading) onClose();
      }}
    >
      <div className="modal-enter bg-[var(--bg-surface-elevated)] border border-[var(--border-line)] w-full max-w-3xl max-h-[92dvh] overflow-y-auto surface-elevation">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-line)] px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)]">
              {sectionTitle}
            </p>
            <h2
              id="post-form-title"
              className="font-serif text-xl font-medium text-[var(--text-primary)]"
            >
              {initialPost ? 'Edit Post' : 'New Post'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || imageUploading}
            aria-label="Close"
            className="p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {serverError && (
            <div className="p-3 bg-[var(--danger-bg)] border border-[var(--danger-border)] text-sm text-[var(--danger-text)]">
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="post-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Title *
            </label>
            <input
              id="post-title"
              type="text"
              required
              autoFocus
              maxLength={FIELD_LIMITS.postTitleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline for your post or article"
              className={`${inputCls} font-serif text-base`}
            />
            {errors.title && <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="post-subtitle" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Subtitle / Excerpt
            </label>
            <input
              id="post-subtitle"
              type="text"
              maxLength={FIELD_LIMITS.postSubtitleMax}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Brief summary shown on the preview card"
              className={inputCls}
            />
            {errors.subtitle && (
              <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.subtitle}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            {coverImageUrl.trim() && (
              <div className="sm:col-span-3 border border-[var(--border-line)] bg-[var(--bg-muted)] overflow-hidden">
                <PortraitImage
                  src={coverImageUrl}
                  name={title || '?'}
                  aspectClass="aspect-[16/10]"
                  compact
                  eager
                />
              </div>
            )}
            <div className={coverImageUrl.trim() ? 'sm:col-span-9' : 'sm:col-span-12'}>
              <ImageInputField
                id="post-cover"
                label="Cover Image (optional)"
                value={coverImageUrl}
                error={errors.coverImageUrl}
                disabled={saving}
                onChange={setCoverImageUrl}
                onUploadingChange={setImageUploading}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="post-author" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Author
              </label>
              <input
                id="post-author"
                type="text"
                maxLength={FIELD_LIMITS.postAuthorMax}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Author name"
                className={inputCls}
              />
              {errors.authorName && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.authorName}</p>
              )}
            </div>

            <div>
              <label htmlFor="post-tags" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Tags (comma-separated)
              </label>
              <input
                id="post-tags"
                type="text"
                maxLength={FIELD_LIMITS.postTagsMax}
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. instincts, theory, essay"
                className={inputCls}
              />
              {errors.tags && (
                <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.tags}</p>
              )}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1 border border-[var(--border-line)] bg-[var(--bg-input)] p-0.5">
                <button
                  type="button"
                  onClick={() => setEditorTab('write')}
                  className={`px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    editorTab === 'write'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('preview')}
                  className={`px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    editorTab === 'preview'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Preview
                </button>
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                {content.length.toLocaleString()}/{FIELD_LIMITS.postContentMax.toLocaleString()}
              </span>
            </div>

            {editorTab === 'write' ? (
              <>
                <textarea
                  id="post-content"
                  rows={12}
                  required
                  maxLength={FIELD_LIMITS.postContentMax}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your article, post, or notes here..."
                  className={`${inputCls} font-sans leading-relaxed resize-y min-h-[240px]`}
                />
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  Formatting: <span className="font-mono">## Heading</span> · <span className="font-mono">**bold**</span> · <span className="font-mono">*italic*</span> · <span className="font-mono">- list</span> · <span className="font-mono">&gt; quote</span> · <span className="font-mono">[link](https://...)</span> · <span className="font-mono">![caption](url)</span>
                </p>
              </>
            ) : (
              <div className="min-h-[240px] p-5 border border-[var(--border-line)] bg-[var(--bg-input)]">
                {content.trim() ? (
                  <SafeArticleContent content={content} />
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">Nothing to preview yet.</p>
                )}
              </div>
            )}
            {errors.content && (
              <p className="mt-1 text-xs text-[var(--danger-text)]">{errors.content}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Status</span>
            <div className="flex items-center gap-1 p-0.5 bg-[var(--bg-input)] border border-[var(--border-line)]">
              {(['published', 'draft', 'archived'] as EntryVisibility[]).map((vis) => (
                <button
                  key={vis}
                  type="button"
                  onClick={() => setVisibility(vis)}
                  className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                    visibility === vis
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {vis}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-[var(--border-line)] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || imageUploading}
              className="px-4 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || imageUploading}
              className="px-5 py-2 text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              {saving
                ? 'Saving...'
                : imageUploading
                  ? 'Uploading image...'
                  : initialPost
                    ? 'Save changes'
                    : visibility === 'published'
                      ? 'Publish'
                      : 'Save draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
