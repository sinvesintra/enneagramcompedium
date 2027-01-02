import { BookOpen, Newspaper, Search, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { listFeaturedWritingSubmissions, type FeaturedWritingPiece } from '../lib/featuredSubmissionsStore';
import type { EnneagramEntry } from '../types/enneagram';

interface SitewideSearchModalProps {
  entries: EnneagramEntry[];
  isOpen: boolean;
  onClose: () => void;
  onOpenEntry: (entry: EnneagramEntry) => void;
  onNavigateView: (view: 'featured' | 'library' | 'catalog') => void;
}

export function SitewideSearchModal({
  entries,
  isOpen,
  onClose,
  onOpenEntry,
  onNavigateView,
}: SitewideSearchModalProps) {
  const [query, setQuery] = useState('');
  const [featuredPieces, setFeaturedPieces] = useState<FeaturedWritingPiece[]>([]);
  const [loadingFeatured, setLoadingFeatured] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setLoadingFeatured(true);
    listFeaturedWritingSubmissions({ bypassCache: false })
      .then((pieces) => setFeaturedPieces(pieces))
      .catch(() => setFeaturedPieces([]))
      .finally(() => setLoadingFeatured(false));

    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const normalized = query.trim().toLowerCase();

  const matchedEntries = normalized
    ? entries.filter((e) =>
        [e.name, e.subtitle, e.category, e.core, e.trifix, e.instincts, e.notes]
          .join(' ')
          .toLowerCase()
          .includes(normalized),
      ).slice(0, 6)
    : [];

  const matchedWriting = normalized
    ? featuredPieces.filter((p) =>
        [p.title, p.authorName, p.category, p.authorBio, p.body]
          .join(' ')
          .toLowerCase()
          .includes(normalized),
      ).slice(0, 6)
    : [];

  const hasResults = matchedEntries.length > 0 || matchedWriting.length > 0;

  return (
    <div
      className="backdrop-enter fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-3 sm:p-6 bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label="Sitewide search"
      onClick={onClose}
    >
      <div
        className="modal-enter w-full max-w-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] outline outline-1 outline-[var(--border-line)] -outline-offset-[6px] flex flex-col overflow-hidden surface-elevation max-h-[80dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-line)] bg-[var(--bg-section)] flex items-center gap-3">
          <Search className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search profiles, essays, poems, categories, and types..."
            aria-label="Search sitewide query"
            className="w-full bg-transparent text-sm sm:text-base font-serif text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border-line)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          {!normalized ? (
            <div className="py-8 text-center text-sm text-[var(--text-muted)] space-y-2">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent-text)]">
                Sitewide Discovery
              </p>
              <p>Type any keyword, author name, Enneagram type, or title to search across the entire archive.</p>
            </div>
          ) : !hasResults ? (
            <div className="py-10 text-center text-sm text-[var(--text-muted)]">
              No matching profiles or writing pieces found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-6">
              {matchedEntries.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)]">
                    <span>Catalog Profiles ({matchedEntries.length})</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigateView('catalog');
                      }}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Browse catalog →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {matchedEntries.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenEntry(entry);
                        }}
                        className="w-full text-left p-3 border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            Type {entry.core} · {entry.category}
                          </p>
                          <p className="font-masthead text-base font-bold text-[var(--text-primary)] truncate">
                            {entry.name}
                          </p>
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] shrink-0">
                          View profile
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedWriting.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[var(--accent-text)]">
                    <span>Featured Writing ({matchedWriting.length})</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigateView('featured');
                      }}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Open Get Featured →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {matchedWriting.map((piece) => (
                      <button
                        key={piece.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigateView('featured');
                        }}
                        className="w-full text-left p-3 border border-[var(--border-line)] bg-[var(--bg-surface)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-hover)]/50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)]">
                            {piece.category} · By {piece.authorName}
                          </p>
                          <p className="font-masthead text-base font-bold text-[var(--text-primary)] truncate">
                            {piece.title}
                          </p>
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-text)] shrink-0">
                          Read piece
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[var(--border-line)] bg-[var(--bg-bar)] flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>Press Esc to close</span>
          <span className="font-mono text-[10px] uppercase tracking-wider">The Enneagram Movement Compendium</span>
        </div>
      </div>
    </div>
  );
}
