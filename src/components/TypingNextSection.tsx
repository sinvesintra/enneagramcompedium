import { ArrowUpRight, Pencil, Plus, Trash2 } from 'lucide-react';
import type { TypingNextItem } from '../types/enneagram';
import { PortraitImage } from './PortraitImage';

interface TypingNextSectionProps {
  items: TypingNextItem[];
  canEdit: boolean;
  onAdd: () => void;
  onEdit: (item: TypingNextItem) => void;
  onDelete: (item: TypingNextItem) => void;
  onTypeEntry: (item: TypingNextItem) => void;
  onOpenTypingManager?: () => void;
}

export function TypingNextSection({
  items,
  canEdit,
  onAdd,
  onEdit,
  onDelete,
  onTypeEntry,
  onOpenTypingManager,
}: TypingNextSectionProps) {
  if (items.length === 0 && !canEdit) {
    return null;
  }

  return (
    <div className="py-4 border-b border-[var(--border-line)]">
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-serif text-lg sm:text-xl font-medium tracking-tight text-[var(--text-primary)]">
            Typing Next
          </h2>
          {items.length > 0 && (
            <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
              {items.length}
            </span>
          )}
        </div>

        {canEdit && (
          <div className="flex items-center gap-2 shrink-0">
            {onOpenTypingManager && (
              <button
                type="button"
                onClick={onOpenTypingManager}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap cursor-pointer"
              >
                Profiles &amp; Reports
              </button>
            )}
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-text)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">
          No upcoming profiles yet. Add a person and image link to preview who will be featured next.
        </p>
      ) : (
        <div className="flex gap-2.5 sm:gap-3 overflow-x-auto pb-1 min-w-0 [scrollbar-width:thin]">
          {items.map((item) => (
            <article
              key={item.id}
              className="card-surface group shrink-0 w-36 sm:w-44 md:w-48 bg-[var(--bg-surface)] border border-[var(--card-border)] hover:border-[var(--card-border-hover)] transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden flex flex-col"
            >
              <div className="relative w-full overflow-hidden border-b border-[var(--card-border)]">
                <PortraitImage
                  src={item.imageUrl}
                  name={item.name}
                  aspectClass="aspect-square"
                  eager
                  fallbackSrc={`/api/typing-next/${encodeURIComponent(item.id)}/portrait`}
                />
              </div>

              <div className="p-2.5 flex flex-col gap-1.5 min-w-0 flex-1">
                <h3 className="font-serif text-sm font-medium text-[var(--text-primary)] leading-[1.25] break-words">
                  {item.name}
                </h3>

                {canEdit && (
                  <div className="mt-auto pt-1.5 border-t border-[var(--card-border)] flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => onTypeEntry(item)}
                      title="Create and publish a profile"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[var(--accent-text)] hover:bg-[var(--accent-soft)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Type
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        aria-label={`Edit ${item.name}`}
                        title="Edit"
                        className="p-1 rounded-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        aria-label={`Remove ${item.name}`}
                        title="Remove"
                        className="p-1 rounded-sm text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
