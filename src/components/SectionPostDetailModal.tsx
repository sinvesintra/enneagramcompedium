import { Pencil, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import type { SectionPost } from '../types/enneagram';
import { PortraitImage } from './PortraitImage';
import { SafeArticleContent } from './SafeArticleContent';

interface SectionPostDetailModalProps {
  sectionTitle: string;
  post: SectionPost;
  isOwner: boolean;
  onClose: () => void;
  onEdit: (post: SectionPost) => void;
  onDelete: (post: SectionPost) => void;
}

function formatPostDate(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function SectionPostDetailModal({
  sectionTitle,
  post,
  isOwner,
  onClose,
  onEdit,
  onDelete,
}: SectionPostDetailModalProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const displayDate = formatPostDate(post.publishedAt ?? post.updatedAt ?? post.createdAt);
  const readingMinutes = estimateReadingMinutes(post.content);
  const tagList = post.tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <article className="modal-enter bg-[var(--bg-surface-elevated)] border border-[var(--border-line)] w-full max-w-3xl max-h-[92dvh] overflow-y-auto surface-elevation">
        <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-line)] px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-text)] truncate">
              {sectionTitle}
            </span>
            {post.visibility !== 'published' && (
              <span className="font-mono text-[11px] uppercase text-[var(--draft-text)] shrink-0">
                {post.visibility}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(post)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[var(--border-line)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(post)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[var(--danger-border)] text-[var(--danger-text)] hover:bg-[var(--danger-bg)] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {post.coverImageUrl && (
          <div className="border-b border-[var(--border-line)] bg-[var(--bg-muted)]">
            <PortraitImage
              src={post.coverImageUrl}
              name={post.title}
              aspectClass="aspect-[16/8]"
              fallbackSrc={`/api/posts/${encodeURIComponent(post.id)}/portrait`}
              eager
            />
          </div>
        )}

        <div className="px-6 sm:px-10 py-8">
          <h1
            id="post-detail-title"
            className="font-masthead text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.15] text-balance text-center max-w-[26ch] mx-auto"
          >
            {post.title}
          </h1>

          {post.subtitle && (
            <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)] leading-[1.6] max-w-[60ch] mx-auto text-center">
              {post.subtitle}
            </p>
          )}

          <div className="mt-5 pb-6 border-b border-[var(--border-line)] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-mono text-[var(--text-muted)]">
            {post.authorName && (
              <span className="text-[var(--text-primary)] font-medium">{post.authorName}</span>
            )}
            {post.authorName && displayDate && <span aria-hidden="true">·</span>}
            {displayDate && <span>{displayDate}</span>}
            <span aria-hidden="true">·</span>
            <span>{readingMinutes} min read</span>
          </div>

          <div className="mt-6 max-w-[66ch] mx-auto">
            <SafeArticleContent content={post.content} />
          </div>

          {tagList.length > 0 && (
            <div className="mt-8 pt-5 border-t border-[var(--border-line)] flex flex-wrap items-center gap-2">
              {tagList.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 text-xs font-mono bg-[var(--bg-input)] border border-[var(--border-line)] text-[var(--text-secondary)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
